import { extractPdfContent } from '../src/utils/pdfParser';

const testPdf = async () => {
    try {
        console.log("Testing PDF Dynamic Import...");
        const dummyBuffer = Buffer.from('%PDF-1.4 ... dummy content');

        try {
            await extractPdfContent(dummyBuffer);
        } catch (e: any) {
            // Expected to fail parsing, but IF it is "MODULE_NOT_FOUND" or "DOMMatrix" then we failed.
            if (e.code === 'MODULE_NOT_FOUND' || e.message.includes('DOMMatrix')) {
                throw e;
            }
            console.log("Import success! (Parsing failed as expected for dummy buffer)");
            console.log("Error was:", e.message);
        }
    } catch (e: any) {
        console.error("Test FATAL:", e);
        process.exit(1);
    }
}

testPdf();
