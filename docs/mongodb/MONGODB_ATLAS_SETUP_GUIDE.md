# MongoDB Atlas Setup Guide for APEX Project

This guide will walk you through setting up MongoDB Atlas (cloud database) for your APEX project and migrating from local MongoDB.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Create MongoDB Atlas Account](#create-mongodb-atlas-account)
3. [Set Up Your Cluster](#set-up-your-cluster)
4. [Configure Database Access](#configure-database-access)
5. [Configure Network Access](#configure-network-access)
6. [Get Your Connection String](#get-your-connection-string)
7. [Update Your Project](#update-your-project)
8. [Migrate Existing Data (Optional)](#migrate-existing-data-optional)
9. [Test the Connection](#test-the-connection)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- Active email address
- Internet connection
- APEX project set up on your local machine

---

## Step 1: Create MongoDB Atlas Account

### 1.1 Sign Up for MongoDB Atlas

1. Go to [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Click **"Try Free"** or **"Start Free"** button
3. You can sign up using:
   - Google account
   - GitHub account
   - Email address

4. If using email, fill in:
   - First Name
   - Last Name
   - Email
   - Password (min 8 characters)

5. Check "I agree to the Terms of Service and Privacy Policy"
6. Click **"Create your Atlas account"**

### 1.2 Verify Your Email

1. Check your email inbox for verification email from MongoDB
2. Click the verification link
3. You'll be redirected to MongoDB Atlas dashboard

---

## Step 2: Set Up Your Cluster

### 2.1 Create a New Cluster

1. After logging in, you'll see the "Deploy a cloud database" page
2. Choose the **FREE** tier (M0 Sandbox):
   - **Shared** option (FREE)
   - 512 MB storage
   - Shared RAM
   - Perfect for development and small projects

### 2.2 Configure Your Cluster

1. **Cloud Provider & Region:**
   - Provider: Choose **AWS**, **Google Cloud**, or **Azure**
   - Region: Choose the region closest to you or your users
     - For India: Choose **Mumbai (ap-south-1)** or **Singapore**
     - For US: Choose **N. Virginia (us-east-1)** or **Oregon (us-west-2)**
   - Tip: Lower latency = faster database operations

2. **Cluster Tier:**
   - Select **M0 Sandbox** (FREE forever)
   - 512 MB storage
   - Shared CPU and RAM

3. **Cluster Name:**
   - Default: `Cluster0`
   - Or rename to something meaningful like: `APEX-Production` or `APEX-Dev`

4. Click **"Create"** button

⏳ **Wait 3-5 minutes** for cluster creation (it will show "Creating cluster...")

---

## Step 3: Configure Database Access

You need to create a database user with credentials.

### 3.1 Create Database User

1. While cluster is being created, a "Security Quickstart" popup will appear
2. Or go to **"Database Access"** in the left sidebar (under SECURITY)

3. Click **"Add New Database User"** button

4. **Authentication Method:** Password (default)

5. **User Credentials:**
   - **Username:** `apexadmin` (or any name you prefer)
   - **Password:** Click "Autogenerate Secure Password" 
     - **IMPORTANT:** Copy and save this password securely!
     - Or create your own strong password (min 8 characters)
   
   Example:
   ```
   Username: apexadmin
   Password: Xy9mK2nP4rQ8sT1v (save this!)
   ```

6. **Database User Privileges:**
   - Select **"Built-in Role"**
   - Choose **"Atlas admin"** (recommended) or **"Read and write to any database"**

7. **Temporary User (Optional):** Leave unchecked

8. Click **"Add User"**

### 3.2 Important Security Notes

- ⚠️ **Never share your database password**
- ⚠️ **Don't commit passwords to Git**
- ⚠️ Keep credentials in `.env` file (already in .gitignore)
- ✅ Use strong, unique passwords

---

## Step 4: Configure Network Access

You need to allow your IP address to connect to the database.

### 4.1 Add IP Address to Whitelist

1. The "Security Quickstart" popup will show "Where would you like to connect from?"
2. Or go to **"Network Access"** in the left sidebar (under SECURITY)

3. Click **"Add IP Address"** button

4. You have three options:

   **Option A: Allow Access from Anywhere (Development - Quick Setup)**
   - Click **"Allow Access from Anywhere"**
   - IP Address: `0.0.0.0/0`
   - ⚠️ Less secure but works from any network
   - Good for development, testing, and cloud deployments
   - Click **"Confirm"**

   **Option B: Add Your Current IP Address (More Secure)**
   - Click **"Add Current IP Address"**
   - Your IP will be auto-detected
   - Comment: `My Local Machine` or `Home Network`
   - ✅ More secure
   - ⚠️ Need to update if your IP changes (dynamic IP)
   - Click **"Confirm"**

   **Option C: Add Specific IP Address**
   - Enter specific IP address
   - Use this for production servers with static IPs
   - Click **"Confirm"**

5. **For Development: I recommend Option A** (0.0.0.0/0)
   - You can always restrict this later for production

6. Wait for status to change from "Pending" to "Active" (~1 minute)

---

## Step 5: Get Your Connection String

### 5.1 Get MongoDB URI

1. Go to **"Database"** in the left sidebar (under DEPLOYMENT)
2. You should see your cluster (e.g., `Cluster0`)
3. Click **"Connect"** button on your cluster

4. Choose connection method:
   - Select **"Drivers"** (Connect your application)

5. Configure connection:
   - **Driver:** Node.js
   - **Version:** 4.1 or later (default is fine)

6. **Copy the connection string:**
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

7. **Important:** You need to modify this string:
   - Replace `<username>` with your database username (e.g., `apexadmin`)
   - Replace `<password>` with the password you saved earlier
   - Add your database name after `.net/`

### 5.2 Format Your Connection String

**Original (from Atlas):**
```
mongodb+srv://apexadmin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

**Modified (ready to use):**
```
mongodb+srv://apexadmin:Xy9mK2nP4rQ8sT1v@cluster0.xxxxx.mongodb.net/project-management?retryWrites=true&w=majority
```

**Explanation:**
- `apexadmin` - your username
- `Xy9mK2nP4rQ8sT1v` - your password (use your actual password)
- `cluster0.xxxxx.mongodb.net` - your cluster address (keep as is)
- `/project-management` - **your database name** (added after .net/)
- `?retryWrites=true&w=majority` - connection options

⚠️ **Special Characters in Password:**
If your password contains special characters like `@`, `#`, `$`, `%`, etc., you need to URL encode them:

| Character | Encoded |
|-----------|---------|
| @ | %40 |
| # | %23 |
| $ | %24 |
| % | %25 |
| ^ | %5E |
| & | %26 |
| * | %2A |

Example: If password is `Pass@123`, use `Pass%40123`

---

## Step 6: Update Your Project

### 6.1 Update Environment Variables

1. Open your project folder
2. Edit the `.env` file (create from `.env.example` if it doesn't exist)

```bash
cd /home/ani/Projects/APEX
nano .env  # or use any text editor
```

3. Update the `MONGO_URI` with your Atlas connection string:

```env
# Server Configuration
NODE_ENV=development
PORT=5000

# MongoDB Atlas Configuration
MONGO_URI=mongodb+srv://apexadmin:Xy9mK2nP4rQ8sT1v@cluster0.xxxxx.mongodb.net/project-management?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=30m
JWT_REFRESH_EXPIRE=7d

# Docker Configuration (Linux/Mac users)
DOCKER_SOCKET=/var/run/docker.sock
```

4. Save and close the file

### 6.2 Update Docker Compose (if using Docker)

If you're using Docker Compose, update `docker-compose.yml`:

1. Open `docker-compose.yml`
2. Update the MongoDB URI:

```yaml
services:
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile
    ports:
      - "5000:5000"
      - "3000:3000"
    volumes:
      - .:/app
      - /app/node_modules
      - /app/client/node_modules
    environment:
      - NODE_ENV=development
      - PORT=5000
      # Use your MongoDB Atlas connection string
      - MONGO_URI=mongodb+srv://apexadmin:YourPassword@cluster0.xxxxx.mongodb.net/project-management?retryWrites=true&w=majority
      - JWT_SECRET=Fjd8j3L6k9sQ2pR7vT4xZ8cA1bE5hG0mN3oP6rS9uV2wY5zB7
      - JWT_EXPIRE=30m
      - JWT_REFRESH_EXPIRE=7d
    # Remove mongo service dependency since we're using Atlas
    # depends_on:
    #   - mongo

# Remove local MongoDB service since we're using Atlas
# mongo:
#   image: mongo:4.4
#   ports:
#     - "27017:27017"
#   volumes:
#     - mongo-data:/data/db

# volumes:
#   mongo-data:
```

---

## Step 7: Migrate Existing Data (Optional)

If you have existing data in your local MongoDB that you want to migrate to Atlas:

### 7.1 Export Data from Local MongoDB

```bash
# Export all data from local database
mongodump --db project-management --out ./backup

# This creates a backup folder with your data
```

### 7.2 Import Data to MongoDB Atlas

```bash
# Import data to Atlas
mongorestore --uri "mongodb+srv://apexadmin:YourPassword@cluster0.xxxxx.mongodb.net/project-management" ./backup/project-management

# Or import specific collection
mongorestore --uri "mongodb+srv://apexadmin:YourPassword@cluster0.xxxxx.mongodb.net/project-management" --collection users ./backup/project-management/users.bson
```

**Note:** Make sure `mongodump` and `mongorestore` are installed. They come with MongoDB Tools.

### 7.3 Alternative: Start Fresh

If you don't have important data, you can start fresh:

```bash
# Run the setup script to create admin and student users
node server/scripts/setup.js
```

This will create:
- Admin user: `admin@example.com` / `admin123`
- Student users (as defined in setup.js)

---

## Step 8: Test the Connection

### 8.1 Test Connection

1. Start your server:

```bash
cd /home/ani/Projects/APEX
npm run dev
```

2. Watch the console output. You should see:

```
MongoDB Connected: cluster0-shard-00-01.xxxxx.mongodb.net
Server running in development mode on port 5000
```

✅ If you see "MongoDB Connected" - Success!
❌ If you see an error - Check troubleshooting section below

### 8.2 Verify Database in Atlas

1. Go to MongoDB Atlas dashboard
2. Click on **"Database"** in the left sidebar
3. Click **"Browse Collections"** on your cluster
4. You should see your database: `project-management`
5. Inside, you'll see collections: `users`, `projects`, etc.

### 8.3 Test Full Application

```bash
# Run both client and server
npm run dev-full
```

1. Open browser: `http://localhost:3000`
2. Try logging in with admin credentials
3. Create a test project
4. Check Atlas dashboard to see data appearing in real-time

---

## Step 9: Production Deployment Checklist

When deploying to production:

### 9.1 Security Best Practices

- [ ] **Restrict IP Access:** Remove `0.0.0.0/0` and add only your production server IP
- [ ] **Use Strong Password:** Change database password to something very strong
- [ ] **Enable Encryption:** Atlas encrypts data by default (verify it's enabled)
- [ ] **Enable Auditing:** Set up MongoDB Atlas logging
- [ ] **Create Separate Clusters:** Use different clusters for dev/staging/production

### 9.2 Network Configuration

1. Go to **"Network Access"** in Atlas
2. Remove `0.0.0.0/0` entry
3. Add your production server's IP address
4. For cloud platforms:
   - **Heroku:** Add `0.0.0.0/0` (Heroku uses dynamic IPs)
   - **AWS/DigitalOcean:** Add server's static IP
   - **Vercel/Netlify:** Add `0.0.0.0/0` (serverless functions)

### 9.3 Connection String Management

```env
# Production .env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://produser:StrongPassword123@production-cluster.xxxxx.mongodb.net/apex-production?retryWrites=true&w=majority
JWT_SECRET=very_long_random_secret_key_for_production_use
```

---

## Troubleshooting

### Issue 1: "MongoNetworkError: connection timed out"

**Causes:**
- IP address not whitelisted
- Firewall blocking connection
- Incorrect connection string

**Solutions:**
```bash
# 1. Check Network Access in Atlas
#    - Verify your IP is whitelisted
#    - Try adding 0.0.0.0/0 temporarily

# 2. Test connection directly
node -e "const mongoose = require('mongoose'); mongoose.connect('YOUR_URI').then(() => console.log('Connected!')).catch(err => console.log('Error:', err));"

# 3. Check firewall
# Linux:
sudo ufw status

# 4. Verify connection string format
```

### Issue 2: "MongoServerError: bad auth Authentication failed"

**Causes:**
- Wrong username or password
- Special characters not encoded
- User not created properly

**Solutions:**
```bash
# 1. Verify credentials in Atlas
#    - Go to Database Access
#    - Check username spelling
#    - Reset password if needed

# 2. URL encode special characters
#    - @ becomes %40
#    - # becomes %23
#    - etc.

# 3. Test with new user
#    - Create a new database user
#    - Use simple password (no special chars)
#    - Try connecting again
```

### Issue 3: "ENOTFOUND cluster0.xxxxx.mongodb.net"

**Causes:**
- DNS resolution issue
- Internet connection problem
- Wrong cluster address

**Solutions:**
```bash
# 1. Check internet connection
ping google.com

# 2. Check DNS resolution
nslookup cluster0.xxxxx.mongodb.net

# 3. Try different DNS
# Add to /etc/resolv.conf:
nameserver 8.8.8.8
nameserver 8.8.4.4

# 4. Verify cluster address in Atlas
#    - Copy connection string again
#    - Make sure it's correct
```

### Issue 4: "MongoServerError: user is not allowed to do action"

**Causes:**
- Insufficient user privileges
- Wrong database name

**Solutions:**
```bash
# 1. Update user role in Atlas
#    - Go to Database Access
#    - Edit user
#    - Set role to "Atlas admin"

# 2. Check database name in URI
#    - Should be after .net/
#    - Example: .../project-management?...
```

### Issue 5: Connection works locally but not in production

**Solutions:**
```bash
# 1. Add production server IP to Network Access
# 2. For cloud platforms (Heroku, Vercel):
#    - Use 0.0.0.0/0 (they use dynamic IPs)
# 3. Check environment variables are set correctly
# 4. Verify connection string in production
```

---

## Additional Features in MongoDB Atlas

### 1. Monitor Your Database

- **Dashboard:** Real-time metrics (operations, connections, storage)
- **Performance Advisor:** Optimization suggestions
- **Alerts:** Set up email/SMS alerts for issues

### 2. Backup and Restore

- **Continuous Backup:** Automatic backups (paid tiers)
- **Point-in-Time Recovery:** Restore to any point in time
- **Manual Backup:** Download backups manually

### 3. Charts and Visualization

- **MongoDB Charts:** Create visualizations of your data
- **Embed Charts:** Add charts to your application

### 4. Search Functionality

- **Atlas Search:** Full-text search (like Elasticsearch)
- **Autocomplete:** Search suggestions

---

## Cost Information

### Free Tier (M0 Sandbox)
- **Storage:** 512 MB
- **RAM:** Shared
- **Bandwidth:** Shared
- **Cost:** FREE forever
- **Limitations:**
  - 512 MB storage limit
  - Shared resources (slower performance)
  - No backups
  - 100 max connections

### When to Upgrade

Upgrade when you:
- Need more storage (>512 MB)
- Need better performance
- Need backups
- Have more users
- Need dedicated resources

**Paid tiers start at ~$9/month** for M2 cluster (2 GB storage, dedicated RAM)

---

## Summary Checklist

- [ ] Created MongoDB Atlas account
- [ ] Created free M0 cluster
- [ ] Created database user with password
- [ ] Configured network access (added IP or 0.0.0.0/0)
- [ ] Got connection string from Atlas
- [ ] Modified connection string with username, password, and database name
- [ ] Updated `.env` file with new MONGO_URI
- [ ] Tested connection (saw "MongoDB Connected")
- [ ] Ran setup script to create users
- [ ] Verified data in Atlas dashboard
- [ ] Application works with Atlas

---

## Quick Reference

### Your MongoDB Atlas Information

Fill this in for quick reference:

```
Cluster Name: ___________________
Username: ___________________
Password: ___________________ (keep secure!)
Database Name: project-management
Region: ___________________

Connection String:
mongodb+srv://[username]:[password]@[cluster].mongodb.net/project-management?retryWrites=true&w=majority

Atlas Dashboard URL:
https://cloud.mongodb.com/
```

---

## Support Resources

- **MongoDB Atlas Documentation:** https://docs.atlas.mongodb.com/
- **Community Forum:** https://www.mongodb.com/community/forums/
- **University (Free Courses):** https://university.mongodb.com/
- **Support Portal:** https://support.mongodb.com/

---

## Need Help?

If you encounter issues:

1. Check the Troubleshooting section above
2. Verify all steps were followed correctly
3. Check MongoDB Atlas status: https://status.mongodb.com/
4. Contact MongoDB support (free tier has community support)
5. Check APEX project SETUP_GUIDE.md for additional help

---

**Good luck with your MongoDB Atlas setup! 🚀**

*Last Updated: October 26, 2025*
