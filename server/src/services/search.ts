import { prisma } from '../db';
import { generateEmbedding } from './llm';

export interface SearchResult {
    id: string;
    content: string;
    score: number;
    metadata: {
        pageNumber: number;
        documentId: string;
    };
}

export const hybridSearch = async (query: string, documentIds: string[], limit = 5): Promise<SearchResult[]> => {
    // 1. Generate Query Embedding
    const embedding = await generateEmbedding(query);
    const embeddingString = `[${embedding.join(',')}]`;

    // 2. Perform Hybrid Search via Raw SQL
    // We combine Vector Similarity (1 - cosine distance) and Keyword Match (ts_rank)
    // Using simple Weighted Sum or RRF. Let's use Weighted Sum for simplicity.
    // Vector weight: 0.7, Keyword weight: 0.3

    // Note: We cast embedding to vector type.
    // We explicitly filter by documentIds if provided.

    // CAUTION: raw query needs to be safe. Prisma parameters handle basic safety but array handling in raw can be tricky.
    // easier to join documentIds manually or use specific prisma raw helpers if available.

    const docIdFilter = documentIds.length > 0
        ? `AND "documentId" IN (${documentIds.map(id => `'${id}'`).join(',')})`
        : '';

    interface RawSearchResult {
        id: string;
        content: string;
        pageNumber: number;
        documentId: string;
        v_score: number;
        k_score: number;
        final_score: number;
    }

    const results = await prisma.$queryRawUnsafe<RawSearchResult[]>(`
        WITH vector_search AS (
            SELECT id, content, "pageNumber", "documentId",
                   1 - (embedding <=> '${embeddingString}'::vector) as vector_score
            FROM "Chunk"
            WHERE 1=1 ${docIdFilter}
            ORDER BY vector_score DESC
            LIMIT ${limit * 2}
        ),
        keyword_search AS (
            SELECT id, content, "pageNumber", "documentId",
                   ts_rank_cd(to_tsvector('english', content), plainto_tsquery('english', $1)) as keyword_score
            FROM "Chunk"
            WHERE to_tsvector('english', content) @@ plainto_tsquery('english', $1)
            ${docIdFilter}
            ORDER BY keyword_score DESC
            LIMIT ${limit * 2}
        )
        SELECT 
            COALESCE(v.id, k.id) as id,
            COALESCE(v.content, k.content) as content,
            COALESCE(v."pageNumber", k."pageNumber") as "pageNumber",
            COALESCE(v."documentId", k."documentId") as "documentId",
            COALESCE(v.vector_score, 0) as v_score,
            COALESCE(k.keyword_score, 0) as k_score,
            (COALESCE(v.vector_score, 0) * 0.7 + COALESCE(k.keyword_score, 0) * 0.3) as final_score
        FROM vector_search v
        FULL OUTER JOIN keyword_search k ON v.id = k.id
        ORDER BY final_score DESC
        LIMIT ${limit};
    `, query);

    return results.map((r: RawSearchResult) => ({
        id: r.id,
        content: r.content,
        score: r.final_score,
        metadata: {
            pageNumber: r.pageNumber,
            documentId: r.documentId
        }
    }));
};
