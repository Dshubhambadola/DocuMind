import * as fs from 'fs';

// Helper to load standard font data for pdfjs not in browser
// In a real node app, you might need to config standard font data path
// For now, we rely on legacy build which has some embedded or use a polyfill

export interface PageContent {
    pageNumber: number;
    text: string;
    items: Array<{
        str: string;
        // transform is [scaleX, skewY, skewX, scaleY, translateX, translateY]
        // pdf coords: 0,0 is bottom left usually.
        transform: number[];
        width: number;
        height: number;
    }>;
}

export const extractPdfContent = async (buffer: Buffer): Promise<PageContent[]> => {
    // Dynamic import for ESM module support in CJS
    // @ts-ignore
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');

    // Convert Buffer to Uint8Array
    const uint8Array = new Uint8Array(buffer);

    const loadingTask = getDocument({ data: uint8Array });
    const pdfDocument = await loadingTask.promise;

    const numPages = pdfDocument.numPages;
    const pages: PageContent[] = [];

    for (let i = 1; i <= numPages; i++) {
        const page = await pdfDocument.getPage(i);
        const textContent = await page.getTextContent();

        const pageText = textContent.items
            .map((item: any) => item.str)
            .join(' ');

        pages.push({
            pageNumber: i,
            text: pageText,
            items: textContent.items.map((item: any) => ({
                str: item.str,
                transform: item.transform,
                width: item.width,
                height: item.height
            }))
        });
    }

    return pages;
};
