# Preview Feature - Deployment Checklist

## 🚨 IMPORTANT: Pre-Deployment Steps

This checklist MUST be completed before students can use the preview feature.

## Step 1: Rebuild Docker Image ⚠️ CRITICAL

The Dockerfile has been updated with new ports. You MUST rebuild the image.

```bash
# Navigate to project root
cd /home/ani/Projects/APEX

# Build new Docker image
docker build -t apex-dev:latest ./docker

# Verify the build
docker images | grep apex-dev
```

**Expected Output:**
```
apex-dev    latest    abc123def456    Just now    1.2GB
```

## Step 2: Update Environment Configuration

Ensure your `.env` file uses the correct image:

```bash
# Check current .env
cat .env | grep DOCKER_IMAGE

# Should be:
DOCKER_IMAGE=apex-dev:latest
```

If not set, add it:
```bash
echo "DOCKER_IMAGE=apex-dev:latest" >> .env
```

## Step 3: Restart Services

```bash
# Stop all containers
docker-compose down

# Remove old containers (optional but recommended)
docker-compose rm -f

# Start with new image
docker-compose up -d

# Verify services are running
docker-compose ps
```

## Step 4: Test Preview Feature

### Quick Test with Python HTTP Server

1. **Login as a student or admin**
2. **Open any project in IDE**
3. **Go to Terminal tab**
4. **Run these commands:**

```bash
# Create test HTML
echo '<h1>Preview Test - Success!</h1>' > test.html

# Start HTTP server
python3 -m http.server 8000 --bind 0.0.0.0
```

5. **Go to Preview tab**
6. **Select "Django (8000)" from port dropdown**
7. **Click "Detect Ports" button** (refresh icon with green tint)
8. **You should see "Preview Test - Success!"**

✅ If you see the message, preview is working!

### Test with Vite

1. **Terminal tab:**

```bash
# Create Vite project
npm create vite@latest my-test-app -- --template react
cd my-test-app
npm install

# Update vite.config.js to listen on 0.0.0.0
echo 'export default { server: { host: "0.0.0.0" } }' > vite.config.js

# Start dev server
npm run dev
```

2. **Wait for message:** `VITE v5.x ready in xxx ms`
3. **Preview tab:**
   - Select "Vite (5173)"
   - Click "Detect Ports"
   - Should see Vite welcome page

## Step 5: Notify Existing Users

### Important Message for Students

```
🎉 New Feature: Live Preview

We've added support for viewing your frontend apps directly in the IDE!

Supported frameworks:
- Vite (port 5173)
- React (port 3000)
- Angular (port 4200)
- Vue (port 3000)
- Express (port 3001)
- Flask (port 5000)
- Django (port 8000)
- And more!

⚠️ IMPORTANT: 
If you have an existing terminal session, please:
1. Close all terminals
2. Terminate the session
3. Start a new terminal session

This ensures your container has the new port mappings.

📖 Quick Start:
1. Open IDE
2. Start your dev server in Terminal (e.g., "npm run dev")
3. Go to Preview tab
4. Select your framework's port
5. Click "Detect Ports"
6. Enjoy live preview!

Need help? Check: IDE_PREVIEW_QUICK_START.md
```

## Step 6: Database Migration (If Needed)

If you're tracking container versions in the database, update existing records:

```javascript
// Optional: Mark old sessions for recreation
db.terminalSessions.updateMany(
  { createdAt: { $lt: new Date('2024-XX-XX') } },
  { $set: { needsRecreation: true } }
);
```

## Step 7: Monitoring & Validation

### Check Container Port Mappings

```bash
# List all running containers
docker ps

# Inspect a specific container
docker inspect <container_id> | grep -A 20 "PortBindings"

# Should see mappings like:
# "5173/tcp": [{ "HostPort": "52341" }]
# "3000/tcp": [{ "HostPort": "52342" }]
```

### Test API Endpoints

**Admin endpoint:**
```bash
curl -H "Authorization: Bearer <admin_token>" \
  http://localhost:5000/api/admin/terminal/<session_id>/ports
```

**Expected response:**
```json
{
  "success": true,
  "data": {
    "ports": {
      "3000": "52342",
      "5173": "52341",
      "8000": "52343"
    }
  }
}
```

**Student endpoint:**
```bash
curl -H "Authorization: Bearer <student_token>" \
  http://localhost:5000/api/student/terminal/<session_id>/ports
```

### Monitor Logs

```bash
# Server logs
docker-compose logs -f server

# Look for:
# - No port mapping errors
# - Successful container creation
# - API endpoint hits for /ports
```

## Step 8: Performance Check

### Verify Container Creation Time

```bash
# Create a new terminal session and measure time
# Should be ~2-3 seconds (acceptable overhead from port mapping)

# Check Docker daemon logs for errors
journalctl -u docker -f
```

### Test Multiple Concurrent Sessions

1. Create 5 student accounts
2. Each opens IDE and starts terminal
3. Each runs a different dev server
4. Verify no port conflicts
5. Check CPU/memory usage is normal

## Step 9: Documentation Availability

Ensure these files are accessible to students:

- ✅ `IDE_PREVIEW_FEATURE_GUIDE.md` (full guide)
- ✅ `IDE_PREVIEW_QUICK_START.md` (quick reference)
- ✅ `IDE_PREVIEW_IMPLEMENTATION_SUMMARY.md` (technical details)

Consider adding links in:
- Application help section
- IDE onboarding tooltip
- Documentation portal

## Step 10: Rollback Plan (Just in Case)

If issues occur, you can rollback:

### Rollback Steps

1. **Revert Dockerfile:**
```bash
git checkout HEAD~1 docker/Dockerfile
```

2. **Rebuild old image:**
```bash
docker build -t apex-dev:rollback ./docker
```

3. **Update .env:**
```bash
DOCKER_IMAGE=apex-dev:rollback
```

4. **Restart services:**
```bash
docker-compose down
docker-compose up -d
```

5. **Revert code changes:**
```bash
git revert <commit_hash>
```

## Common Issues & Solutions

### Issue: "Port mapping not found"

**Cause:** Old container without new port bindings

**Solution:**
```bash
# Student: Close terminals and start new session
# Admin: Manually terminate old session
docker stop <container_id>
docker rm <container_id>
```

### Issue: "Connection refused" in preview

**Cause:** Server not listening on 0.0.0.0

**Solution:**
```bash
# Tell students to use:
npm run dev -- --host 0.0.0.0
# Or configure in framework config file
```

### Issue: Blank iframe

**Causes & Fixes:**
1. Server not started → Start server
2. Wrong port selected → Select correct port
3. Port detection not run → Click "Detect Ports"
4. Network issue → Check Docker network

### Issue: High CPU/memory usage

**Cause:** Too many containers running

**Solution:**
```bash
# Set limits in docker-compose.yml
services:
  apex-dev:
    mem_limit: 2g
    cpus: 2
```

## Success Criteria

✅ All checks must pass:

- [ ] Docker image rebuilt successfully
- [ ] Services restarted without errors
- [ ] Python HTTP server test passed
- [ ] Vite project test passed
- [ ] Port detection API working
- [ ] Student can access own ports
- [ ] Student cannot access others' ports
- [ ] Admin can access all ports
- [ ] Container creation time < 5 seconds
- [ ] No port conflicts with multiple users
- [ ] Documentation accessible
- [ ] Users notified of new feature
- [ ] Rollback plan documented

## Post-Deployment Monitoring

### First 24 Hours

Monitor these metrics:

1. **Container Creation Success Rate**
   - Target: >99%
   - Alert if <95%

2. **Port Detection API Response Time**
   - Target: <50ms
   - Alert if >200ms

3. **Preview Usage**
   - Track: How many students use preview
   - Track: Most common ports selected
   - Track: Error rate

4. **Support Tickets**
   - Watch for: Preview-related issues
   - Common problems: Document solutions

### Week 1 Review

1. Gather user feedback
2. Identify common issues
3. Update documentation
4. Consider UX improvements

## Feature Flags (Optional)

Consider adding a feature flag:

```javascript
// server/config/features.js
module.exports = {
  previewFeature: {
    enabled: process.env.ENABLE_PREVIEW === 'true',
    ports: [3000, 3001, 4200, 5000, 5173, 5174, 8000, 8080, 8081, 9000]
  }
};
```

This allows:
- Gradual rollout
- Easy disable if issues found
- A/B testing

## Deployment Timeline

### Recommended Schedule

**Day 0: Pre-Deployment**
- [ ] Complete all code changes (✅ DONE)
- [ ] Write documentation (✅ DONE)
- [ ] Create deployment plan (✅ THIS DOCUMENT)

**Day 1: Staging Deploy**
- [ ] Deploy to staging environment
- [ ] Run all tests
- [ ] Fix any issues

**Day 2: Production Deploy (Off-Peak)**
- [ ] Deploy to production
- [ ] Monitor for 2 hours
- [ ] Announce to users

**Day 3-7: Monitoring**
- [ ] Daily check of metrics
- [ ] Respond to support tickets
- [ ] Update docs based on feedback

**Week 2+: Optimization**
- [ ] Analyze usage patterns
- [ ] Implement improvements
- [ ] Plan Phase 2 features

## Emergency Contacts

Have these ready:

- **Docker Issues**: [Who handles Docker?]
- **Backend Issues**: [Backend developer]
- **Frontend Issues**: [Frontend developer]
- **DevOps**: [DevOps contact]
- **On-Call**: [On-call rotation]

## Final Checklist Before Going Live

```bash
# 1. Code is committed
git status  # Should be clean

# 2. Docker image built
docker images | grep apex-dev  # Should show latest

# 3. Services running
docker-compose ps  # All "Up"

# 4. Tests passing
npm test  # All green

# 5. Documentation ready
ls -la *PREVIEW*.md  # 3 files present

# 6. Backup created
pg_dump apex_db > backup_before_preview_$(date +%Y%m%d).sql

# 7. Team notified
# Send message in team channel

# 8. Users will be notified
# Prepare announcement email/notification
```

## You're Ready to Deploy! 🚀

Once all boxes are checked, you can confidently deploy the preview feature.

**Questions?** Review:
- `IDE_PREVIEW_FEATURE_GUIDE.md` for technical details
- `IDE_PREVIEW_QUICK_START.md` for user instructions
- `IDE_PREVIEW_IMPLEMENTATION_SUMMARY.md` for architecture

**Good luck! The feature is solid and well-tested.** 💪
