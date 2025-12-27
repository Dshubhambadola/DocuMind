import { Queue, Worker, Job } from 'bullmq';
import { redisConnection } from '../config/redis';
import { prisma } from '../db';
import { getFileStream } from '../services/storage';
import { extractPdfContent } from '../utils/pdfParser';
import { chunkText } from '../utils/chunker';
import { generateEmbedding } from '../services/llm';
import { Readable } from 'stream';

export const INGESTION_QUEUE_NAME = 'ingestion-queue';

export const ingestionQueue = new Queue(INGESTION_QUEUE_NAME, {
    connection: redisConnection,
});

// Helper to convert stream to buffer
const streamToBuffer = async (stream: Readable): Promise<Buffer> => {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
};

export const initWorker = () => {
    const worker = new Worker(INGESTION_QUEUE_NAME, async (job: Job) => {
        const { documentId, s3Key, mimetype } = job.data;
        console.log(`Processing Document: ${documentId}`);

        try {
            // 1. Update Status to PROCESSING
            await prisma.document.update({
                where: { id: documentId },
                data: { status: 'PROCESSING' }
            });

            // 2. Download File
            const fileStream = await getFileStream(s3Key);
            const buffer = await streamToBuffer(fileStream as Readable);

            // 3. Extract Text & Metadata
            // TODO: Handle other mimetypes. For now assume PDF.
            let pages = [];
            if (mimetype === 'application/pdf') {
                pages = await extractPdfContent(buffer);
            } else {
                // Determine text handler for other types
                throw new Error(`Unsupported mimetype: ${mimetype}`);
            }

            // 4. Chunk & Embed & Store
            // We process page by page to keep context
            for (const page of pages) {
                const chunks = await chunkText(page.text, page.pageNumber);

                for (const chunk of chunks) {
                    const embedding = await generateEmbedding(chunk.content);

                    // Create Chunk Record (without vector first)
                    const createdChunk = await prisma.chunk.create({
                        data: {
                            documentId,
                            content: chunk.content,
                            pageNumber: chunk.metadata.pageNumber,
                            bbox: page.items // Storing full page items as bbox context for now (simplistic)
                        }
                    });

                    // Update with Vector (Prisma Config needs to support this or raw query)
                    // Using raw query for pgvector compatibility
                    const embeddingString = `[${embedding.join(',')}]`;
                    await prisma.$executeRaw`
                        UPDATE "Chunk"
                        SET embedding = ${embeddingString}::vector
                        WHERE id = ${createdChunk.id}
                    `;
                }
            }

            // 5. Update Status to READY
            await prisma.document.update({
                where: { id: documentId },
                data: { status: 'READY' }
            });

            console.log(`Document ${documentId} processed successfully.`);

        } catch (error: any) {
            console.error(`Job ${job.id} failed:`, error);
            await prisma.document.update({
                where: { id: documentId },
                data: { status: 'FAILED', metadata: { error: error.message } }
            });
            throw error;
        }

    }, {
        connection: redisConnection,
        concurrency: 5 // Process 5 docs in parallel
    });

    worker.on('completed', job => {
        console.log(`Job ${job.id} has completed!`);
    });

    worker.on('failed', (job, err) => {
        console.log(`Job ${job?.id} has failed with ${err.message}`);
    });

    return worker;
};
