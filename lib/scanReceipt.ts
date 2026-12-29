import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { readText } from './readText';
import { readReceipt, toRows, type Receipt } from './receipt';

const MAX_WIDTH = 1600;

// Lets the person take or choose a photo and reads it. Returns null when they cancel.
export async function scanReceipt(from: 'camera' | 'library', locale: string, onReading: () => void): Promise<Receipt | null> {
    if (from === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) throw new Error('Camera access is needed to take a photo of the receipt.');
    }

    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const picked = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (picked.canceled) return null;

    onReading();
    const photo = picked.assets[0];
    // A smaller copy reads faster. Saving it also applies the photo's rotation.
    const copy = await manipulateAsync(photo.uri, photo.width > MAX_WIDTH ? [{ resize: { width: MAX_WIDTH } }] : [], { compress: 0.9, format: SaveFormat.JPEG });
    const receipt = readReceipt(toRows(await readText(copy.uri)), { monthFirst: locale === 'en-US' });
    if (!receipt.amount && !receipt.merchant) throw new Error('No text could be read. Try again in good light, with the whole receipt flat and in the frame.');
    return receipt;
}
