import { OpenAIEmbeddings } from '@langchain/openai';
import { OllamaEmbeddings } from '@langchain/ollama';

const PROVIDER = process.env.LLM_PROVIDER || 'ollama';

// Initialize Embedding Model
let embeddingsModel: OpenAIEmbeddings | OllamaEmbeddings;

if (PROVIDER === 'openai') {
    embeddingsModel = new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'text-embedding-3-small',
    });
} else {
    // Default to Ollama
    embeddingsModel = new OllamaEmbeddings({
        baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
        model: 'nomic-embed-text', // Ensure this model is pulled in Ollama
    });
}

export const generateEmbedding = async (text: string): Promise<number[]> => {
    try {
        const vector = await embeddingsModel.embedQuery(text);
        return vector;
    } catch (e) {
        console.error("Embedding Error", e);
        throw e;
    }
};
