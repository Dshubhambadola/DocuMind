import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Document } from '@langchain/core/documents';

export interface ChunkResult {
    content: string;
    metadata: {
        pageNumber: number;
        bbox?: any;
    };
}

export const chunkText = async (text: string, pageNumber: number): Promise<ChunkResult[]> => {
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    const docs = await splitter.createDocuments([text]);

    return docs.map((doc: Document) => ({
        content: doc.pageContent,
        metadata: {
            pageNumber,
        },
    }));
};
