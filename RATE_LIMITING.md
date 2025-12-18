# Rate Limiting Implementation

## Overview

Implemented comprehensive rate limiting to prevent clients from sending excessive requests to the server.

## Changes Made

### 1. Rate Limiter Utility (`/lib/rateLimit.ts`)

Created a reusable in-memory rate limiter with the following features:

- **Sliding window rate limiting** - Tracks requests per time window
- **Automatic cleanup** - Removes expired entries every 60 seconds
- **Client identification** - Extracts IP from various headers (supports proxies/load balancers)
- **Rate limit headers** - Returns standard headers (X-RateLimit-\*)

### 2. API Endpoint Protection

#### `/api/time` (Server Time Sync)

- **Rate Limit**: 20 requests per 10 seconds per IP
- **Client-side polling**: Reduced from 1s to 2s intervals
- **Impact**: Reduces server load by 50% while maintaining accurate timing
- **Headers**: Returns rate limit status in response headers

#### `/api/competition/submit` (Score Submission)

- **Rate Limit**: 30 submissions per minute per IP
- **Purpose**: Prevents spam submissions and abuse
- **Response**: 429 status with retry information

#### `/api/leaderboard` (Leaderboard Data)

- **Rate Limit**: 30 requests per minute per IP
- **Purpose**: Protects database queries from excessive polling

### 3. Client-Side Improvements

#### Competition Page (`/app/competition/page.tsx`)

- Reduced `/api/time` polling from 1000ms to 2000ms
- Added graceful handling of 429 responses
- Continues functioning even when rate limited

#### ServerTimer Component

- Unchanged - already optimized with 10s re-sync interval
- Display updates locally every 1s using cached offset

## Rate Limit Response Format

When rate limited, endpoints return:

```json
{
	"error": "Too many requests",
	"message": "Rate limit exceeded. Please try again later.",
	"resetTime": 1703001234567
}
```

With headers:

```
X-RateLimit-Limit: 20
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 2024-12-18T12:34:56.789Z
Retry-After: 8
```

## Configuration Summary

| Endpoint                  | Requests | Window | Limit/Second |
| ------------------------- | -------- | ------ | ------------ |
| `/api/time`               | 20       | 10s    | 2.0/s        |
| `/api/competition/submit` | 30       | 60s    | 0.5/s        |
| `/api/leaderboard`        | 30       | 60s    | 0.5/s        |

## Benefits

1. **Server Protection**: Prevents DoS attacks and accidental abuse
2. **Fair Usage**: Ensures all users get equal access to resources
3. **Cost Reduction**: Reduces unnecessary API calls and database queries
4. **Better Performance**: Lower server load improves response times
5. **Graceful Degradation**: Clients handle rate limits without crashing

## Testing

To test rate limiting:

```bash
# Test /api/time rate limit (should fail after 20 requests in 10s)
for i in {1..25}; do curl http://localhost:3000/api/time; done

# Test /api/competition/submit (requires auth token)
for i in {1..35}; do curl -X POST http://localhost:3000/api/competition/submit \
  -H "Cookie: authToken=YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"round":1,"wpm":50,"accuracy":95}'; done
```

## Future Enhancements

Consider implementing:

- **Redis-based rate limiting** for distributed deployments
- **User-based rate limits** (stricter for anonymous, relaxed for authenticated)
- **Per-endpoint configuration** via environment variables
- **Rate limit dashboard** in admin panel
- **IP whitelist** for trusted sources

## Monitoring

Monitor rate limiting effectiveness by tracking:

- Number of 429 responses per endpoint
- Common IPs hitting rate limits
- Client retry patterns
- Server resource usage trends
