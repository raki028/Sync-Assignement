# SYNCUP Realtime Coaching Feed

A small full stack assignment using Node.js, Express, MongoDB, Redis, Socket.IO, Next.js, Axios, and socket.io-client.

## Folder Structure

```text
SYNCUP-Assignment/
  backend/
    package.json
    .env.example
    server.js
    src/
      config/
        db.js
        redis.js
      models/
        Feed.js
      routes/
        feedRoutes.js
  frontend/
    package.json
    .env.local.example
    next.config.js
    lib/
      api.js
      socket.js
    pages/
      _app.js
      admin.js
      index.js
    styles/
      globals.css
```

## Setup

Start MongoDB and Redis locally first.

Backend:

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

Frontend:

```bash
cd frontend
npm install
copy .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000` for the feed and `http://localhost:3000/admin` for adding a feed item.

## Environment Variables

Backend `.env`:

```env
PORT=5000
CLIENT_URL=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/syncup_feed
REDIS_URL=redis://127.0.0.1:6379
FEED_CACHE_SECONDS=60
```

Frontend `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

## API

### GET `/feed`

Returns latest feed items. It reads from Redis first. If the cache is empty, it reads from MongoDB and stores the result in Redis.

### POST `/feed`

Creates a new feed item in MongoDB, deletes the Redis cache key, and emits a Socket.IO event to connected clients.

Example body:

```json
{
  "title": "Focus reminder",
  "coach": "Ravi",
  "message": "Stay calm in the next review and ask one clear follow-up question.",
  "category": "Interview"
}
```

## Why Redis Cache Invalidation Is Needed

`GET /feed` caches the feed list so repeated reads do not hit MongoDB every time. After `POST /feed`, the cached list is old because MongoDB has a new item that Redis does not know about yet. Deleting the cache key after a new feed is saved forces the next `GET /feed` to read fresh data from MongoDB and rebuild the cache.

Socket.IO updates connected browsers instantly, but Redis invalidation is still needed for users who reload, reconnect, or open the app after the socket event already happened.

## Why Socket.IO Is Used

The feed should update without refreshing the page. Socket.IO keeps a realtime connection between the browser and backend, so the backend can push a `feed:created` event as soon as an admin adds a new item. This is better than polling because the frontend does not need to repeatedly call the API just to check if something changed.

Socket.IO also gives useful reconnect behavior for this assignment. When a client reconnects, the frontend fetches the feed again to catch anything missed while offline.

## Common Interview Questions

1. What happens when `GET /feed` is called?
   - The API checks Redis first. If data exists, it returns that. If not, it queries MongoDB, stores the result in Redis with a TTL, and returns it.

2. Why do we delete the Redis key after `POST /feed`?
   - The cached list is stale after a new feed is created. Deleting the key makes the next read rebuild the cache from MongoDB.

3. Why not update Redis manually after `POST /feed`?
   - For this assignment, deleting the key is simpler and safer. It avoids bugs where Redis and MongoDB accidentally get different versions of the list.

4. How does the frontend avoid duplicate socket events?
   - The socket is created once in `lib/socket.js`. The home page removes existing listeners before adding them and also deduplicates feed items by `_id`.

5. What happens if the socket disconnects?
   - Socket.IO tries to reconnect. When it reconnects, the frontend calls `GET /feed` again to catch any feed items missed during the disconnect.

6. Why use MongoDB here?
   - Feed items are simple documents with text fields and timestamps, which fits MongoDB well.

7. What would you improve for production?
   - Add authentication for the admin page, rate limiting, request logging, pagination, stronger validation, and shared Redis pub/sub if the backend runs on multiple instances.
