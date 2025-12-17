# Competition Synchronization System

## Overview

The competition is now fully synchronized with the server timer. All users will see the same round at the same time, with synchronized countdowns. The competition enforces start and end times, preventing play outside the configured time window.

## Key Changes

### 1. Enhanced `/api/time` Endpoint

**File**: `app/api/time/route.ts`

The endpoint now returns comprehensive competition timing information:

- `unix`: Current server timestamp
- `competitionStartTime`: When the competition begins
- `competitionEndTime`: When the competition ends
- `competitionActive`: Whether the competition is currently running
- `beforeStart`: Whether we're before the start time
- `afterEnd`: Whether the competition has ended
- `currentRound`: Which round should be active (0-3)
- `timeRemainingInRound`: Exact milliseconds remaining in current round
- `totalRounds`: Total number of rounds
- `message`: Status message

The server calculates which round should be active based on:

1. Current time vs competition start/end times
2. Accumulated duration of all previous rounds
3. Duration of each round from the configuration

### 2. Synchronized Round Timer

**File**: `components/RoundTimer.tsx`

Changes:

- Now accepts `serverTimeRemaining` prop for server-synchronized time
- Updates local countdown every 100ms but syncs with server time on updates
- Prevents multiple completion callbacks with `hasCompletedRef`
- Progress bar accurately reflects server time

### 3. Competition Page Synchronization

**File**: `app/competition/page.tsx`

Major updates:

- **Server Time Polling**: Fetches `/api/time` every second to stay synchronized
- **Automatic Round Switching**: When server indicates a new round, the page automatically switches
- **Competition State Guards**:
  - Shows "Competition Not Started" screen before start time
  - Shows "Competition Ended" screen after end time
  - Prevents typing when competition is not active
- **Server-Driven Timer**: Passes `serverTimeRemaining` to `RoundTimer` component

### 4. Typing Component Safeguards

**File**: `components/MonkeytypeTyping.tsx`

- Added `disabled` prop to prevent typing when competition is inactive
- Disables textarea and prevents input handling when disabled
- No auto-focus when disabled

## How Synchronization Works

### Round Calculation

```
elapsed = currentTime - competitionStartTime
accumulatedTime = 0

for each round:
    if elapsed < accumulatedTime + roundDuration:
        currentRound = this round
        timeRemaining = (accumulatedTime + roundDuration) - elapsed
        break
    accumulatedTime += roundDuration
```

### Client Synchronization Flow

1. Client polls `/api/time` every 1 second
2. Server calculates current round and exact time remaining
3. Client receives:
   - Current round number
   - Exact milliseconds remaining
   - Competition active status
4. Client updates:
   - Switches to server's current round if different
   - Updates timer with server time remaining
   - Shows/hides content based on competition status
5. Timer counts down locally but syncs with server every second

### Competition State Management

- **Before Start**: Show waiting screen, disable typing
- **During Competition**: Show active round, enable typing, sync timer
- **After End**: Show completion screen, disable typing, redirect to leaderboard

## Benefits

1. **Perfect Synchronization**: All users see the same round at the same time
2. **Server Authority**: Server is the single source of truth for timing
3. **Resilient to Client Issues**:
   - Page refresh doesn't affect timing
   - Tab switching doesn't desync timer
   - Network delays are corrected on next sync
4. **Fair Competition**: No one can play before/after the event
5. **Automatic Transitions**: Rounds switch automatically when time expires

## Configuration

The competition timing is controlled by the GameConfig model:

- `competitionStartTime`: Unix timestamp for start
- `competitionEndTime`: Unix timestamp for end
- `roundConfigs[].durationMs`: Duration of each round in milliseconds

Default: 11:00 AM start, 4 hours duration, 15 minutes per round

## Testing Considerations

To test the synchronization:

1. Set competition start time to a few minutes in the future
2. Open multiple browser windows/tabs
3. Wait for start time
4. Verify all clients show the same round simultaneously
5. Verify timer counts down at the same rate across all clients
6. Verify automatic round transitions happen at the same time
7. Test before/after competition state guards
