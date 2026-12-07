# RAG Knowledge Assistant

A modern, production-ready AI-powered RAG (Retrieval-Augmented Generation) web application that allows you to upload your own documents and ask questions about them.

## Features

- **Multi-format Support**: Upload PDF, DOCX, TXT, CSV, and Markdown files.
- **Local RAG Pipeline**: Secure local embedding and retrieval using ChromaDB and SentenceTransformers.
- **Online Fallback**: Seamlessly falls back to online knowledge via LLMs when local documents don't contain the answer.
- **Transparent Citations**: Answers are clearly marked with their source (Green: Documents, Blue: Online, Yellow: Mixed).
- **Modern UI**: A beautiful, responsive React dashboard powered by Tailwind CSS.

## Getting Started

### Prerequisites

- Docker and Docker Compose installed.
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

### Setup

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your `GEMINI_API_KEY` (from Google AI Studio) to the `.env` file.

### Running with Docker

Run the entire stack using Docker Compose:

```bash
docker compose up --build
```

The services will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

## Architecture

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts.
- **Backend**: Python, FastAPI, SQLAlchemy, LangChain, SentenceTransformers.
- **Vector Database**: ChromaDB.
- **Metadata Database**: PostgreSQL.
