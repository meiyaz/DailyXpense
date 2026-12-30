import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The website talks to its own server. The phone app needs the full address.
const SERVER = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'web' ? '' : 'https://dailyxpense.vercel.app');
const SESSION_KEY = '@daily_xpense_session';

export interface CloudUser {
    id: string;
    email: string;
}

interface Session {
    token: string;
    user: CloudUser;
}

export class CloudError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
    }
}

let session: Session | null = null;
let restoring: Promise<Session | null> | null = null;
const listeners = new Set<(user: CloudUser | null) => void>();

async function remember(next: Session | null) {
    session = next;
    if (next) await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else await AsyncStorage.removeItem(SESSION_KEY);
    listeners.forEach((tell) => tell(next?.user ?? null));
}

async function currentSession(): Promise<Session | null> {
    if (session) return session;
    restoring ??= AsyncStorage.getItem(SESSION_KEY).then((saved) => {
        session = saved ? JSON.parse(saved) : null;
        return session;
    }).catch(() => null);
    return restoring;
}

export async function currentUser(): Promise<CloudUser | null> {
    return (await currentSession())?.user ?? null;
}

export function onUserChange(tell: (user: CloudUser | null) => void) {
    listeners.add(tell);
    return () => { listeners.delete(tell); };
}

async function ask<T = any>(path: string, method = 'GET', body?: object): Promise<T> {
    const token = (await currentSession())?.token;
    let response: Response;
    try {
        response = await fetch(`${SERVER}/api/${path}`, {
            method,
            headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
            body: body && JSON.stringify(body),
        });
    } catch {
        throw new CloudError('No connection. Check your internet and try again.', 0);
    }
    const result = await response.json().catch(() => null);
    if (response.ok && result) return result;
    // The server ended this session, so the app goes back to the sign in screen
    if (response.status === 401 && token && token === session?.token) await remember(null);
    throw new CloudError(result?.message || 'The server did not answer. Try again in a minute.', response.status);
}

export const cloud = {
    sendCode: (email: string) => ask('session', 'POST', { email }),
    checkCode: (email: string, code: string) => ask<Session>('session', 'PUT', { email, code }),
    signIn: (next: Session) => remember(next),
    signOut: async () => {
        await ask('session', 'DELETE').catch(() => { });
        await remember(null);
    },

    // Without `since`: every entry. With it: what changed after that moment, deleted entries too.
    getExpenses: (since?: string | null) => ask<{ expenses: any[]; until: string }>(`expenses${since ? `?since=${encodeURIComponent(since)}` : ''}`),
    saveExpenses: (expenses: object[]) => ask('expenses', 'POST', { expenses }),
    changeExpense: (id: string, changes: object) => ask('expenses', 'PATCH', { id, changes }),
    renameCategory: (from: string, to: string) => ask('expenses', 'PATCH', { rename: { from, to } }),
    clearExpenses: () => ask('expenses', 'PATCH', { clear: true }),

    getSettings: async () => (await ask<{ settings: any }>('settings')).settings,
    saveSettings: (settings: object) => ask('settings', 'PUT', { settings }),
};
