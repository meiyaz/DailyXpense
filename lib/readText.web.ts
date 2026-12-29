import type { Word } from './receipt';

// Browser: Tesseract reads the photo on this computer. It downloads its English data once, the photo is not uploaded.
export async function readText(uri: string): Promise<Word[]> {
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
        // One block of text with the gaps between columns kept
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const { data } = await worker.recognize(uri, {}, { blocks: true });
        return (data.blocks || [])
            .flatMap((block) => block.paragraphs)
            .flatMap((paragraph) => paragraph.lines)
            .map(({ text, bbox }) => ({ text, x: bbox.x0, y: bbox.y0, width: bbox.x1 - bbox.x0, height: bbox.y1 - bbox.y0 }));
    } finally {
        await worker.terminate();
    }
}
