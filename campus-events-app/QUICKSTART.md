# ⚡ Quick Start Guide

Get CampusSync running in **5 minutes**!

---

## 📋 Prerequisites Checklist

- [ ] Go 1.23+ installed ([Download](https://go.dev/doc/install))
- [ ] Git installed
- [ ] Port 8090 available

---

## 🚀 Installation Steps

### Step 1: Download & Setup (2 minutes)

```bash
# Navigate to the app directory
cd campus-events-app

# Run setup script
chmod +x scripts/setup.sh
./scripts/setup.sh
```

This will:
- Install Go dependencies
- Create directory structure
- Generate default landing page

### Step 2: Start Server (1 minute)

```bash
# Start development server
./scripts/run-dev.sh
```

Server starts at:
- 🌐 **Web:** http://localhost:8090
- 👨‍💼 **Admin:** http://localhost:8090/_/
- 📡 **API:** http://localhost:8090/api/

### Step 3: Create Admin Account (1 minute)

1. Open http://localhost:8090/_/
2. Click "Create first admin"
3. Fill in details:
   - Email: `admin@yourcollege.edu`
   - Password: (choose strong password)
   - Confirm password
4. Click "Create admin"

### Step 4: Create First Campus (30 seconds)

1. In admin panel, go to **Collections** → **campuses**
2. Click **+ New record**
3. Fill in:
   - Name: `Your College Name`
   - Code: `YCN` (uppercase, no spaces)
   - Location: `Full address`
   - City: `Your City`
   - State: `Your State`
   - Active: ✅ (checked)
4. Click **Create**

### Step 5: Create Test Event (30 seconds)

1. Go to **Collections** → **events**
2. Click **+ New record**
3. Fill in:
   - Title: `Test Workshop`
   - Slug: `test-workshop`
   - Description: `This is a test event`
   - Campus: (select your campus)
   - Organizers: (select your admin user)
   - Event date: (any future date)
   - Start time: `14:00`
   - End time: `16:00`
   - Venue: `Main Hall`
   - Category: `workshop`
   - RSVP enabled: ✅
   - Check-in enabled: ✅
   - Status: `published`
4. Click **Create**

---

## ✅ You're Done!

Your CampusSync instance is now running! 🎉

---

## 🧪 Test the APIs

### Test 1: Health Check

```bash
curl http://localhost:8090/api/health
```

Expected response:
```json
{
  "status": "ok",
  "message": "CampusSync Event Manager is running",
  "version": "1.0.0"
}
```

### Test 2: List Events

```bash
curl "http://localhost:8090/api/collections/events/records?filter=status='published'"
```

You should see your test event!

### Test 3: Send OTP (Development)

```bash
curl -X POST http://localhost:8090/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"mobile": "9876543210"}'
```

Check console logs for OTP code (in development).

---

## 📱 Next Steps

1. **Build Frontend:**
   - See [docs/FRONTEND_GUIDE.md](docs/FRONTEND_GUIDE.md)
   - Recommended: React PWA with Tailwind CSS

2. **Configure SMS Gateway:**
   - Sign up for MSG91 or Twilio
   - Add API keys to `.env` file
   - Uncomment SMS code in `pb_hooks/otp_auth.pb.js`

3. **Setup Push Notifications:**
   - Create Firebase project
   - Get FCM server key
   - Add to environment variables

4. **Deploy to Production:**
   - See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
   - Build binary: `./scripts/build.sh`
   - Set up systemd service
   - Configure Nginx + SSL

---

## 🎯 Common Tasks

### View Logs

```bash
# Watch server logs
tail -f pb_data/logs/*.log
```

### Stop Server

```bash
# Press Ctrl+C in terminal where server is running
```

### Reset Database

```bash
# WARNING: This deletes all data!
rm -rf pb_data/
./scripts/run-dev.sh  # Recreates fresh database
```

### Build Production Binary

```bash
./scripts/build.sh
```

---

## 🐛 Troubleshooting

### Port 8090 already in use

```bash
# Find process using port
sudo lsof -i :8090

# Kill it
sudo kill -9 <PID>

# Or use different port
go run main.go serve --http=0.0.0.0:8091
```

### Go not found

```bash
# Install Go
wget https://go.dev/dl/go1.23.0.linux-amd64.tar.gz
sudo tar -C /usr/local -xzf go1.23.0.linux-amd64.tar.gz
export PATH=$PATH:/usr/local/go/bin
```

### Dependencies not installing

```bash
# Clear Go cache
go clean -modcache

# Re-download
go mod download
go mod tidy
```

---

## 📚 Learn More

- **API Documentation:** [docs/API.md](docs/API.md)
- **Frontend Guide:** [docs/FRONTEND_GUIDE.md](docs/FRONTEND_GUIDE.md)
- **Deployment:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- **Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Full README:** [README.md](README.md)

---

## 💬 Need Help?

- Check the documentation in `docs/` folder
- Review PocketBase docs: https://pocketbase.io/docs
- Open GitHub issue with error logs

---

**Happy coding! 🚀**
