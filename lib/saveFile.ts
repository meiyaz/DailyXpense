import { Platform } from "react-native";
import { isAvailableAsync, shareAsync } from "expo-sharing";
import { printToFileAsync } from "expo-print";

const TYPES = {
    csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
    xlsx: { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', UTI: 'org.openxmlformats.spreadsheetml.sheet' },
};

// Web: downloads the file. Phone: opens the share sheet, where it can be saved or sent.
export async function saveFile(name: string, content: string | Uint8Array, type: keyof typeof TYPES) {
    if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([content as BlobPart], { type: TYPES[type].mimeType }));
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        return;
    }
    if (!(await isAvailableAsync())) throw new Error('Sharing is not available on this device');
    const { File, Paths } = require('expo-file-system');
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    file.write(content);
    await shareAsync(file.uri, { ...TYPES[type], dialogTitle: name });
}

// Web: opens the print window, which can save as PDF. Phone: makes the PDF and opens the share sheet.
export async function savePdf(html: string) {
    if (Platform.OS === 'web') {
        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
        document.body.appendChild(frame);
        await new Promise<void>(resolve => {
            frame.onload = () => resolve();
            frame.srcdoc = html;
        });
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        setTimeout(() => frame.remove(), 60000);
        return;
    }
    const { uri } = await printToFileAsync({ html });
    await shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
}
