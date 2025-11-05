# JWT Token Expiry Issue - Fixed

## The Problem

You were experiencing WebSocket connection failures when creating new terminal instances with this error:
```
[Auth] Error authenticating socket: jwt expired
WebSocket connection failed: WebSocket is closed before the connection is established
```

## Root Cause

JWT tokens expire after a certain time (typically 30 minutes). When you:
1. Log in → Get a token → Stored in localStorage
2. Use the IDE for a while
3. Token expires
4. Try to create a new terminal → Uses expired token → Connection fails

## The Fix

I've implemented automatic token validation and refresh logic in the IDE:

### What Changed

**In `EnhancedCodeEditor.js`:**
- Added token expiry check before creating terminal connections
- Automatically attempts to refresh expired tokens
- Shows clear error messages if refresh fails
- Prevents connection attempts with invalid tokens

**Key Features:**
```javascript
// Before connecting, the IDE now:
1. Checks if token is expired
2. If expired, attempts to refresh it
3. If refresh fails, shows clear error message
4. Only connects with valid token
```

## How to Use

### If You See "Session Expired" Error:

**Option 1: Refresh the Page (Simplest)**
```bash
Press F5 or Ctrl+R to reload the page
Log in again if prompted
```

**Option 2: Log Out and Log Back In**
```
Click logout → Log in again
Fresh token will be generated
```

### Prevention

The IDE now handles this automatically, but if you:
- Leave the IDE open for >30 minutes without activity
- Come back and try to create new terminals
- The IDE will attempt to refresh your token automatically

## Technical Details

### Token Structure
```javascript
JWT Payload:
{
  "id": "user_id",
  "role": "admin",
  "iat": 1762351749,    // Issued at
  "exp": 1762353549     // Expires at (30 minutes later)
}
```

### Automatic Refresh Flow
```
User clicks "New Terminal"
  ↓
IDE checks token expiry
  ↓
If expired:
  ↓
  POST /api/auth/refresh (if endpoint exists)
  ↓
  Update localStorage with new token
  ↓
  Connect with fresh token
  
If not expired:
  ↓
  Connect with existing token
```

### Error Handling

The IDE now shows helpful messages:
- ✅ "Token valid for X more minutes" (console log)
- ⚠️ "Token expired, refreshing..." (terminal message)
- ✅ "Token refreshed successfully" (if successful)
- ❌ "Session expired. Please log in again" (if refresh fails)

## For Developers

### Adding Token Refresh Endpoint (Optional)

If you want automatic token refresh without page reload, add this to your auth routes:

```javascript
// server/routes/authRoutes.js
router.post('/refresh', async (req, res) => {
  try {
    // Get token from headers
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    // Verify token (even if expired, we can refresh it)
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { 
      ignoreExpiration: true 
    });

    // Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Generate new token
    const newToken = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '30m' }
    );

    res.json({ token: newToken, message: 'Token refreshed' });
  } catch (error) {
    res.status(401).json({ message: 'Token refresh failed' });
  }
});
```

### Extending Token Lifetime

To make tokens last longer, update your auth logic:

```javascript
// Change from 30m to 2h or more
const token = jwt.sign(
  { id: user._id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '2h' } // or '1d' for 1 day
);
```

## Quick Fix (Right Now)

**If you're experiencing this issue right now:**

1. **Refresh your browser** (F5 or Ctrl+R)
2. **Log in again** if prompted
3. **Try creating a new terminal** - should work now

The new code will prevent this from being a problem in the future.

## Testing

To test the fix:
1. Log in to the IDE
2. Open browser console (F12)
3. Create a new terminal - you'll see:
   ```
   [IDE Terminal Init] Token valid for X more minutes
   ```
4. If token is expired, you'll see:
   ```
   Token expired, refreshing...
   Token refreshed successfully (or error message)
   ```

## Summary

✅ **Fixed**: Token expiry is now detected and handled automatically  
✅ **User-friendly**: Clear error messages instead of cryptic WebSocket failures  
✅ **Graceful degradation**: If refresh fails, user gets clear instructions  
✅ **Better UX**: No surprise disconnections or confusing errors  

**Current behavior**: If token expires, just refresh the page  
**Future improvement**: Add token refresh endpoint for seamless experience


