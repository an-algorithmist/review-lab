# Quick MongoDB Atlas Setup - Step by Step

Follow these steps to move your APEX project from local MongoDB to MongoDB Atlas.

## 🚀 Quick Steps

### Step 1: Create MongoDB Atlas Account (5 minutes)

1. Go to: **https://www.mongodb.com/cloud/atlas/register**
2. Sign up with Google, GitHub, or Email
3. Verify your email

### Step 2: Create Free Cluster (3 minutes)

1. Click **"Build a Database"** or **"Create"**
2. Choose **"M0 FREE"** tier (the free option)
3. Select:
   - **Provider:** AWS (recommended)
   - **Region:** Choose closest to you (e.g., Mumbai for India, Oregon for US West)
4. **Cluster Name:** Keep as `Cluster0` or rename to `APEX-Dev`
5. Click **"Create"** button
6. ⏳ Wait 3-5 minutes for cluster creation

### Step 3: Create Database User (2 minutes)

1. A popup will appear for "Security Quickstart"
2. Create database user:
   - **Username:** `apexadmin` (or your choice)
   - **Password:** Click **"Autogenerate Secure Password"**
   - 📝 **SAVE THIS PASSWORD!** You'll need it later
3. Click **"Create User"**

### Step 4: Set Network Access (1 minute)

1. In the same popup, under "Where would you like to connect from?"
2. Click **"Add My Current IP Address"**
   - OR click **"Allow Access from Anywhere"** (easier for development)
3. Click **"Finish and Close"**

### Step 5: Get Connection String (2 minutes)

1. Go to **"Database"** section (left sidebar)
2. Click **"Connect"** button on your cluster
3. Choose **"Drivers"**
4. Select: **Node.js** and version **4.1 or later**
5. Copy the connection string - it looks like:
   ```
   mongodb+srv://apexadmin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

6. **Modify the string:**
   - Replace `<password>` with the password you saved
   - Add `/project-management` after `.net/` and before `?`
   
   **Example:**
   ```
   Original:
   mongodb+srv://apexadmin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   
   Modified:
   mongodb+srv://apexadmin:YourActualPassword@cluster0.xxxxx.mongodb.net/project-management?retryWrites=true&w=majority
   ```

### Step 6: Update Your Project (2 minutes)

1. Open your project terminal:
   ```bash
   cd /home/ani/Projects/APEX
   ```

2. Edit `.env` file:
   ```bash
   nano .env
   ```

3. Update the `MONGO_URI` line with your Atlas connection string:
   ```env
   MONGO_URI=mongodb+srv://apexadmin:YourPassword@cluster0.xxxxx.mongodb.net/project-management?retryWrites=true&w=majority
   ```

4. Save and exit (Ctrl+X, then Y, then Enter)

### Step 7: Create Admin User (1 minute)

Run the setup script to create admin and student users in your Atlas database:

```bash
node server/scripts/setup.js
```

You should see:
```
MongoDB Connected for setup
Student user Ritesh Singh created successfully
Student user Shashwat Kumar created successfully
Student user V Venkatesh created successfully
Setup completed successfully
```

### Step 8: Test Connection (1 minute)

Start your server:

```bash
npm run dev
```

✅ **Success!** You should see:
```
MongoDB Connected: cluster0-shard-00-01.xxxxx.mongodb.net
Server running in development mode on port 5000
```

### Step 9: Verify in Atlas Dashboard

1. Go back to MongoDB Atlas dashboard
2. Click **"Browse Collections"** on your cluster
3. You should see:
   - Database: `project-management`
   - Collection: `users` (with your student data)

### Step 10: Run Full Application

```bash
npm run dev-full
```

Open browser: **http://localhost:3000**

Test login with:
- **Admin:** admin@example.com / admin123
- **Student:** Use any roll number from setup.js / password

---

## 🔥 Most Common Issues & Fixes

### Issue: "Authentication failed"
**Fix:** 
- Check username and password in connection string
- If password has special characters like `@`, `#`, `$`, replace them:
  - `@` → `%40`
  - `#` → `%23`
  - `$` → `%24`

### Issue: "Connection timed out"
**Fix:**
1. Go to Atlas → **Network Access**
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (adds 0.0.0.0/0)
4. Click **"Confirm"**

### Issue: "ENOTFOUND cluster0.xxxxx.mongodb.net"
**Fix:**
- Check your internet connection
- Verify the connection string is correct
- Copy it again from Atlas dashboard

---

## 📝 Save Your Credentials

Write these down securely:

```
MongoDB Atlas Credentials
==========================
Email: _______________________
Username: apexadmin (or your choice)
Password: _____________________ (KEEP SECURE!)
Cluster: Cluster0
Database: project-management

Connection String:
mongodb+srv://apexadmin:[password]@cluster0.xxxxx.mongodb.net/project-management?retryWrites=true&w=majority
```

---

## 🎯 That's It!

Your APEX project is now connected to MongoDB Atlas!

**Benefits:**
✅ No need to run local MongoDB
✅ Access your data from anywhere
✅ Automatic backups (on paid tiers)
✅ Better security
✅ Free forever (512 MB)

**For detailed guide, see:** `MONGODB_ATLAS_SETUP_GUIDE.md`

---

**Need help?** Check the full guide in `MONGODB_ATLAS_SETUP_GUIDE.md`
