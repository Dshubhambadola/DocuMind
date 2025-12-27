import { Request, Response } from 'express';
import { hybridSearch } from '../services/search';
import { ChatOpenAI } from '@langchain/openai';
import { ChatOllama } from '@langchain/ollama';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

const PROVIDER = process.env.LLM_PROVIDER || 'ollama';

// Initialize Chat Model
let chatModel: ChatOpenAI | ChatOllama;

if (PROVIDER === 'openai') {
    chatModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o',
        streaming: true,
    });
} else {
    chatModel = new ChatOllama({
        baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
        model: 'llama3',
        streaming: true,
    });
}

export const chatWithDocument = async (req: Request, res: Response): Promise<any> => {
    try {
        const { query, documentIds, history } = req.body;

        if (!query || !documentIds) {
            return res.status(400).json({ error: 'Query and documentIds are required' });
        }

        // 1. Retrieve Context
        const results = await hybridSearch(query, documentIds);

        const context = results.map(r =>
            `[Page ${r.metadata.pageNumber}] ${r.content}`
        ).join('\n\n');

        // 2. Construct Prompt
        const systemPrompt = `You are DocuMind, an intelligent document assistant. 
Use the following pieces of retrieved context to answer the user's question. 
If you don't know the answer, say that you don't know. 
ALWAYS cite the page number for every claim like [Page X].
        
Context:
${context}`;

        const messages = [
            new SystemMessage(systemPrompt),
            ...(history || []).map((msg: any) =>
                msg.role === 'user' ? new HumanMessage(msg.content) : new SystemMessage(msg.content) // simplistic history
            ),
            new HumanMessage(query)
        ];

        // 3. Stream Response
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const stream = await chatModel.stream(messages);

        for await (const chunk of stream) {
            if (chunk.content) {
                res.write(`data: ${JSON.stringify({ token: chunk.content })}\n\n`);
            }
        }

        // Send Done signal ? Or just end.
        // res.write('data: [DONE]\n\n');
        res.end();

    } catch (error: any) {
        console.error('Chat Error:', error);
        // If headers not sent, send json error
        if (!res.headersSent) {
            res.status(500).json({ error: 'Failed to generate response' });
        } else {
            res.end();
        }
    }
};
