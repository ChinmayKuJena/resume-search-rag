# Quick Start Guide - Resume RAG App

Get the Resume RAG application running in **5 minutes**!

---

## 🚀 Quick Start (Docker - Recommended)

### 1. Prerequisites

- Docker & Docker Compose installed
- Google Gemini API Key ([Get it here](https://ai.google.dev/))
- GROQ API Key ([Get it here](https://console.groq.com/))

### 2. Clone & Configure

```bash
# Clone repository
git clone <your-repo-url>
cd resume-rag-app

# Create environment file
cd rag-app-api
cp .env.example .env

# Edit .env and add your API keys:
# GEMINI_API_KEY=your_key_here
# GROQ_API_KEY=your_key_here
```

### 3. Start All Services

```bash
# From the config directory
cd ../config
docker-compose up -d
```

This starts:

- ✅ PostgreSQL (port 5432)
- ✅ Qdrant Vector DB (port 6333)
- ✅ NestJS API (port 3000)

### 4. Initialize Database

```bash
# Wait for PostgreSQL to be ready (check with docker-compose logs postgres)
# Then run the database setup script
docker exec -i resume-rag-postgres psql -U postgres -d rag_resume < pd.db.txt
```

### 5. Test the API

```bash
# Health check
curl http://localhost:3000

# Login as admin
curl -X POST http://localhost:3000/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"user_name":"admin@admin.com","pwd":"123456"}'
```

**🎉 You're ready! Check [SETUP.md](SETUP.md) for detailed documentation.**

---

## 🛠️ Quick Start (Local Development)

### 1. Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Docker (for Qdrant)

### 2. Install Dependencies

```bash
cd rag-app-api
npm install
```

### 3. Start Qdrant

```bash
cd ../config
docker-compose up -d qdrant
```

### 4. Setup Database

```bash
# Create database
psql -U postgres -c "CREATE DATABASE rag_resume;"

# Run migrations
psql -U postgres -d rag_resume -f pd.db.txt
```

### 5. Configure Environment

```bash
cd ../rag-app-api
cp .env.example .env
# Edit .env with your configuration
```

### 6. Start Development Server

```bash
npm run start:dev
```

**API available at:** `http://localhost:3000`

---

## 📝 Default Credentials

| Role  | Username          | Password |
| ----- | ----------------- | -------- |
| Admin | `admin@admin.com` | `123456` |

---

## 🧪 Testing

### Option 1: REST Client (VS Code)

1. Install **REST Client** extension
2. Open `config/api.http`
3. Click "Send Request" on any endpoint

### Option 2: cURL

```bash
# Login
curl -X POST http://localhost:3000/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"user_name":"admin@admin.com","pwd":"123456"}'

# Upload resume (replace TOKEN)
curl -X POST http://localhost:3000/resumes/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/resume.pdf"

# Search resumes
curl -X GET "http://localhost:3000/resumes/search?q=python%20developer" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🐛 Troubleshooting

### Services not starting?

```bash
# Check logs
docker-compose logs

# Restart services
docker-compose restart
```

### Database connection error?

```bash
# Check if PostgreSQL is ready
docker-compose logs postgres

# Manually connect
docker exec -it resume-rag-postgres psql -U postgres -d rag_resume
```

### API not responding?

```bash
# Check API logs
docker-compose logs api

# Verify environment variables
docker exec resume-rag-api env | grep GEMINI
```

---

## 📚 Next Steps

- 📖 Read [SETUP.md](SETUP.md) for detailed setup instructions
- 📖 Read [README.md](README.md) for architecture overview
- 🧪 Test APIs using [config/api.http](config/api.http)
- 🚀 Deploy to production (see SETUP.md)

---

## 🆘 Need Help?

1. Check [SETUP.md](SETUP.md) for detailed documentation
2. Review logs: `docker-compose logs -f`
3. Verify all services are running: `docker-compose ps`

---

**Happy Coding! 🚀**
