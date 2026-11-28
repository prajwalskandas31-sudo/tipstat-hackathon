# Sahayak

A memory system and agent for the assistant described above. The design is in [MEMORY.md](MEMORY.md).

## Run it

Copy `.env.example` to `.env` and paste the runtime key, then:

```bash
docker compose up --build        # memory service on port 8000
```

Without Docker (Windows: `venv\Scripts\activate`):

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python server.py
```

## Demo UI (runs outside Docker)

```bash
python demo.py                                 # demo API on 127.0.0.1:8090
cd ui && npm install && npm run build && npm start
```

Chat: http://127.0.0.1:3000 - admin console: http://127.0.0.1:3000/admin

## Libraries, APIs and models

| Used for | Name |
|---|---|
| Runtime LLM | `deepseek/deepseek-v4.1-flash` through `OPENAI_BASE_URL` (OpenRouter in development) |
| Embeddings (local) | `sentence-transformers/all-MiniLM-L6-v2`, via `sentence-transformers` and `torch` (CPU) |
| Keyword ranking | `rank-bm25` |
| Vector maths | `numpy` |
| Storage | SQLite (Python standard library) |
| Demo UI | Next.js 16.4.6, React 19.3.1 |
| Public APIs | the OpenAI-compatible chat completions API only |
