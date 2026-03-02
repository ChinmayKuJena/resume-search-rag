# API Documentation - Resume RAG App

Complete API reference for the Resume RAG application.

---

## 🔗 Base URL

```
Development: http://localhost:3000
Production: https://your-domain.com
```

---

## 🔐 Authentication

All protected endpoints require a JWT token in the Authorization header:

```http
Authorization: Bearer <your_jwt_token>
```

### Obtaining a Token

Login as admin or user to receive a JWT token:

```http
POST /users/auth/login
POST /admin/auth/login
```

---

## 📍 Endpoints

### 👤 User Authentication

#### Register User

```http
POST /users/register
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

**Response:**

```json
{
  "status": true,
  "message": "User created successfully",
  "data": {
    "user_id": "uuid..."
  }
}
```

---

#### Login User

```http
POST /users/auth/login
Content-Type: application/json

{
  "user_name": "john_doe",
  "pwd": "password123"
}
```

**Response:**

```json
{
  "status": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "user_id": "uuid...",
      "user_name": "john_doe",
      "role_id": 2,
      "contact_info": {...}
    }
  }
}
```

---

#### Update User Profile

```http
PATCH /users/update/:user_id
Authorization: Bearer <user_token>
Content-Type: application/json

{
  "payload": {
    "user_name": "john_doe_updated",
    "pwd": "newpassword",
    "contact_info": {
      "email": "newemail@example.com",
      "mobile": "9876543210"
    }
  }
}
```

**Requirements:**

- User must be updating their own profile
- `user_id` in URL must match token user_id

---

### 👨‍💼 Admin Authentication

#### Login Admin

```http
POST /admin/auth/login
Content-Type: application/json

{
  "user_name": "admin@admin.com",
  "pwd": "123456"
}
```

**Default Admin Credentials:**

- Username: `admin@admin.com`
- Password: `123456`

---

#### Update Any User (Admin Only)

```http
PATCH /admin/update/:user_id
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "payload": {
    "user_name": "updated_username",
    "pwd": "newpassword",
    "role_id": 2,
    "contact_info": {
      "email": "updated@example.com"
    }
  }
}
```

**Requirements:**

- Must have admin role (role_id: 1)

---

### 📄 Resume Management

#### Upload Resume

```http
POST /resumes/upload
Authorization: Bearer <user_token>
Content-Type: multipart/form-data

file: <PDF binary>
```

**Using cURL:**

```bash
curl -X POST http://localhost:3000/resumes/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/resume.pdf"
```

**Response:**

```json
{
  "message": "Resume upload initiated successfully"
}
```

**Process Flow:**

1. Validates user hasn't exceeded resume limit (max 4)
2. Extracts text from PDF
3. Parses resume with AI (GROQ LLM)
4. Stores structured data in PostgreSQL
5. Creates vector embeddings (Google Gemini)
6. Stores vectors in Qdrant for semantic search
7. Processes asynchronously (returns immediately)

**Limits:**

- Max 4 resumes per user
- PDF format only
- File size limit: Configurable (default from Multer)

---

#### Search Resumes

```http
GET /resumes/search?q=<query>&limit=<number>
Authorization: Bearer <token>
```

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `q` | string | Yes | - | Search query |
| `limit` | number | No | 10 | Max results to return |

**Examples:**

```http
# Search for Python developers
GET /resumes/search?q=python developer&limit=10

# Search for React skills
GET /resumes/search?q=react javascript frontend

# Search by experience
GET /resumes/search?q=5 years backend development

# Search by education
GET /resumes/search?q=masters computer science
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
      "matched_text": "Skills include Python, Django, FastAPI, PostgreSQL",
      "metadata": {
        "user_id": "uuid...",
        "user_name": "john_doe",
        "user_contact": {
          "email": "john@example.com",
          "mobile": "1234567890"
        },
        "personal_info": {
          "name": "John Doe",
          "email": "john@example.com",
          "phone": "+1234567890",
          "location": "New York"
        },
        "skills": ["Python", "Django", "FastAPI", "PostgreSQL"],
        "education_info": [...],
        "work_experience_info": [...],
        "status": 1,
        "created_at": "2026-01-26T12:00:00Z",
        "updated_at": "2026-01-26T12:00:00Z"
      }
    }
  ]
}
```

**Access Control:**

- **Users**: Can only search their own resumes
- **Admins**: Can search all resumes in the system

**Search Types:**

- Skills matching
- Experience matching
- Education matching
- Semantic similarity

---

## 🛡️ Roles & Permissions

| Role      | Value | Capabilities                                                                                     |
| --------- | ----- | ------------------------------------------------------------------------------------------------ |
| **ADMIN** | 1     | - Login via `/admin`<br>- Update any user<br>- Search all resumes                                |
| **USER**  | 2     | - Login via `/users`<br>- Upload resumes (max 4)<br>- Search own resumes<br>- Update own profile |

---

## 🚫 Error Responses

### 400 Bad Request

```json
{
  "status": false,
  "message": "Invalid request data",
  "data": null
}
```

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### 403 Forbidden

```json
{
  "status": false,
  "message": "Unauthorized access"
}
```

### 500 Internal Server Error

```json
{
  "status": false,
  "message": "Error in processing request"
}
```

---

## 📊 Response Format

### Success Response

```json
{
  "status": true,
  "message": "Operation successful",
  "data": {
    // Response data
  }
}
```

### Error Response

```json
{
  "status": false,
  "message": "Error description",
  "data": null
}
```

---

## 🔄 Rate Limiting

**Current Status:** Not implemented

**Recommended Production Limits:**

- Authentication: 5 requests per minute
- Resume Upload: 10 per hour per user
- Search: 60 requests per minute

---

## 📝 Request Examples

### Complete Workflow Example

1. **Register a new user**

```bash
curl -X POST http://localhost:3000/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "payload": {
      "user_name": "jane_dev",
      "pwd": "secure123",
      "contact_info": {
        "email": "jane@example.com",
        "mobile": "5551234567"
      }
    }
  }'
```

2. **Login**

```bash
TOKEN=$(curl -X POST http://localhost:3000/users/auth/login \
  -H "Content-Type: application/json" \
  -d '{"user_name":"jane_dev","pwd":"secure123"}' \
  | jq -r '.data.token')
```

3. **Upload Resume**

```bash
curl -X POST http://localhost:3000/resumes/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@resume.pdf"
```

4. **Search**

```bash
curl -X GET "http://localhost:3000/resumes/search?q=software%20engineer" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🧪 Testing with Postman

1. Import the collection from `config/api.http`
2. Set environment variables:
   - `baseUrl`: http://localhost:3000
   - `userToken`: (obtained from login)
   - `adminToken`: (obtained from admin login)
3. Test endpoints in order

---

## 📚 Additional Resources

- [REST Client Extension](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)
- [Testing Guide](SETUP.md#testing-the-apis)
- [Docker Setup](DOCKER.md)

---

**For detailed setup instructions, see [SETUP.md](SETUP.md)**
