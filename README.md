# Resume RAG App

An AI-powered resume intelligence backend built with **NestJS**, **PostgreSQL**, **Qdrant Vector DB**, **Google Gemini embeddings**, and **AWS S3 / MinIO** storage.

---

## 🚀 Quick Start

**New here?** Start with these guides:

1. **[QUICKSTART.md](QUICKSTART.md)** - Get running in 5 minutes using Docker
2. **[SETUP.md](SETUP.md)** - Complete setup guide with detailed instructions
3. **[api.http](config/api.http)** - Test all API endpoints

---

## Tech Stack

| Layer            | Technology                             |
| ---------------- | -------------------------------------- |
| API Framework    | NestJS (TypeScript)                    |
| Primary Database | PostgreSQL + TypeORM                   |
| Vector Database  | Qdrant (self-hosted via Docker)        |
| Embeddings       | Google Gemini (`gemini-embedding-001`) |
| File Storage     | AWS S3 / MinIO                         |
| Auth             | JWT (via `@nestjs/jwt`)                |
| PDF Parsing      | Custom PDF helper                      |

---

## Folder Structure

```
resume-rag-app/
│
├── config/
│   ├── docker-compose.yml      # Qdrant container setup
│   ├── notes.md                # Dev notes & architecture sketch
│   └── pd.db.txt               # PostgreSQL DB notes / seeds
│
└── rag-app-api/                # NestJS application
    ├── src/
    │   ├── app.module.ts           # Root module (DB, JWT, Guards, all imports)
    │   ├── main.ts                 # Bootstrap entry point
    │   │
    │   ├── core/                   # Shared / cross-cutting concerns
    │   │   ├── core.module.ts
    │   │   ├── constant/
    │   │   │   └── models.ts           # Enums (APP_ROLES, APP_TYPES), interfaces
    │   │   ├── embedding-handler/
    │   │   │   └── embedding.handler.ts    # Gemini embedding service
    │   │   ├── entities/
    │   │   │   └── all-entities.ts         # TypeORM entity list
    │   │   ├── filters/
    │   │   │   └── global-exception.filter.ts  # Global error handler
    │   │   ├── guard/
    │   │   │   ├── auth.guard.ts           # JWT validation guard
    │   │   │   ├── roles.guard.ts          # Role-based access guard
    │   │   │   └── util.guard.ts           # @Roles() / @AllowAll() decorators
    │   │   ├── helpers/
    │   │   │   ├── current-user.decorator.ts   # @CurrentUser() param decorator
    │   │   │   ├── db.helpers.ts               # ServiceHelper (DB function calls)
    │   │   │   └── pdf.helper.ts               # PDF text extraction
    │   │   └── vector-handler/
    │   │       └── vector.handler.ts        # Qdrant REST client (VectorService)
    │   │
    │   ├── resumes/                # Resume feature module
    │   │   ├── resumes.controller.ts
    │   │   ├── resumes.module.ts
    │   │   └── services/
    │   │       └── resumes.service.ts
    │   │
    │   ├── upload/                 # AWS S3 / MinIO file upload module
    │   │   ├── upload.module.ts
    │   │   ├── upload.service.ts
    │   │   └── upload.service.spec.ts
    │   │
    │   └── users-module/           # User & Admin auth module
    │       ├── users-module.module.ts
    │       ├── controllers/
    │       │   ├── users-module.controller.ts    # /users/* routes
    │       │   └── admin-module.controller.ts    # /admin/* routes
    │       └── services/
    │           ├── users-module.service.ts
    │           └── users-module.service.spec.ts
    │
    └── test/
        ├── app.e2e-spec.ts
        └── jest-e2e.json
```

---

## API Endpoints

### Auth & Users — `/users`

| Method  | Route                    | Auth            | Description                          |
| ------- | ------------------------ | --------------- | ------------------------------------ |
| `POST`  | `/users/auth/login`      | Public          | Login as a regular user, returns JWT |
| `POST`  | `/users/register`        | Public          | Register a new user (role: USER)     |
| `PATCH` | `/users/update/:user_id` | JWT (self only) | Update own user profile              |

### Admin — `/admin`

| Method  | Route                    | Auth             | Description                 |
| ------- | ------------------------ | ---------------- | --------------------------- |
| `POST`  | `/admin/auth/login`      | Public           | Login as admin, returns JWT |
| `PATCH` | `/admin/update/:user_id` | JWT + ADMIN role | Update any user as admin    |

### Resumes — `/resumes`

| Method | Route             | Auth             | Description                                         |
| ------ | ----------------- | ---------------- | --------------------------------------------------- |
| `POST` | `/resumes/upload` | JWT + USER role  | Upload a PDF resume and trigger processing pipeline |
| `GET`  | `/resumes/search` | JWT + USER/ADMIN | Semantic search across resumes with metadata        |

**Search Parameters:**

- `q` (required) - Search query (e.g., "python developer")
- `limit` (optional) - Max results (default: 10)

**Access Control:**

- Users can only search their own resumes
- Admins can search all resumes in the system

---

## Core Modules

### `EmbeddingService` (`core/embedding-handler`)

Wraps the **Google Gemini `gemini-embedding-001`** model. Takes a text string and returns a dense float vector used for semantic search.

### `VectorService` (`core/vector-handler`)

A thin **HTTP client for Qdrant**. Provides:

- `createCollection(name, vectorSize)` — creates a Qdrant collection with Cosine similarity
- `upsert(collection, points[])` — auto-creates collection if missing, then upserts vector points
- `search(collection, vector, limit, filter?)` — semantic nearest-neighbour search
- `deleteByFilter(collection, filter)` — remove points by metadata filter

### `UploadService` (`upload/`)

Wraps the **AWS SDK v3** for S3-compatible storage (also supports MinIO via `forcePathStyle`). Handles file uploads and generates signed download URLs.

### `ServiceHelper` (`core/helpers/db.helpers`)

Utility that calls **PostgreSQL stored functions** (`func_*`) through TypeORM's `DataSource`, mapping results to typed responses.

---

## Resume Processing Pipeline

When a user uploads a PDF via `POST /resumes/upload`, the following async pipeline runs:

```
PDF buffer
   │
   ▼
extractTextFromPDF()          ← pdf.helper.ts
   │
   ▼
jsonBuilderUsingAi()           ← LLM structures raw text into JSON
   │
   ├──► PostgreSQL             ← func_manage_resume() stores resume record
   │         returns resume_id
   │
   ▼
buildVectorChunks()            ← splits structured JSON into chunks (VectorChunk[])
   │
   for each chunk:
   ▼
EmbeddingService.embedQuestion()   ← Gemini API → float[]
   │
   ▼
VectorService.upsert()             ← stores vectors + metadata in Qdrant
```

A **resume upload limit** is checked first via `func_check_resume_limit()` before the pipeline starts.

---

## Infrastructure

### Docker — Qdrant (`config/docker-compose.yml`)

```bash
docker compose -f config/docker-compose.yml up -d
```

Starts Qdrant on:

- `6333` — REST API
- `6334` — gRPC

API key: `super-secret-qdrant-key` (set via `QDRANT__SERVICE__API_KEY`)

---

## Environment Variables

| Variable                | Description                                    |
| ----------------------- | ---------------------------------------------- |
| `DB_HOST`               | PostgreSQL host                                |
| `DB_USER`               | PostgreSQL username                            |
| `DB_PASSWORD`           | PostgreSQL password                            |
| `DB_NAME`               | PostgreSQL database name                       |
| `QDRANT_URL`            | Qdrant base URL (e.g. `http://localhost:6333`) |
| `QDRANT_API_KEY`        | Qdrant API key                                 |
| `GEMINI_API_KEY`        | Google Gemini API key                          |
| `AWS_BUCKET_NAME`       | S3 / MinIO bucket name                         |
| `AWS_REGION`            | AWS region                                     |
| `AWS_ACCESS_KEY_ID`     | AWS access key                                 |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key                                 |
| `S3_ENDPOINT`           | Custom endpoint for MinIO                      |

---

## Roles

| Role    | Value | Capabilities                                      |
| ------- | ----- | ------------------------------------------------- |
| `ADMIN` | `1`   | Login via `/admin`, manage any user               |
| `USER`  | `2`   | Login via `/users`, upload and manage own resumes |
