
import { prisma } from '../src/db';

async function main() {
    console.log('Attempting to alter vector dimension to 768...');
    try {
        // Changing dimension requires empty table or casting. Let's truncate.
        console.log('Clearing existing chunks to avoid casting errors...');
        await prisma.chunk.deleteMany({});

        console.log('Altering column type...');
        // Force alter the column.
        // NOTE: This uses raw SQL which bypasses Prisma's type checking.
        // If this fails, it might be due to open connections or locks, but in dev it should work.
        await prisma.$executeRawUnsafe(`ALTER TABLE "Chunk" ALTER COLUMN embedding TYPE vector(768);`);

        console.log('Successfully altered column to vector(768)!');
    } catch (error) {
        console.error('Error altering column:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
