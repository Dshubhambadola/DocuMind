#!/bin/bash

echo "Checking Ollama status..."
if ! command -v ollama &> /dev/null; then
    echo "Ollama is not installed. Please install it from https://ollama.com"
    exit 1
fi

echo "Pulling models..."
ollama pull llama3
ollama pull nomic-embed-text

echo "Models pulled successfully!"
