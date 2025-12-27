import { extractPdfContent } from '../src/utils/pdfParser';
import * as fs from 'fs';
import * as path from 'path';

const testPdf = async () => {
    try {
        console.log("Creating dummy PDF buffer...");
        // Minimal valid PDF header/trailer (not real PDF content, might fail parsing but check imports)
        // Actually valid PDF is better.
        // Let's just check if import throws DOMMatrix error.

        console.log("Import successful if we reached here?");
        // The import happens at top level. If runtime fails on import, we won't reach here?
        // Actually, the error `DOMMatrix is not defined` happened at webpack require time in the user trace.

        console.log("PDF Parser loaded successfully!");
    } catch (e) {
        console.error("Test failed:", e);
    }
}

testPdf();
