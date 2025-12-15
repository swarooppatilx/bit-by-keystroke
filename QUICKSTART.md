# Bit-by-Keystroke - Quick Start Guide

## Prerequisites

- Node.js 18+
- npm or yarn
- MongoDB (local or Atlas)

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env.local` file in the project root:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
# For local MongoDB
MONGODB_URI=mongodb://localhost:27017/bit-by-keystroke

# For MongoDB Atlas (recommended for production)
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/bit-by-keystroke

JWT_SECRET=your-super-secret-key-here
NODE_ENV=development
```

### 3. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Running the Competitions

### Access Flow

1. **Register/Login**: Navigate to `/register` or `/login`
   - Enter your name, PRN (Registration Number), and password
   - Accounts are unique by PRN

2. **Home Page** (`/`): 
   - View current server time
   - Read the rulebook (non-dismissible on first visit)
   - Start competition when time >= 11:00 AM

3. **Competition** (`/competition`):
   - Rounds execute in sequence: Boot-Up → Code → Error → Memory
   - Each round is 15 minutes
   - Metrics are tracked in real-time

4. **Leaderboard** (`/leaderboard`):
   - Final rankings displayed
   - Scores aggregated from all three scoring rounds

## Key Features to Test

### 1. Authentication
```bash
# Create an account
# Email: PRN (e.g., "CS001")
# Password: Any password (min 6 chars)
```

### 2. Server Time Synchronization
- Server returns current time via `/api/time`
- Client syncs time every 100ms
- Competition only starts after 11:00 AM

### 3. Round Progression
- **Round 0**: Warm-up with no scoring
- **Round 1**: Type code snippets (WPM + Accuracy)
- **Round 2**: Fix buggy code (Accuracy-heavy)
- **Round 3**: Type from memory (Complex scoring)

### 4. Scoring System
- Server-side calculation prevents manipulation
- Automatic submission of scores
- Leaderboard aggregates top performers

## Database Setup

### MongoDB Local

```bash
# Start MongoDB (if installed locally)
mongod --dbpath /path/to/data

# OR use Docker
docker run -d -p 27017:27017 --name mongodb mongo
```

### MongoDB Atlas

1. Create account at [mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)
2. Create a free cluster
3. Get connection string
4. Update `.env.local` with Atlas URI

## Building for Production

```bash
npm run build
npm start
```

## Troubleshooting

### "Cannot find module 'mongoose'"
```bash
npm install mongoose
```

### "MongoDB connection failed"
- Ensure MongoDB is running
- Check `MONGODB_URI` is correct
- Verify firewall/network access

### "Competition won't start"
- Check server time is >= 11:00 AM
- Clear browser cache/cookies
- Check browser console for errors

### "Scores not saving"
- Verify user is authenticated (check auth token in cookies)
- Check MongoDB connection
- Review `/api/competition/submit` logs

## Environment Variables Explained

| Variable | Purpose | Example |
|----------|---------|---------|
| `MONGODB_URI` | Database connection | `mongodb://localhost:27017/...` |
| `JWT_SECRET` | Token signing key | `your-secret-key-here` |
| `NODE_ENV` | Environment | `development` or `production` |

## File Structure Overview

```
app/
├── api/                    # API routes (server logic)
├── login/                  # Login page
├── register/               # Registration page
├── competition/            # Competition rounds
├── leaderboard/            # Final results
└── page.tsx                # Home/countdown page

components/
├── ui/                     # shadcn components
├── *Form.tsx               # Form components
├── *Timer*.tsx             # Timer components
├── *Area.tsx               # Input areas
└── *View*.tsx              # Layout components

models/                    # Mongoose schemas
lib/                       # Utilities (MongoDB, utilities)
```

## API Reference

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Sign in
- `POST /api/auth/logout` - Sign out

### Competition
- `GET /api/time` - Get server time
- `GET /api/competition/assets?type=boot|code|error|memory` - Get round content
- `POST /api/competition/submit` - Submit round score

### Results
- `GET /api/leaderboard` - Get rankings

## Security Notes

⚠️ **For Development Only**: The current setup uses a placeholder JWT secret.

✅ **For Production**:
1. Use strong `JWT_SECRET` (minimum 32 characters)
2. Enable HTTPS only
3. Use MongoDB Atlas with network access controls
4. Set `NODE_ENV=production`
5. Review and harden security headers
6. Implement CSRF protection
7. Add rate limiting to API endpoints

## Performance Tips

- Use Vercel deployment for optimal performance
- MongoDB Atlas with automatic scaling
- Enable HTTP/2 and compression
- Use CDN for static assets
- Implement caching strategies

## Useful Commands

```bash
# Development
npm run dev

# Production build
npm run build
npm start

# Type checking
npm run lint

# Format code
npm run format  # (if configured)
```

## Support & Debugging

Enable debug logging:
```typescript
// In .env.local
DEBUG=bit-by-keystroke:*
```

Check browser console for client-side errors
Check server terminal for API route logs

## Next Steps

- Customize competition assets in `/api/competition/assets`
- Adjust scoring formulas in `/api/competition/submit`
- Add more rounds or modify timing
- Integrate with student information system
- Set up email notifications
- Create analytics dashboard

Happy competing! 🎉
