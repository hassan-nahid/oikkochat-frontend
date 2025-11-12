# Online Status System - Testing & Debugging Guide

## 🔧 What Was Fixed

### Backend (Already Working ✅)
The backend socket logic in `backend/src/app/socket/socket.ts` already handles:
- ✅ Sets `isOnline: true` when user connects
- ✅ Sets `isOnline: false` when user disconnects
- ✅ Updates `lastSeen` timestamp on disconnect
- ✅ Notifies friends when user comes online/offline
- ✅ Sends initial online friends list on connection
- ✅ Populates friends, pendingRequests, sentRequests in `/user/me`

### Frontend (Fixed 🔧)

#### 1. **App.tsx** - Global Online Status Listeners
Added global socket event listeners that work across the entire app:
```typescript
- 'online-friends-list' → Update initial online users
- 'user-online' → Friend comes online
- 'user-offline' → Friend goes offline
```

These listeners update BOTH:
- Chat slice (`setOnlineUsers`, `addOnlineUser`, `removeOnlineUser`)
- Friends slice (`updateFriendOnlineStatus`)

#### 2. **useSocket.ts** - Proper Socket Connection
Fixed socket connection flow:
- ✅ Actually calls `socket.connect()` (was missing!)
- ✅ Checks if socket is already connected before connecting
- ✅ Disconnects when user logs out
- ✅ Logs connection status for debugging
- ✅ Handles connection errors

#### 3. **user.services.ts** - Populate Friends Data
Updated `getMe()` to populate friends with online status:
```typescript
.populate({
    path: 'friends',
    select: 'name username email picture isOnline lastSeen'
})
.populate({
    path: 'pendingRequests',
    select: 'name username email picture isOnline lastSeen'
})
.populate({
    path: 'sentRequests',
    select: 'name username email picture isOnline lastSeen'
})
```

## 🧪 Testing Instructions

### Test 1: Login and Online Status
1. **Open Browser 1** (e.g., Chrome)
   - Login as User A
   - Open DevTools Console
   - Look for: `✅ Socket connected successfully!`
   - Look for: `📡 Online friends list received: [...]`

2. **Open Browser 2** (e.g., Firefox/Incognito)
   - Login as User B (friend of User A)
   - Open DevTools Console
   - Look for: `✅ Socket connected successfully!`

3. **Check Browser 1**
   - You should see: `✅ Friend came online: <User B's ID>`
   - Friends list should show User B with green dot (●)
   - User B should show "● Online" text

### Test 2: Offline Status
1. **In Browser 2** (User B)
   - Click logout OR close the tab
   
2. **Check Browser 1** (User A)
   - Console should show: `❌ Friend went offline: <User B's ID>`
   - User B should lose the green dot
   - User B should show "@username" instead of "● Online"

### Test 3: Database Status Check
Open your MongoDB database and check the `users` collection:

**When User is Online:**
```json
{
  "_id": "...",
  "name": "User A",
  "isOnline": true,
  "lastSeen": "2025-11-12T10:30:45.123Z"
}
```

**When User is Offline:**
```json
{
  "_id": "...",
  "name": "User A",
  "isOnline": false,
  "lastSeen": "2025-11-12T10:35:12.456Z"  // Time when they logged out
}
```

### Test 4: Multiple Friends Online
1. Login 3+ users who are friends with each other
2. Each user should see all friends' online status
3. When one logs out, all others should see the update

## 🐛 Debugging Checklist

### If Online Status Not Showing:

#### Frontend Checks
- [ ] Open browser DevTools → Console
- [ ] Look for `🔌 Initializing socket connection...`
- [ ] Look for `✅ Socket connected successfully!`
- [ ] Look for `📡 Online friends list received: [...]`
- [ ] Check if `accessToken` exists in localStorage
- [ ] Check if user is authenticated: `isAuthenticated: true`

#### Backend Checks
- [ ] Backend server is running
- [ ] Check backend console for: `✅ User connected: <userId>`
- [ ] Check backend console for: `❌ User disconnected: <userId>`
- [ ] Verify MongoDB connection is active
- [ ] Check if users are friends in database

#### Network Checks
- [ ] Open DevTools → Network → WS (WebSocket)
- [ ] Look for socket.io connection (should show "101 Switching Protocols")
- [ ] Check if messages are being sent/received
- [ ] Verify CORS settings allow frontend URL

### Common Issues & Solutions

#### Issue 1: "Socket connected" but no online status
**Problem:** Socket connects but doesn't receive online friends list

**Solution:**
```javascript
// Check in browser console:
const socket = window.socketInstance; // If exposed
console.log('Socket connected:', socket.connected);
console.log('Socket id:', socket.id);

// Check if user has friends:
// Go to Redux DevTools → State → auth.user.friends
// Should see array of friend objects
```

#### Issue 2: Online status shows initially but doesn't update
**Problem:** Initial status loads but real-time updates don't work

**Solution:**
- Check if socket listeners are attached (see App.tsx)
- Verify socket events are being emitted from backend
- Check browser console for socket disconnect messages

#### Issue 3: Friends array is empty
**Problem:** User has friends in database but frontend shows empty array

**Solution:**
```javascript
// Check API response:
// DevTools → Network → XHR → /user/me
// Response should have populated friends array with isOnline field
```

#### Issue 4: Socket connects then immediately disconnects
**Problem:** Socket authentication fails

**Solution:**
- Check if `accessToken` in localStorage is valid
- Verify token is being sent in socket handshake
- Check backend JWT_ACCESS_SECRET matches
- Token might be expired → Try logout and login again

## 📊 Console Output Reference

### Successful Connection (Frontend)
```
🔌 Initializing socket connection...
✅ Socket connected successfully!
📡 Online friends list received: ['user123', 'user456']
✅ Friend came online: user789
```

### Successful Connection (Backend)
```
✅ User connected: user123
```

### Disconnect (Frontend)
```
🔌 Socket disconnected: transport close
🔌 Cleaning up socket connection...
```

### Disconnect (Backend)
```
❌ User disconnected: user123
```

### Friend Events (Frontend)
```
✅ Friend came online: user456
❌ Friend went offline: user456
```

## 🔍 Advanced Debugging

### Enable Detailed Socket Logs

**Frontend** (`src/config/socket.ts`):
```typescript
const socket = io(SOCKET_URL, {
  auth: { token },
  autoConnect: false,
  transports: ['websocket', 'polling'], // Try both
});

// Add debug logs
socket.onAny((eventName, ...args) => {
  console.log(`📨 Socket event: ${eventName}`, args);
});
```

**Backend** (`src/app/socket/socket.ts`):
```typescript
io.on("connection", async (socket: Socket) => {
  console.log('Socket handshake:', socket.handshake);
  console.log('Socket auth:', socket.handshake.auth);
  
  // ... rest of code
});
```

### Check Socket Rooms
Backend console:
```typescript
io.on("connection", async (socket: Socket) => {
  console.log('Socket rooms:', socket.rooms); // Should include userId
});
```

### Monitor Online Users Map
Backend console (add to socket.ts):
```typescript
setInterval(() => {
  console.log('Currently online users:', Array.from(onlineUsers.keys()));
}, 10000); // Every 10 seconds
```

## ✅ Success Criteria

Your online status system is working correctly when:

1. ✅ Login shows friend's online status immediately
2. ✅ Green dot (●) appears next to online friends
3. ✅ "● Online" text shows for online friends
4. ✅ When friend logs in, you see them come online in real-time
5. ✅ When friend logs out, you see them go offline in real-time
6. ✅ Database `isOnline` field updates correctly
7. ✅ Database `lastSeen` shows last disconnect time
8. ✅ Console logs show all socket events
9. ✅ No socket errors in console
10. ✅ WebSocket connection stays active (check Network tab)

## 🚀 Next Steps

After verifying online status works:

1. **Add Typing Indicators** - Already implemented in socket
2. **Add "Last Seen" Display** - Show "Last seen 5 mins ago"
3. **Add Status Messages** - "Available", "Busy", "Away"
4. **Add Desktop Notifications** - When friend comes online
5. **Add Sound Effects** - Subtle sound when friend logs in
6. **Optimize Performance** - Throttle status updates

## 🆘 Still Not Working?

If you've tried everything above and it's still not working:

1. **Clear everything and restart:**
   ```bash
   # Frontend
   localStorage.clear()
   # Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
   
   # Backend
   # Restart the server
   # Check MongoDB is running
   ```

2. **Verify environment variables:**
   - Frontend `.env`: `VITE_SOCKET_URL=http://localhost:5000`
   - Backend `.env`: `FRONTEND_URL=http://localhost:5173`

3. **Test with Socket.IO Admin UI:**
   ```bash
   npm install @socket.io/admin-ui
   ```
   Then visit: https://admin.socket.io/

4. **Check if it's a CORS issue:**
   - Browser console should show CORS errors if blocked
   - Verify backend CORS config includes frontend URL

5. **Minimal test:**
   ```javascript
   // Run in browser console on frontend
   const io = require('socket.io-client');
   const socket = io('http://localhost:5000', {
     auth: { token: localStorage.getItem('accessToken') }
   });
   socket.on('connect', () => console.log('CONNECTED!'));
   socket.on('connect_error', (err) => console.log('ERROR:', err));
   ```

## 📝 Notes

- Online status updates happen in **real-time** via Socket.IO
- Database updates are **persistent** (survives server restart)
- Frontend shows **optimistic UI** (updates immediately)
- Backend is **source of truth** (re-sync on reconnect)
- Socket events are **room-based** (only friends get notified)
