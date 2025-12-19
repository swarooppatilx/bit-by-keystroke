# Bit-by-Keystrokes - Typing Competition Platform

A secure, time-synchronized, multi-round typing competition platform built with Next.js 14+, TypeScript, MongoDB (Mongoose), and shadcn/ui.

## Overview

**Bit-by-Keystroke** is a comprehensive typing competition system designed to test students' skills in four distinct rounds:

- **Round 0 (Boot-Up)**: Warm-up round (15 minutes)
- **Round 1 (Code Typing)**: Type code snippets exactly (15 minutes)
- **Round 2 (Error Fixing)**: Correct buggy code (15 minutes)
- **Round 3 (Memory)**: Type words from memory (15 minutes)

## Technology Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **UI**: shadcn/ui (Dark Mode)
- **Styling**: Tailwind CSS 4
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT-based sessions
- **Hashing**: bcryptjs

## Project Structure

```
bit-by-keystroke/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── register/route.ts
│   │   │   └── logout/route.ts
│   │   ├── time/route.ts
│   │   ├── competition/
│   │   │   ├── assets/route.ts
│   │   │   └── submit/route.ts
│   │   └── leaderboard/route.ts
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── competition/page.tsx
│   ├── leaderboard/page.tsx
│   ├── page.tsx (home)
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── textarea.tsx
│   │   ├── dialog.tsx
│   │   ├── progress.tsx
│   │   ├── badge.tsx
│   │   ├── table.tsx
│   │   ├── label.tsx
│   │   └── typography.tsx
│   ├── LoginForm.tsx
│   ├── RegisterForm.tsx
│   ├── ServerTimer.tsx
│   ├── LiveMetricHUD.tsx
│   ├── RoundTimer.tsx
│   ├── SplitView.tsx
│   └── TypingArea.tsx
├── lib/
│   ├── mongoose.ts (DB connection)
│   └── utils.ts (cn utility)
├── models/
│   ├── User.ts
│   └── Score.ts
└── package.json
```

## Installation & Setup

### 1. Clone and Install Dependencies

```bash
cd bit-by-keystroke
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file at the project root:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your configuration:

```env
# MongoDB Connection String
MONGODB_URI=mongodb://username:password@localhost:27017/bit-by-keystroke

# JWT Secret (use a strong, random string in production)
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Node Environment
NODE_ENV=development
```

### 3. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Key Features

### 1. Authentication System
- User registration with email (PRN) and password
- Password hashing with bcryptjs
- JWT-based session management
- Secure httpOnly cookies

### 2. Server-Synchronized Timing
- `/api/time` endpoint returns server time
- Client-side synchronization prevents cheating
- All timing logic is server-side validated

### 3. Multi-Round Competition
- **Boot-Up (R0)**: Practice round, no scoring
- **Code Typing (R1)**: WPM + Accuracy weighted scoring
- **Error Fixing (R2)**: Accuracy-heavy scoring
- **Memory (R3)**: Complex scoring based on recall, accuracy, and speed

### 4. Real-Time Metrics
- Words Per Minute (WPM) calculation
- Accuracy percentage tracking
- Live countdown timer with progress bar

### 5. Secure Submission
- Server-side score calculation prevents manipulation
- Automatic score persistence to MongoDB
- Compound indexing for user + round uniqueness

### 6. Dynamic Leaderboard
- MongoDB aggregation pipeline for ranking
- Real-time results display
- User identification with medal rankings

## Database Models

### User Model
```typescript
{
  name: String,
  prn: String (unique),
  password: String (hashed),
  timestamps: true
}
```

### Score Model
```typescript
{
  user: ObjectId (ref: User),
  round: Number (0-3),
  wpm: Number,
  accuracy: Number (0-100),
  timeTaken: Number (ms),
  finalScore: Number,
  timestamps: true
}
```

## API Routes

### Authentication
- `POST /api/auth/login` - Login with PRN and password
- `POST /api/auth/register` - Register new account
- `POST /api/auth/logout` - Clear authentication

### Competition
- `GET /api/time` - Get server-synchronized time
- `GET /api/competition/assets?type={boot|code|error|memory}` - Fetch round content
- `POST /api/competition/submit` - Submit round scores

### Results
- `GET /api/leaderboard` - Fetch ranked leaderboard

## Scoring System

### Round 0 (Boot-Up)
- No score recorded
- Metrics displayed for reference only

### Round 1 (Code Typing)
```
baseScore = (WPM * 10 + Accuracy * 5) / 2
timeMultiplier = 1 + (timeRemaining / duration) * 0.3
finalScore = baseScore * timeMultiplier
```

### Round 2 (Error Fixing)
```
baseScore = Accuracy * 8 + WPM * 2
timeMultiplier = 1 + (timeRemaining / duration) * 0.1
finalScore = baseScore * timeMultiplier
```

### Round 3 (Memory)
```
baseScore = WPM * 15 + Accuracy * 5
timeMultiplier = 1 + (timeRemaining / duration) * 0.3
finalScore = baseScore * timeMultiplier
```

### Final Leaderboard Score
```
totalScore = Round1_Score + Round2_Score + Round3_Score
```

## Component Usage

### ServerTimer
```tsx
import { ServerTimer } from "@/components/ServerTimer";

<ServerTimer onTimeUpdate={(serverTime) => {
  // Handle time update
}} />
```

### LiveMetricHUD
```tsx
import { LiveMetricHUD } from "@/components/LiveMetricHUD";

<LiveMetricHUD 
  wpm={120}
  accuracy={95}
  timeRemaining="14:30"
/>
```

### RoundTimer
```tsx
import { RoundTimer } from "@/components/RoundTimer";

<RoundTimer 
  durationMs={900000}
  onTimeUpdate={(remaining) => {}}
  onComplete={() => {}}
/>
```

### SplitView
```tsx
import { SplitView } from "@/components/SplitView";

<SplitView 
  left={<LeftContent />}
  right={<RightContent />}
/>
```

### TypingArea
```tsx
import { TypingArea } from "@/components/TypingArea";

<TypingArea 
  value={typedText}
  onChange={(text) => setTypedText(text)}
/>
```

## Security Considerations

1. **Timing Synchronization**: All critical timing is handled server-side to prevent client manipulation
2. **Password Hashing**: Bcryptjs with salt rounds for secure password storage
3. **JWT Validation**: All protected routes verify token validity
4. **Data Isolation**: Scores are tied to authenticated user IDs
5. **Input Validation**: All API endpoints validate required fields
6. **HttpOnly Cookies**: JWT tokens stored in secure httpOnly cookies

## Development Tips

### Enable Copy-Paste Prevention (Optional)
Add to TypingArea component:
```tsx
onPaste={(e) => e.preventDefault()}
onCopy={(e) => e.preventDefault()}
```

### Customize Scoring
Edit `/app/api/competition/submit/route.ts` - `calculateScore()` function

### Add More Assets
Edit `/app/api/competition/assets/route.ts` - ASSETS object

### Theme Customization
All colors use Tailwind CSS class names based on shadcn defaults. Modify component files in `/components/ui/`

## Building for Production

```bash
npm run build
npm start
```

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Connect repository to Vercel
3. Set environment variables in Vercel dashboard
4. Auto-deploy on push

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Troubleshooting

### MongoDB Connection Error
- Verify `MONGODB_URI` in `.env.local`
- Ensure MongoDB is running
- Check network/firewall settings

### JWT Token Issues
- Verify `JWT_SECRET` is set
- Clear browser cookies and try logging in again
- Check token expiration (12 hours)

### Competition Won't Start
- Verify server time is >= 11:00 AM
- Check browser console for errors
- Ensure user is authenticated

## Future Enhancements

- [ ] Email notifications for results
- [ ] Detailed analytics dashboard
- [ ] Export results as PDF
- [ ] Multi-language support
- [ ] Custom competition templates
- [ ] Practice mode with historical data
- [ ] Video/screenshot verification
- [ ] Real-time spectator mode

## License

MIT

## Support

For issues, questions, or feature requests, please open an issue or contact the development team.

---

**Bit-by-Keystroke** - Where Speed Meets Accuracy.

# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
