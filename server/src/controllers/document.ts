import { Request, Response } from 'express';
import { prisma } from '../db';
import { uploadFile } from '../services/storage';
import { ingestionQueue } from '../queue/ingestion';
import path from 'path';

export const uploadDocument = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const { originalname, buffer, mimetype } = req.file;
        // TODO: Get userId from Auth middleware. hardcoded for now.
        // We strictly need a user to associate the doc with.
        // If not auth implementation yet, create a dummy user or use a fixed one.
        // For now, let's assume we pass userId in body or headers, or find the first user.
        let userId = req.body.userId;

        if (!userId) {
            // Fallback: Create or get a default user for dev
            const defaultUser = await prisma.user.upsert({
                where: { email: 'dev@documind.ai' },
                create: { email: 'dev@documind.ai', password: 'password' },
                update: {}
            });
            userId = defaultUser.id;
        }

        // 1. Upload to S3/MinIO
        const s3Key = `${userId}/${Date.now()}-${originalname}`;
        await uploadFile(s3Key, buffer, mimetype);

        // 2. Create DB Record
        const document = await prisma.document.create({
            data: {
                userId,
                filename: originalname,
                s3Key,
                status: 'QUEUED',
                metadata: {
                    mimetype,
                    size: req.file.size
                }
            },
        });

        // 3. Add to Ingestion Queue
        await ingestionQueue.add('process-document', {
            documentId: document.id,
            s3Key,
            mimetype
        });

        res.status(201).json({ message: 'Document uploaded successfully', documentId: document.id });
    } catch (error: any) {
        console.error('Upload Error:', error);
        res.status(500).json({ error: 'Failed to upload document', details: error.message });
    }
};

export const serveDocument = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const document = await prisma.document.findUnique({
            where: { id }
        });

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // Stream the file directly to client to avoid CORS/Network issues with MinIO URL
        // This is strictly better for local dev with Docker
        const { getFileStream } = require('../services/storage');
        const fileStream = await getFileStream(document.s3Key);

        const metadata = document.metadata as Record<string, any>;
        res.setHeader('Content-Type', metadata?.mimetype || 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${document.filename}"`);

        fileStream.pipe(res);
    } catch (error) {
        console.error("Serve Document Error", error);
        res.status(500).json({ error: 'Failed to retrieve document content' });
    }
};

export const listDocuments = async (req: Request, res: Response) => {
    try {
        const documents = await prisma.document.findMany({
            orderBy: { createdAt: 'desc' },
            // where: { userId: req.user.id } // TODO: Auth
        });
        res.json(documents);
    } catch (error) {
        res.status(500).json({ error: 'Failed to list documents' });
    }
};

export const deleteDocument = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        await prisma.document.delete({ where: { id } });
        // TODO: Trigger cleanup of S3 and Vectors (Cascade delete handles vectors usually, but not S3)
        res.json({ message: 'Document deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete' });
    }
};
