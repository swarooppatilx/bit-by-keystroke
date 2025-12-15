# Testing & Deployment Guide

## Local Testing

### Prerequisites
- Node.js 18+ installed
- MongoDB running locally or Atlas account

### Step 1: Environment Setup

```bash
# Create .env.local from template
cp .env.local.example .env.local

# For local MongoDB
# MONGODB_URI=mongodb://localhost:27017/bit-by-keystroke

# For MongoDB Atlas
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/bit-by-keystroke
```

### Step 2: Start Development Server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Step 3: Test Registration & Login

```
Registration:
- Name: John Doe
- PRN: CS001
- Password: Test@123
- Confirm: Test@123

Login:
- PRN: CS001
- Password: Test@123
```

### Step 4: Test Competition Flow

1. **Home Page**
   - [ ] Verify server time is displayed
   - [ ] Rulebook dialog appears on first load
   - [ ] Can view/hide rulebook
   - [ ] "Start Competition" button disabled until 11:00 AM

2. **Time Simulation** (Optional)
   Edit `/app/api/time/route.ts` to return 11:00 AM:
   ```typescript
   const hour = 11; // Force 11 AM for testing
   ```

3. **Competition**
   - [ ] Proceed through all 4 rounds
   - [ ] Metrics update in real-time
   - [ ] Timer counts down
   - [ ] Can type in each round

4. **Leaderboard**
   - [ ] Final scores displayed
   - [ ] User ranked correctly
   - [ ] Can view rankings

5. **Logout & Session**
   - [ ] Logout clears session
   - [ ] Redirects to login
   - [ ] Cannot access protected routes without login

## Unit Testing (Optional)

### Test Score Calculation

```typescript
// app/api/competition/__tests__/scoring.test.ts
import { calculateScore } from "../submit/route";

test("Round 1 scoring", () => {
  const score = calculateScore(1, 120, 95, 30000, 900000);
  expect(score).toBeGreaterThan(0);
});
```

### Test Authentication

```typescript
// app/api/auth/__tests__/auth.test.ts
test("Password hashing", async () => {
  const password = "TestPass123";
  // Test bcryptjs integration
});
```

## Production Deployment

### Option 1: Vercel (Recommended)

```bash
# 1. Push to GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/bit-by-keystroke.git
git push -u origin main

# 2. Connect to Vercel
# - Go to vercel.com
# - Import GitHub repository
# - Add environment variables:
#   - MONGODB_URI
#   - JWT_SECRET
# - Deploy

# 3. Set production MongoDB (Atlas recommended)
# Update MONGODB_URI to use Atlas connection string
```

### Option 2: Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t bit-by-keystroke .
docker run -p 3000:3000 \
  -e MONGODB_URI=mongodb://... \
  -e JWT_SECRET=your-secret \
  bit-by-keystroke
```

### Option 3: Traditional VPS/Server

```bash
# 1. SSH into server
ssh user@your-server.com

# 2. Clone repository
git clone https://github.com/yourusername/bit-by-keystroke.git
cd bit-by-keystroke

# 3. Install dependencies
npm install

# 4. Build
npm run build

# 5. Start with PM2
npm install -g pm2
pm2 start "npm start" --name "bit-by-keystroke"
pm2 save
pm2 startup

# 6. Setup reverse proxy (Nginx)
# Create /etc/nginx/sites-available/bit-by-keystroke
```

**Nginx Configuration Example:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Performance Optimization

### 1. Enable Compression
```typescript
// next.config.ts
module.exports = {
  compress: true,
};
```

### 2. Database Optimization
```javascript
// Add indexes in MongoDB
db.users.createIndex({ prn: 1 }, { unique: true })
db.scores.createIndex({ user: 1, round: 1 }, { unique: true })
db.scores.createIndex({ createdAt: 1 })
```

### 3. Caching Strategy
```typescript
// API routes with cache headers
response.headers.set('Cache-Control', 'public, max-age=300');
```

### 4. Image Optimization
- Use WebP format
- Implement responsive images
- Use next/image component

## Security Checklist (Production)

- [ ] Change `JWT_SECRET` to strong random string (32+ chars)
- [ ] Enable HTTPS only
- [ ] Set secure cookies (Secure, HttpOnly, SameSite)
- [ ] Implement rate limiting on auth endpoints
- [ ] Add CORS restrictions
- [ ] Enable MongoDB IP whitelist (Atlas)
- [ ] Use environment variables for all secrets
- [ ] Implement request validation
- [ ] Add security headers (HSTS, X-Frame-Options, etc.)
- [ ] Enable audit logging
- [ ] Regular security updates

## Monitoring & Logging

### Application Monitoring
```typescript
// Add logging to API routes
console.log(`[${new Date().toISOString()}] POST /api/auth/login`, {
  prn,
  success: !!user,
});
```

### Error Tracking (Optional: Sentry)
```bash
npm install @sentry/nextjs
```

```typescript
// sentry.client.config.ts
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

### Database Monitoring
- MongoDB Atlas: Built-in monitoring
- Custom metrics: Query performance, connection pool

## Scaling Considerations

### Horizontal Scaling
- Stateless API design ✅
- Session storage in MongoDB ✅
- Database connection pooling
- Load balancer (Nginx, HAProxy)

### Vertical Scaling
- Upgrade server resources
- Optimize database queries
- Implement caching layer (Redis)

### Database Optimization
```javascript
// Create compound indexes for performance
db.scores.createIndex({ user: 1, round: 1 })
db.users.createIndex({ prn: 1 })

// Monitor slow queries
db.setProfilingLevel(1, { slowms: 100 })
```

## Backup & Recovery

### MongoDB Backup
```bash
# Atlas: Automatic daily backups
# Self-hosted: Use mongodump
mongodump --uri "mongodb://localhost:27017/bit-by-keystroke" \
  --out /backups/

# Restore
mongorestore /backups/
```

### Application Backup
```bash
# Regular Git commits
git commit -am "Production backup"
git push

# Environment files (secure backup)
# Keep .env.local in secure location, not in git
```

## Troubleshooting Deployment

### Connection Issues
```bash
# Test MongoDB connection
mongo "mongodb://connection-string"

# Check DNS
nslookup yourdomain.com

# Check firewall
telnet mongodb-host 27017
```

### Performance Issues
```bash
# Check server resources
top
df -h
netstat -tulpn

# Check application logs
pm2 logs bit-by-keystroke

# Monitor MongoDB
db.currentOp()
```

### Build Failures
```bash
# Clear cache and rebuild
rm -rf .next
npm run build

# Check Node version
node --version

# Update dependencies
npm update
```

## Testing in Production

### Smoke Tests
```bash
# Test key endpoints
curl https://yourdomain.com/api/time
curl -X POST https://yourdomain.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"prn":"test","password":"test"}'
```

### Load Testing (K6)
```javascript
import http from 'k6/http';
import { check } from 'k6';

export let options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  let res = http.get('https://yourdomain.com/api/time');
  check(res, {
    'status is 200': (r) => r.status === 200,
  });
}
```

## Version Control Best Practices

```bash
# Branch strategy
main        # Production
├─ staging  # Pre-production
└─ develop  # Development

# Commit message format
[FEATURE] Add memory round timing
[BUGFIX] Fix score calculation
[CHORE] Update dependencies
[DOCS] Update README

# Release process
1. Create release branch from main
2. Version bump (semantic versioning)
3. Update CHANGELOG
4. Merge to main with tag
5. Deploy to production
```

## Documentation for Admins

Create `/docs/ADMIN.md` with:
- User management
- Competition configuration
- Score adjustment procedures
- Backup/restore procedures
- Troubleshooting guide

## Maintenance Schedule

| Task | Frequency | Owner |
|------|-----------|-------|
| Security updates | Weekly | DevOps |
| Database backups | Daily | Automated |
| Performance review | Monthly | Admin |
| Feature releases | As needed | Development |
| Certificate renewal | Yearly | DevOps |

---

**Ready for Production!** 🚀

Follow these guidelines for a secure, scalable, and maintainable deployment.
