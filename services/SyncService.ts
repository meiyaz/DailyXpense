import { and, eq } from 'drizzle-orm';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../db/client';
import { expenses } from '../db/schema';
import { cloud, currentUser } from '../lib/cloud';

const AT_ONCE = 200;
const lastPullKey = (userId: string) => `@daily_xpense_last_pull_${userId}`;

// Keeps the phone's own database and the server the same. The website has no database of its own.
export const SyncService = {
    // With force, a problem is thrown so the screen can show it
    async sync({ force = false }: { force?: boolean } = {}) {
        if (Platform.OS === 'web') return;
        try {
            const user = await currentUser();
            if (!user || (!force && await isSwitchedOff(user.id))) return;
            await push(user.id);
            await pull(user.id);
        } catch (e) {
            console.error('Sync failed:', e);
            if (force) throw e;
        }
    },

    async pushChanges() {
        if (Platform.OS === 'web') return;
        try {
            const user = await currentUser();
            if (user && !(await isSwitchedOff(user.id))) await push(user.id);
        } catch (e) {
            // The entries stay marked and go with the next sync
            console.error('Failed to push expenses:', e);
        }
    },
};

async function isSwitchedOff(userId: string) {
    const settings = await db.query.settings.findFirst({ where: (row: any) => eq(row.userId, userId) });
    return settings?.automaticCloudSync === false;
}

async function push(userId: string) {
    const pending = await db.query.expenses.findMany({
        where: and(eq(expenses.syncStatus, 'PENDING'), eq(expenses.userId, userId)),
    });

    for (let start = 0; start < pending.length; start += AT_ONCE) {
        const part = pending.slice(start, start + AT_ONCE);
        await cloud.saveExpenses(part.map((exp: any) => ({
            id: exp.id,
            description: exp.description,
            amount: exp.amount,
            date: exp.date.toISOString(),
            category: exp.category,
            type: exp.type || 'expense',
            deleted: exp.deleted === true || exp.deleted === 1,
            created_at: exp.createdAt.toISOString(),
            updated_at: exp.updatedAt.toISOString(),
        })));
        // An entry that was changed again in the meantime stays marked
        for (const exp of part) {
            await db.update(expenses).set({ syncStatus: 'SYNCED' }).where(and(eq(expenses.id, exp.id), eq(expenses.updatedAt, exp.updatedAt)));
        }
    }
}

async function pull(userId: string) {
    const since = await AsyncStorage.getItem(lastPullKey(userId));
    const { expenses: received, until } = await cloud.getExpenses(since);

    for (const exp of received) {
        const values = {
            description: exp.description,
            amount: exp.amount,
            category: exp.category,
            date: new Date(exp.date),
            userId,
            createdAt: new Date(exp.created_at),
            updatedAt: new Date(exp.updated_at),
            syncStatus: 'SYNCED',
            deleted: exp.deleted,
            type: exp.type,
        } as any;
        await db.insert(expenses).values({ id: exp.id, ...values }).onConflictDoUpdate({ target: expenses.id, set: values });
    }
    await AsyncStorage.setItem(lastPullKey(userId), until);
}
