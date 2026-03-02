# Resume RAG App - Complete Setup & Workflow Guide

This guide will walk you through setting up and running the Resume RAG application from scratch.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Database Setup](#database-setup)
4. [Environment Configuration](#environment-configuration)
5. [Running the Application](#running-the-application)
6. [Testing the APIs](#testing-the-apis)
7. [Architecture Overview](#architecture-overview)
8. [Troubleshooting](#troubleshooting)

---

## 🛠️ Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** v18+ and npm
- **PostgreSQL** v14+
- **Docker & Docker Compose** (for Qdrant vector database)
- **Git**
- **Google Gemini API Key** ([Get it here](https://ai.google.dev/))
- **GROQ API Key** (for LLM-based resume parsing)
- **AWS S3** or **MinIO** (for file storage)

---

## 🚀 Initial Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd resume-rag-app
```

### 2. Install Dependencies

```bash
cd rag-app-api
npm install
```

### 3. Start Qdrant Vector Database

```bash
# From the root directory
cd config
docker-compose up -d

# Verify Qdrant is running
curl http://localhost:6333/collections
```

You should see an empty collections list: `{"result":{"collections":[]},...}`

---

## 🗄️ Database Setup

### 1. Create PostgreSQL Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE rag_resume;

# Connect to the database
\c rag_resume

# Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

### 2. Run Database Scripts

Execute all SQL commands from `config/pd.db.txt`:

```bash
# Option 1: From psql
\i config/pd.db.txt

# Option 2: Using psql command
psql -U postgres -d rag_resume -f config/pd.db.txt
```

This will create:

- ✅ Tables: `user_master`, `resume_inventory`
- ✅ Functions: `func_login`, `func_manage_user`, `func_manage_resume`, `func_get_resume_metadata`, etc.
- ✅ Default admin user: `admin@admin.com` / `123456`

### 3. Verify Database Setup

```sql
-- Check tables
SELECT tablename FROM pg_tables WHERE schemaname = 'public';

-- Check functions
SELECT proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace;

-- Verify admin user
SELECT * FROM user_master WHERE role_id = 1;
```

---

## ⚙️ Environment Configuration

### 1. Create Environment File

```bash
cd rag-app-api
cp .env.example .env
```

### 2. Configure `.env`

```env
# Server
PORT=3000
NODE_ENV=development

# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password_here
DB_NAME=rag_resume

# JWT Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRY=2h

# Qdrant Vector Database
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=super-secret-qdrant-key

# Google Gemini Embeddings
GEMINI_API_KEY=your_gemini_api_key_here

# GROQ AI (for resume parsing)
GROQ_API_URL=https://api.groq.com/openai/v1/chat/completions
GROQ_API_KEY=your_groq_api_key_here

# AWS S3 / MinIO File Storage
AWS_BUCKET_NAME=resume-bucket
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# Optional: For MinIO (local S3-compatible storage)
S3_ENDPOINT=http://localhost:9000
```

### 3. Get Required API Keys

#### Google Gemini API Key

1. Visit https://ai.google.dev/
2. Sign in with your Google account
3. Go to "Get API Key"
4. Create a new API key
5. Copy and paste into `.env`

#### GROQ API Key

1. Visit https://console.groq.com/
2. Sign up / Sign in
3. Go to API Keys section
4. Create a new API key
5. Copy and paste into `.env`

---

## 🏃 Running the Application

### Development Mode

```bash
cd rag-app-api
npm run start:dev
```

The API will start at `http://localhost:3000`

### Production Mode

```bash
cd rag-app-api
npm run build
npm run start:prod
```

### Using Docker (Recommended for Production)

```bash
# Build the Docker image
docker build -t resume-rag-api:latest -f rag-app-api/Dockerfile .

# Run the container
docker run -p 3000:3000 \
  --env-file rag-app-api/.env \
  resume-rag-api:latest
```

### Using Docker Compose (All Services)

```bash
docker-compose up -d
```

This will start:

- ✅ PostgreSQL
- ✅ Qdrant
- ✅ NestJS API
- ✅ MinIO (optional)

---

## 🧪 Testing the APIs

### 1. Using REST Client (VS Code Extension)

1. Install **REST Client** extension in VS Code
2. Open `config/api.http`
3. Click "Send Request" above any API endpoint

### 2. Login as Admin

```http
POST http://localhost:3000/admin/auth/login
Content-Type: application/json

{
  "user_name": "admin@admin.com",
  "pwd": "123456"
}
```

**Response:**

```json
{
  "status": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { ... }
  }
}
```

Copy the `token` value.

### 3. Register a New User

```http
POST http://localhost:3000/users/register
Content-Type: application/json

{
  "payload": {
    "user_name": "john_doe",
    "pwd": "password123",
    "contact_info": {
      "email": "john@example.com",
      "mobile": "1234567890"
    }
  }
}
```

### 4. Login as User

```http
POST http://localhost:3000/users/auth/login
Content-Type: application/json

{
  "user_name": "john_doe",
  "pwd": "password123"
}
```

### 5. Upload a Resume

```bash
curl -X POST http://localhost:3000/resumes/upload \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -F "file=@/path/to/your/resume.pdf"
```

**Or using REST Client:**

```http
POST http://localhost:3000/resumes/upload
Authorization: Bearer YOUR_USER_TOKEN
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary

------WebKitFormBoundary
Content-Disposition: form-data; name="file"; filename="resume.pdf"
Content-Type: application/pdf

< C:/path/to/your/resume.pdf
------WebKitFormBoundary--
```

### 6. Search Resumes

```http
GET http://localhost:3000/resumes/search?q=python developer&limit=10
Authorization: Bearer YOUR_USER_TOKEN
```

**Response:**

```json
{
  "query": "python developer",
  "total_results": 3,
  "results": [
    {
      "resume_id": "uuid...",
      "score": 0.89,
      "chunk_type": "skills",
      "matched_text": "Skills include Python, Django, FastAPI...",
      "metadata": {
        "user_name": "john_doe",
        "personal_info": { "name": "John Doe", "email": "..." },
        "skills": ["Python", "Django", "FastAPI"],
        ...
      }
    }
  ]
}
```

---

## 🏗️ Architecture Overview

### Request Flow

```
User Request
    │
    ▼
[Auth Guard] ──────► JWT Validation
    │
    ▼
[Roles Guard] ─────► Role Check (ADMIN/USER)
    │
    ▼
[Controller] ──────► Route Handler
    │
    ▼
[Service] ─────────► Business Logic
    │
    ├─► PostgreSQL ─► Structured Data (users, resumes)
    ├─► Qdrant ────► Vector Embeddings (semantic search)
    ├─► Gemini API ─► Text Embeddings
    ├─► GROQ API ───► Resume Parsing
    └─► S3/MinIO ───► File Storage
```

### Resume Upload Pipeline

```
1. Upload PDF
   ↓
2. Extract Text (pdf-parse)
   ↓
3. Parse with AI (GROQ LLM)
   ↓
4. Store in PostgreSQL
   ↓
5. Create Vector Chunks
   ↓
6. Generate Embeddings (Gemini)
   ↓
7. Store in Qdrant
   ↓
8. Return Success
```

### Search Pipeline

```
1. Search Query
   ↓
2. Generate Embedding (Gemini)
   ↓
3. Vector Search (Qdrant)
   ↓
4. Get Resume IDs
   ↓
5. Fetch Metadata (PostgreSQL)
   ↓
6. Combine & Return Results
```

---

## 🐛 Troubleshooting

### Issue: Database connection failed

**Solution:**

```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql  # Linux
brew services list               # macOS
services.msc                     # Windows

# Test connection
psql -U postgres -d rag_resume -c "SELECT version();"
```

### Issue: Qdrant connection failed

**Solution:**

```bash
# Check if Qdrant container is running
docker ps | grep qdrant

# Check logs
docker logs qdrant

# Restart Qdrant
cd config
docker-compose restart
```

### Issue: Invalid PDF structure

**Solution:**

- Ensure the PDF file is valid and not corrupted
- Try with a different PDF file
- Check the file path in your request

### Issue: Gemini API rate limit

**Solution:**

- Check your API quota at https://ai.google.dev/
- Implement rate limiting in your application
- Consider upgrading your API plan

### Issue: Resume not appearing in search

**Solution:**

1. Check if the upload was successful
2. Verify vectors were created in Qdrant:
   ```bash
   curl http://localhost:6333/collections/resumes
   ```
3. Check PostgreSQL for resume record:
   ```sql
   SELECT * FROM resume_inventory ORDER BY created_at DESC LIMIT 5;
   ```

---

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Qdrant Documentation](https://qdrant.tech/documentation/)
- [Google Gemini API](https://ai.google.dev/docs)
- [PostgreSQL Functions](https://www.postgresql.org/docs/current/sql-createfunction.html)

---

## 🤝 Support

If you encounter issues:

1. Check the logs: `docker-compose logs -f api`
2. Verify environment variables are set correctly
3. Ensure all services (PostgreSQL, Qdrant) are running
4. Review the error messages in the console

---

## 📝 Next Steps

1. ✅ Complete setup following this guide
2. ✅ Test all API endpoints
3. ✅ Upload sample resumes
4. ✅ Perform search queries
5. 🚀 Deploy to production

---

**Happy Coding! 🎉**
