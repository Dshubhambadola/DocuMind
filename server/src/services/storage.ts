import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const s3Client = new S3Client({
    region: process.env.S3_REGION || 'us-east-1',
    endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
        secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
    },
    forcePathStyle: true, // Needed for MinIO
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'documents';

export const uploadFile = async (key: string, body: Buffer, contentType: string) => {
    const command = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: body,
        ContentType: contentType,
    });

    await s3Client.send(command);
    return key;
};

export const getSignedDownloadUrl = async (key: string) => {
    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
    });
    // Expire in 1 hour
    return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

export const getFileUrl = async (key: string) => {
    // In a real app we might use signed URLs for private docs
    // For RAG processing we might need to download the stream
    return `${process.env.S3_ENDPOINT}/${BUCKET_NAME}/${key}`;
};

export const getFileStream = async (key: string) => {
    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key
    });
    const response = await s3Client.send(command);
    return response.Body;
};

export const initBucket = async () => {
    // Check if bucket exists, create if not (helpful for local dev)
    try {
        await s3Client.send(new PutObjectCommand({ Bucket: BUCKET_NAME, Key: '.init', Body: '' }));
    } catch (e) {
        // Simple check - in production use HeadBucket
        // For local MinIO, we usually pre-create or let standard error handling work
        console.log('Bucket might need initialization or already exists');
    }
};
