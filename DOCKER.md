# Docker Deployment Guide

Complete guide for deploying the Resume RAG application using Docker.

---

## 📦 What's Included

The Docker setup includes:

- **PostgreSQL** - Main database (port 5432)
- **Qdrant** - Vector database (port 6333)
- **NestJS API** - Backend application (port 3000)
- **MinIO** (optional) - Local S3-compatible storage (port 9000)

---

## 🚀 Quick Deploy

### 1. Prerequisites

```bash
docker --version    # Docker 20.10+
docker-compose --version  # Docker Compose 2.0+
```

### 2. Set Environment Variables

```bash
# From project root
cd rag-app-api
cp .env.example .env

# Edit .env and add:
# - GEMINI_API_KEY
# - GROQ_API_KEY
# - Other configurations as needed
```

### 3. Deploy All Services

```bash
# From config directory
cd ../config
docker-compose up -d
```

### 4. Verify Services

```bash
# Check all services are running
docker-compose ps

# Check logs
docker-compose logs -f

# Test API
curl http://localhost:3000
```

---

## 🛠️ Building the API Image

### Build Locally

```bash
cd rag-app-api
docker build -t resume-rag-api:latest .
```

### Build with Docker Compose

```bash
cd config
docker-compose build api
```

### Build for Production

```bash
docker build \
  --build-arg NODE_ENV=production \
  --tag resume-rag-api:v1.0.0 \
  -f rag-app-api/Dockerfile \
  .
```

---

## 🔧 Configuration

### Environment Variables

Pass environment variables in `docker-compose.yml`:

```yaml
api:
  environment:
    DB_HOST: postgres
    DB_PASSWORD: ${DB_PASSWORD}
    GEMINI_API_KEY: ${GEMINI_API_KEY}
```

Or use an `.env` file:

```bash
docker-compose --env-file rag-app-api/.env up -d
```

### Using Secrets (Production)

```yaml
api:
  secrets:
    - db_password
    - jwt_secret
  environment:
    DB_PASSWORD_FILE: /run/secrets/db_password

secrets:
  db_password:
    file: ./secrets/db_password.txt
  jwt_secret:
    file: ./secrets/jwt_secret.txt
```

---

## 📊 Managing Services

### Start/Stop Services

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart specific service
docker-compose restart api

# Stop and remove volumes (⚠️ DATA LOSS)
docker-compose down -v
```

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api

# Last 100 lines
docker-compose logs --tail=100 api
```

### Execute Commands

```bash
# Database migrations
docker exec -i resume-rag-postgres psql -U postgres -d rag_resume < pd.db.txt

# Access PostgreSQL shell
docker exec -it resume-rag-postgres psql -U postgres -d rag_resume

# Access API container shell
docker exec -it resume-rag-api sh

# Check API health
docker exec resume-rag-api wget -qO- http://localhost:3000
```

---

## 🗄️ Database Management

### Initialize Database

```bash
# Copy SQL file to container
docker cp pd.db.txt resume-rag-postgres:/tmp/

# Execute SQL
docker exec -i resume-rag-postgres psql -U postgres -d rag_resume < /tmp/pd.db.txt
```

### Backup Database

```bash
# Backup
docker exec resume-rag-postgres pg_dump -U postgres rag_resume > backup.sql

# Restore
docker exec -i resume-rag-postgres psql -U postgres -d rag_resume < backup.sql
```

### Connect to Database

```bash
# From host machine
docker exec -it resume-rag-postgres psql -U postgres -d rag_resume

# Or using external client
psql -h localhost -p 5432 -U postgres -d rag_resume
```

---

## 🔍 Monitoring & Health Checks

### Service Health

```bash
# Check service health
docker-compose ps

# Inspect specific service
docker inspect resume-rag-api

# Health check endpoint
curl http://localhost:3000/health
```

### Resource Usage

```bash
# View resource usage
docker stats

# Specific service
docker stats resume-rag-api
```

---

## 🐛 Troubleshooting

### Service Won't Start

```bash
# Check logs
docker-compose logs api

# Rebuild image
docker-compose build --no-cache api
docker-compose up -d api

# Check network
docker network inspect config_resume-rag-network
```

### Database Connection Issues

```bash
# Verify PostgreSQL is ready
docker-compose logs postgres | grep "ready to accept connections"

# Test connection
docker exec resume-rag-postgres pg_isready -U postgres

# Check environment variables
docker exec resume-rag-api env | grep DB_
```

### Port Conflicts

```bash
# Check what's using port 3000
netstat -ano | findstr :3000  # Windows
lsof -i :3000                  # macOS/Linux

# Change port in docker-compose.yml
ports:
  - "3001:3000"  # External:Internal
```

### Out of Disk Space

```bash
# Clean up Docker
docker system prune -a

# Remove unused volumes
docker volume prune

# Remove specific volume
docker volume rm config_postgres_data
```

---

## 🚀 Production Deployment

### Use Production Docker Compose

```bash
# Create production compose file
cp docker-compose.yml docker-compose.prod.yml

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

### Recommended Production Settings

```yaml
api:
  restart: always
  environment:
    NODE_ENV: production
  deploy:
    resources:
      limits:
        cpus: "2"
        memory: 2G
      reservations:
        cpus: "1"
        memory: 1G
  logging:
    driver: "json-file"
    options:
      max-size: "10m"
      max-file: "3"
```

### Enable HTTPS (with Nginx)

```yaml
nginx:
  image: nginx:alpine
  ports:
    - "80:80"
    - "443:443"
  volumes:
    - ./nginx.conf:/etc/nginx/nginx.conf
    - ./ssl:/etc/nginx/ssl
  depends_on:
    - api
```

---

## 🔐 Security Best Practices

1. **Don't expose all ports publicly**

   ```yaml
   ports:
     - "127.0.0.1:5432:5432" # Only localhost
   ```

2. **Use secrets for sensitive data**
3. **Run as non-root user** (already configured in Dockerfile)
4. **Keep images updated**

   ```bash
   docker-compose pull
   docker-compose up -d
   ```

5. **Use environment-specific compose files**
6. **Enable Docker Content Trust**
   ```bash
   export DOCKER_CONTENT_TRUST=1
   ```

---

## 📝 Useful Commands Cheat Sheet

```bash
# Build & Start
docker-compose up -d --build

# View all containers
docker ps -a

# Remove stopped containers
docker-compose rm

# View volumes
docker volume ls

# Clean everything
docker system prune -a --volumes

# Export image
docker save resume-rag-api:latest | gzip > resume-rag-api.tar.gz

# Import image
docker load < resume-rag-api.tar.gz
```

---

## 📚 Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Reference](https://docs.docker.com/compose/compose-file/)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)

---

**Questions? Check [SETUP.md](../SETUP.md) for more details.**
