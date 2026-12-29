import type { Word } from './receipt';

// Phones: Google ML Kit reads the photo on the device. Nothing is uploaded.
export async function readText(uri: string): Promise<Word[]> {
    const { recognizeText } = await import('rn-mlkit-ocr');
    const { blocks } = await recognizeText(uri);
    return blocks.flatMap((block) => block.lines).map(({ text, frame }) => ({ text, ...frame }));
}
