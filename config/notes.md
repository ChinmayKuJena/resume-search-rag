# 🧠 AI Resume Intelligence Backend – Architecture

This project implements an AI-powered resume intelligence system using
NestJS, PostgreSQL, Qdrant Vector DB, Gemini embeddings, and Groq LLM.

---

## 📁 Project Structure

```text
src/
├─ core/
│  ├─ entities/                 # Shared database entities
│  ├─ auth/
│  │  ├─ auth.guard.ts          # JWT auth guard
│  │  ├─ util.guard.ts          # @AllowAll() decorator
│  ├─ exceptions/
│  │  └─ global-exception.filter.ts
│  ├─ embeddings/
│  │  └─ gemini-embedding.service.ts
│  ├─ vector/
│  │  └─ vector.service.ts      # Generic Qdrant integration
│
├─ users/
│  ├─ user.entity.ts
│  ├─ user.service.ts
│  ├─ user.controller.ts
│
├─ resumes/
│  ├─ resume.entity.ts
│  ├─ resume.service.ts
│  ├─ resume.controller.ts
│
├─ admin/
│  ├─ admin-search.service.ts
│  ├─ admin.controller.ts
```

## TODOS

- Vector Handler
- embeding handler
- resumer handler
  - resume upload to s3
  - parsh text from pdf
  - embed those texts
  - store them in primary pg db
  - store in vector
