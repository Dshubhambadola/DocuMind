# 🧠 DocuMind

> **Your Intelligent, Private Document Analyst.**  
> *Transform static PDF documents into interactive conversations using Local LLMs and Vector Search.*

![DocuMind Banner](https://via.placeholder.com/1200x400/0f172a/ffffff?text=DocuMind+AI)

## 🚀 What is DocuMind?

**DocuMind** is a state-of-the-art document analysis platform that uses **Retrieval-Augmented Generation (RAG)** to let you "chat" with your documents. Unlike cloud-based solutions, DocuMind is designed for **privacy and security**, leveraging local Large Language Models (LLMs) via Ollama to ensure your sensitive data never leaves your infrastructure.

Whether it's complex legal contracts, technical manuals, or financial reports, DocuMind understands the context and provides instant, accurate answers with citations.

---

## ✨ Key Features

-   **🔒 100% Private & Secure**: Powered by local LLMs (Ollama), ensuring data sovereignty.
-   **⚡ Real-Time Streaming RAG**: Experience fluid, token-by-token responses just like ChatGPT.
-   **🔍 Semantic Vector Search**: Uses `pgvector` to find meaning, not just keywords.
-   **📄 Visual PDF Viewer**: Integrated high-fidelity PDF rendering with `react-pdf`.
-   **🎨 Premium UI/UX**: A beautiful, glass-morphic interface built with React & Tailwind CSS.
-   **🚀 Robust Ingestion Pipeline**: Asynchronous processing with Redis & BullMQ to handle large files.
-   **🔐 Secure Authentication**: JWT-based auth with encrypted password storage.

---

## 🛠️ Tech Stack

DocuMind is built as a high-performance Monorepo:

### **Frontend (Client)**
-   **Framework**: React 18 + Vite
-   **Styling**: Tailwind CSS + Custom Design System
-   **State Management**: React Hooks + Context API
-   **PDF Engine**: `react-pdf` (with custom worker optimizations)
-   **Icons**: Lucide React

### **Backend (Server)**
-   **Runtime**: Node.js (v20+)
-   **Framework**: Express.js with TypeScript
-   **Database**: PostgreSQL 15+ (with `pgvector` extension)
-   **Queue System**: Redis + BullMQ (Standard & Flow)
-   **AI Orchestration**: LangChain.js
-   **LLM Provider**: Ollama (Llama 3, Mistral, etc.)
-   **Storage**: S3-compatible (MinIO / AWS S3)

---

## 🏗️ Architecture Overview

1.  **Ingestion**: User uploads a PDF ➡️ File stored in S3 ➡️ Job added to BullMQ.
2.  **Processing**: Worker extracts text ➡️ Generates Embeddings (Nomic-Embed) ➡️ Stores vectors in Postgres/pgvector.
3.  **Retrieval**: User asks question ➡️ System converts query to vector ➡️ Semantic search finds relevant chunks.
4.  **Generation**: Relevant chunks + Query sent to Local LLM ➡️ LLM generates streaming response.

---

## 🚀 Getting Started

### Prerequisites
-   [Docker & Docker Compose](https://www.docker.com/)
-   [Node.js v20+](https://nodejs.org/)
-   [Ollama](https://ollama.com/) (running locally)

### Installation

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/yourusername/documind.git
    cd documind
    ```

2.  **Setup Environment Variables**
    Copy `.env.example` to `.env` in both `client` and `server` directories and configure your secrets.

3.  **Start Infrastructure (DB, Redis, MinIO)**
    ```bash
    docker-compose up -d
    ```

4.  **Initialize Database**
    ```bash
    cd server
    npx prisma migrate dev
    ```

5.  **Run Development Servers**
    *Server:*
    ```bash
    cd server
    npm run dev
    ```
    *Client:*
    ```bash
    cd client
    npm run dev
    ```

6.  **Pull LLM Models**
    Ensure Ollama is running, then pull the required models:
    ```bash
    ollama pull nomic-embed-text
    ollama pull llama3
    ```

### Access the App
Open your browser and navigate to `http://localhost:5173`.

---

## 📸 Screenshots

*(Add your screenshots here)*

---

## 🤝 Contributing

Contributions are welcome! Please fork the repository and submit a pull request.

## 📄 License

MIT License. Built with ❤️ by Shubham Badola.
