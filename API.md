# API Documentation

## Base URL
- **Development**: `http://localhost:3000`
- **Production**: `https://yourdomain.com`

## Authentication

All protected endpoints require a valid JWT token in the `authToken` cookie.

### Login
**Endpoint**: `POST /api/auth/login`

**Request Body**:
```json
{
  "prn": "CS001",
  "password": "testpass123"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "prn": "CS001"
  }
}
```

**Error Response** (401):
```json
{
  "error": "Invalid credentials"
}
```

**Error Response** (400):
```json
{
  "error": "PRN and password are required"
}
```

**Cookie Set**:
```
Set-Cookie: authToken=eyJhbGc...; HttpOnly; Secure; SameSite=Lax; Max-Age=43200
```

---

### Register
**Endpoint**: `POST /api/auth/register`

**Request Body**:
```json
{
  "name": "Jane Smith",
  "prn": "CS002",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123"
}
```

**Success Response** (201):
```json
{
  "success": true,
  "user": {
    "id": "507f1f77bcf86cd799439012",
    "name": "Jane Smith",
    "prn": "CS002"
  }
}
```

**Error Response** (400 - Password mismatch):
```json
{
  "error": "Passwords do not match"
}
```

**Error Response** (400 - Password too short):
```json
{
  "error": "Password must be at least 6 characters"
}
```

**Error Response** (409 - PRN exists):
```json
{
  "error": "PRN already registered"
}
```

---

### Logout
**Endpoint**: `POST /api/auth/logout`

**Authentication**: Required

**Response** (200):
```json
{
  "success": true
}
```

**Cookie Cleared**:
```
Set-Cookie: authToken=; HttpOnly; Secure; SameSite=Lax; Max-Age=0
```

---

## Competition Management

### Server Time
**Endpoint**: `GET /api/time`

**Authentication**: Not required

**Response** (200):
```json
{
  "timestamp": "2024-01-15T14:30:45.123Z",
  "unix": 1705330245123,
  "competitionStartTime": 1705348800000
}
```

**Usage**:
```javascript
const res = await fetch('/api/time');
const data = await res.json();
const serverTime = new Date(data.unix);
const competitionStartTime = new Date(data.competitionStartTime);
```

---

### Get Assets
**Endpoint**: `GET /api/competition/assets?type={type}`

**Authentication**: Not required

**Query Parameters**:
| Parameter | Values | Required | Description |
|-----------|--------|----------|-------------|
| type | `boot`, `code`, `error`, `memory` | Yes | Asset type to fetch |

**Response - Code/Error** (200):
```json
{
  "type": "code",
  "asset": "function fibonacci(n) {\n  if (n <= 1) return n;\n  return fibonacci(n - 1) + fibonacci(n - 2);\n}"
}
```

**Response - Memory** (200):
```json
{
  "type": "memory",
  "asset": [
    "JavaScript",
    "TypeScript",
    "MongoDB",
    "Express",
    "Next.js",
    "React",
    "Tailwind",
    "Keyboard"
  ]
}
```

**Error Response** (400):
```json
{
  "error": "Invalid asset type"
}
```

---

### Submit Score
**Endpoint**: `POST /api/competition/submit`

**Authentication**: Required

**Request Body**:
```json
{
  "round": 1,
  "wpm": 125.5,
  "accuracy": 96.8,
  "timeTaken": 45000,
  "roundDuration": 900000
}
```

**Request Body Explanation**:
| Field | Type | Description |
|-------|------|-------------|
| round | Number | 0-3 (Round number) |
| wpm | Number | Words per minute achieved |
| accuracy | Number | Accuracy percentage (0-100) |
| timeTaken | Number | Time taken in milliseconds |
| roundDuration | Number | Total round duration in milliseconds |

**Success Response** (201):
```json
{
  "success": true,
  "score": 1250
}
```

**Response Explanation**:
- `score`: Final calculated score for the round

**Scoring Formula**:

**Round 0** (Boot-Up):
```
finalScore = 0 (No scoring)
```

**Round 1** (Code Typing):
```
baseScore = (WPM * 10 + Accuracy * 5) / 2
timeRemaining = roundDuration - timeTaken
timeMultiplier = 1 + (timeRemaining / roundDuration) * 0.3
finalScore = round(baseScore * timeMultiplier)
```

**Round 2** (Error Fixing):
```
baseScore = Accuracy * 8 + WPM * 2
timeMultiplier = 1 + (timeRemaining / roundDuration) * 0.1
finalScore = round(baseScore * timeMultiplier)
```

**Round 3** (Memory):
```
baseScore = WPM * 15 + Accuracy * 5
timeMultiplier = 1 + (timeRemaining / roundDuration) * 0.3
finalScore = round(baseScore * timeMultiplier)
```

**Error Response** (401):
```json
{
  "error": "Unauthorized"
}
```

**Error Response** (400):
```json
{
  "error": "Missing required fields"
}
```

---

## Results

### Get Leaderboard
**Endpoint**: `GET /api/leaderboard`

**Authentication**: Not required

**Query Parameters**: None

**Response** (200):
```json
{
  "leaderboard": [
    {
      "userId": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "prn": "CS001",
      "totalScore": 3850
    },
    {
      "userId": "507f1f77bcf86cd799439012",
      "name": "Jane Smith",
      "prn": "CS002",
      "totalScore": 3620
    },
    {
      "userId": "507f1f77bcf86cd799439013",
      "name": "Bob Wilson",
      "prn": "CS003",
      "totalScore": 3400
    }
  ]
}
```

**Leaderboard Features**:
- Sorted by `totalScore` (descending)
- Limited to top 100 entries
- Aggregates scores from rounds 1, 2, and 3
- Round 0 (Boot-Up) not included in final score
- Joined with user data for display

**Error Response** (500):
```json
{
  "error": "Internal server error"
}
```

---

## Data Models & Schemas

### User Document
```typescript
interface IUser {
  _id: ObjectId;
  name: string;
  prn: string; // Unique identifier
  password: string; // bcryptjs hashed
  createdAt: Date;
  updatedAt: Date;
}
```

### Score Document
```typescript
interface IScore {
  _id: ObjectId;
  user: ObjectId; // Reference to User._id
  round: 0 | 1 | 2 | 3;
  wpm: number;
  accuracy: number; // 0-100
  timeTaken: number; // milliseconds
  finalScore: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### Indexes
```javascript
// Users
db.users.createIndex({ prn: 1 }, { unique: true })

// Scores
db.scores.createIndex({ user: 1, round: 1 }, { unique: true })
db.scores.createIndex({ createdAt: 1 })
```

---

## Error Handling

### Standard Error Response Format
```json
{
  "error": "Error message describing the issue"
}
```

### HTTP Status Codes
| Code | Meaning | Examples |
|------|---------|----------|
| 200 | Success | GET requests, successful updates |
| 201 | Created | New user/score created |
| 400 | Bad Request | Invalid parameters, missing fields |
| 401 | Unauthorized | Missing/invalid token |
| 409 | Conflict | Duplicate PRN, duplicate user+round |
| 500 | Server Error | Database connection failure |

---

## Authentication & Cookies

### JWT Token Structure
```
Header: {
  "alg": "HS256",
  "typ": "JWT"
}

Payload: {
  "userId": "507f1f77bcf86cd799439011",
  "prn": "CS001",
  "iat": 1705330245,
  "exp": 1705373445
}

Signature: HMACSHA256(header + payload, SECRET)
```

### Cookie Details
```
Name: authToken
Value: JWT token
Expires: 12 hours from login
HttpOnly: true (not accessible via JavaScript)
Secure: true (HTTPS only in production)
SameSite: Lax
Path: /
Domain: yourdomain.com
```

---

## Rate Limiting (Recommended)

Implement rate limiting for production:

| Endpoint | Limit | Window |
|----------|-------|--------|
| /api/auth/login | 5 | 15 minutes |
| /api/auth/register | 3 | 1 hour |
| /api/competition/submit | 20 | 1 hour |
| /api/leaderboard | 100 | 1 minute |

---

## CORS & Security Headers

### Recommended Headers
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

---

## Example Usage (JavaScript/TypeScript)

### Register & Login Flow
```typescript
// Register
const registerRes = await fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'John Doe',
    prn: 'CS001',
    password: 'SecurePass123',
    confirmPassword: 'SecurePass123'
  })
});

const registerData = await registerRes.json();
// User is now authenticated (token in httpOnly cookie)

// Get server time
const timeRes = await fetch('/api/time');
const timeData = await timeRes.json();
console.log('Server time:', new Date(timeData.unix));

// Get competition assets
const assetRes = await fetch('/api/competition/assets?type=code');
const assetData = await assetRes.json();
console.log('Code to type:', assetData.asset);

// Submit score
const submitRes = await fetch('/api/competition/submit', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    round: 1,
    wpm: 125.5,
    accuracy: 96.8,
    timeTaken: 45000,
    roundDuration: 900000
  })
});

const submitData = await submitRes.json();
console.log('Final score:', submitData.score);

// Get leaderboard
const leaderboardRes = await fetch('/api/leaderboard');
const leaderboardData = await leaderboardRes.json();
console.log('Top scores:', leaderboardData.leaderboard);
```

---

## Webhook Integration (Future)

Consider adding webhooks for:
- Score submitted
- User registered
- Competition completed
- Leaderboard updated

---

**Last Updated**: December 2024
**API Version**: 1.0
**Status**: Stable ✅
