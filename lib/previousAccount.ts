import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { eq } from 'drizzle-orm';
import { db, migrateDb } from '../db/client';
import { expenses, settings } from '../db/schema';
import type { CloudUser } from './cloud';

// The app used another sign-in service before, and accounts got a new id with the move.
// When the same email signs in on this phone, the entries saved here move to the new id and are sent to the new server.
export async function adoptPreviousAccount(user: CloudUser) {
    try {
        const key = (await AsyncStorage.getAllKeys()).find((name) => /^sb-.+-auth-token$/.test(name));
        if (!key) return;
        const previous = JSON.parse((await AsyncStorage.getItem(key)) || 'null')?.user;
        if (previous?.id && previous.email?.toLowerCase() !== user.email.toLowerCase()) return;

        if (Platform.OS !== 'web' && previous?.id) {
            await migrateDb();
            await db.update(expenses).set({ userId: user.id, syncStatus: 'PENDING' }).where(eq(expenses.userId, previous.id));
            await db.update(settings).set({ id: user.id, userId: user.id }).where(eq(settings.userId, previous.id));
        }
        await AsyncStorage.removeItem(key);
    } catch (e) {
        console.error('Could not move the entries of the previous account', e);
    }
}
