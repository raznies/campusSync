# 🎓 CampusSync - Offline-First College Event Organizer

<p align="center">
  <img src="https://img.shields.io/badge/Go-1.23+-00ADD8?style=for-the-badge&logo=go" alt="Go 1.23+"/>
  <img src="https://img.shields.io/badge/PocketBase-0.23+-B8DBE4?style=for-the-badge" alt="PocketBase"/>
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License"/>
</p>

A complete, production-ready offline-first event management system built specifically for Indian college campuses with low bandwidth and intermittent connectivity.

---

## ✨ Features

### 🎯 Core Features
- ✅ **Mobile OTP Authentication** - No password hassles, just mobile number + OTP
- 📅 **Event Management** - Create, publish, and manage campus events
- 🎟️ **RSVP System** - Students can register with one tap
- 📱 **QR Code Tickets** - Automatic QR code generation for each RSVP
- ✅ **QR Check-in** - Fast check-in using QR scanner or manual entry
- 🔔 **Notifications** - Push, SMS, and in-app notifications
- 📊 **Admin Dashboard** - Real-time analytics and attendance tracking
- 💾 **Offline-First** - Works completely offline, syncs when online
- 🌐 **Realtime Updates** - Live event updates via WebSockets

### 🚀 Advanced Features
- 📥 **Bulk Check-in** - Check in multiple attendees at once
- 📈 **Reports & Analytics** - CSV/PDF export, attendance reports
- 🔄 **Offline Sync** - Queues actions offline, syncs automatically
- 🏫 **Multi-Campus** - Support multiple colleges/campuses
- 👥 **Role-Based Access** - Student, Organizer, Admin roles
- 🔐 **Secure** - JWT authentication, encrypted OTPs
- 📱 **PWA Ready** - Install as mobile app, no app store needed
- 🌍 **LAN/Bluetooth Sync** - Works on local network without internet

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│           Frontend (PWA/Mobile)             │
│  React/Flutter + Offline Storage (IndexedDB)│
└──────────────────┬──────────────────────────┘
                   │ REST API + WebSockets
┌──────────────────▼──────────────────────────┐
│         PocketBase Backend (Go)             │
│  ┌──────────────────────────────────────┐  │
│  │  Custom Hooks (JavaScript)           │  │
│  │  • OTP Auth   • Check-in             │  │
│  │  • RSVP/QR    • Notifications        │  │
│  │  • Sync       • Reports              │  │
│  └──────────────────────────────────────┘  │
│  ┌──────────────────────────────────────┐  │
│  │  Collections (SQLite)                │  │
│  │  • Events     • RSVPs                │  │
│  │  • Users      • Check-ins            │  │
│  │  • Campuses   • Notifications        │  │
│  └──────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
   File Storage         External APIs
   (Banners, etc)      (SMS, FCM)
```

---

## 📦 What's Included

```
campus-events-app/
├── main.go                    # Application entry point
├── go.mod                     # Go dependencies
├── pb_migrations/             # Database schema migrations
│   └── 1700000000_initial_schema.js
├── pb_hooks/                  # Custom API endpoints
│   ├── rsvp_qr.pb.js         # RSVP & QR code generation
│   ├── checkin.pb.js         # Check-in endpoints
│   ├── otp_auth.pb.js        # Mobile OTP authentication
│   ├── notifications.pb.js    # Notification system
│   ├── offline_sync.pb.js    # Offline sync management
│   └── admin_reports.pb.js   # Reports & analytics
├── scripts/
│   ├── setup.sh              # First-time setup
│   ├── build.sh              # Build binaries
│   └── run-dev.sh            # Development server
├── docs/
│   ├── API.md                # Complete API documentation
│   ├── FRONTEND_GUIDE.md     # Frontend development guide
│   ├── DEPLOYMENT.md         # Deployment instructions
│   └── ARCHITECTURE.md       # System architecture
└── README.md                 # This file
```

---

## 🚀 Quick Start

### Prerequisites

- **Go 1.23+** - [Install Go](https://go.dev/doc/install)
- **Linux/macOS/Windows** - Any OS supported by Go
- **Port 8090** - Available (or configure custom port)

### 1. Setup

```bash
# Clone or download the repository
cd campus-events-app

# Run setup script
chmod +x scripts/setup.sh scripts/run-dev.sh scripts/build.sh
./scripts/setup.sh
```

### 2. Run Development Server

```bash
./scripts/run-dev.sh
```

The server starts at:
- **Admin UI:** http://localhost:8090/_/
- **API:** http://localhost:8090/api/
- **App:** http://localhost:8090/

### 3. Create Admin Account

1. Visit http://localhost:8090/_/
2. Create your first admin account
3. Start creating events!

### 4. Build for Production

```bash
./scripts/build.sh
```

This creates production binaries:
- `campus-sync-linux-amd64` (Linux servers)
- `campus-sync-linux-arm64` (Raspberry Pi)
- `campus-sync-windows-amd64.exe` (Windows)

---

## 📊 Database Schema

### Collections Overview

| Collection | Purpose | Key Fields |
|------------|---------|------------|
| **campuses** | College/university info | name, code, location |
| **users** | User accounts (students, organizers) | name, mobile, role, campus |
| **events** | Event details | title, date, venue, organizers |
| **rsvps** | Event registrations | event, user, qr_code, status |
| **checkins** | Attendance records | rsvp, event, check_in_time |
| **notifications** | Push/SMS/Email alerts | recipient, type, message |
| **otp_codes** | Mobile OTP verification | mobile, code, expires_at |
| **sync_logs** | Offline sync tracking | user, device_id, sync_type |

### Key Relationships

```
campuses ──┬── users (campus FK)
           └── events (campus FK)

events ────┬── rsvps (event FK)
           ├── checkins (event FK)
           └── notifications (event FK)

users ─────┬── rsvps (user FK)
           ├── checkins (user FK)
           ├── events (organizers many-to-many)
           └── notifications (recipient FK)

rsvps ───── checkins (rsvp FK, one-to-one)
```

---

## 🔐 Authentication Flow

```
1. User enters mobile number
   ↓
2. Backend generates 6-digit OTP
   ↓
3. OTP sent via SMS (MSG91/Twilio)
   ↓
4. User enters OTP
   ↓
5. Backend validates OTP
   ↓
6. If new user → Create account
   If existing → Login
   ↓
7. Return JWT token
   ↓
8. Frontend stores token
   ↓
9. All API calls use Bearer token
```

---

## 📱 API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to mobile
- `POST /api/auth/verify-otp` - Verify OTP and login
- `POST /api/auth/resend-otp` - Resend OTP

### RSVP & QR
- `POST /collections/rsvps/records` - Create RSVP
- `GET /api/rsvp/:id/qr` - Get QR code
- `POST /api/rsvp/validate-qr` - Validate QR
- `GET /api/events/:id/rsvps/export` - Export RSVPs

### Check-in
- `POST /api/checkin/qr` - QR check-in
- `POST /api/checkin/manual` - Manual check-in
- `POST /api/checkin/bulk` - Bulk check-in
- `GET /api/events/:id/checkin-stats` - Statistics

### Notifications
- `POST /api/notifications/send` - Send notification
- `GET /api/notifications/my` - My notifications
- `POST /api/notifications/:id/read` - Mark as read

### Offline Sync
- `GET /api/sync/data` - Get sync data
- `POST /api/sync/push` - Push offline queue
- `GET /api/sync/ping` - Check connectivity

### Reports
- `GET /api/admin/reports/attendance/:id` - Attendance report
- `GET /api/admin/reports/campus-analytics` - Campus analytics
- `GET /api/admin/dashboard` - Dashboard stats

**Full API Docs:** [docs/API.md](docs/API.md)

---

## 🎨 Frontend Development

### Recommended Stack

**Option 1: Progressive Web App (Recommended)**
- React 18 + Vite
- Tailwind CSS + shadcn/ui
- Zustand (state)
- Workbox (offline)
- PocketBase JS SDK

**Option 2: Native Mobile**
- React Native + Expo
- OR Flutter

**See:** [docs/FRONTEND_GUIDE.md](docs/FRONTEND_GUIDE.md) for wireframes, code samples, and implementation guide.

---

## 🌐 Deployment

### Quick Deployment (Campus LAN)

```bash
# Run on server
./campus-sync-linux-amd64 serve --http=0.0.0.0:8090

# Students access via
http://<server-ip>:8090
```

### Production Deployment (with SSL)

```bash
# 1. Set up systemd service
sudo cp campus-sync-linux-amd64 /opt/campussync/
sudo systemctl enable campussync
sudo systemctl start campussync

# 2. Configure Nginx reverse proxy
sudo nano /etc/nginx/sites-available/campussync

# 3. Get SSL certificate
sudo certbot --nginx -d events.yourcollege.edu
```

### WiFi Hotspot (for offline events)

Turn server PC into WiFi hotspot:
- Students connect to WiFi: "CampusSync-Event"
- Access app: http://192.168.4.1:8090
- Fully offline, no internet needed!

**Full Deployment Guide:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

---

## 🔧 Configuration

### Environment Variables

Create `/opt/campussync/.env`:

```env
# SMS Gateway (MSG91)
MSG91_API_KEY=your_api_key
MSG91_SENDER_ID=CAMPUS

# Firebase Cloud Messaging
FCM_SERVER_KEY=your_fcm_key

# Email SMTP (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=events@college.edu
SMTP_PASS=your_password

# App Settings
APP_URL=https://events.college.edu
ADMIN_EMAIL=admin@college.edu
```

### SMS Gateway Setup

**MSG91 (India):**
1. Sign up at https://msg91.com
2. Get API key and Sender ID
3. Add to environment variables
4. Uncomment SMS code in `pb_hooks/otp_auth.pb.js`

**Twilio (International):**
1. Sign up at https://twilio.com
2. Get Account SID and Auth Token
3. Configure in hooks

---

## 📊 Sample Use Cases

### Use Case 1: Technical Workshop
```
1. Organizer creates event "Python Workshop"
2. Sets max attendees: 50
3. Students see event, click RSVP
4. Get confirmation + QR code
5. On event day, organizer scans QR codes
6. Real-time attendance: 45/50 checked in
7. Export attendance CSV for records
```

### Use Case 2: College Fest
```
1. Multiple events created (dance, music, tech)
2. 1000+ students RSVP across events
3. Multiple check-in counters with tablets
4. Organizers use bulk check-in
5. Send notifications for schedule changes
6. Generate attendance reports for each event
```

### Use Case 3: Offline Event (No Internet)
```
1. Pre-sync all data before event
2. Turn on WiFi hotspot
3. Students install PWA on phones
4. RSVP and check-in work offline
5. After event, sync with main server
6. All data synchronized automatically
```

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

---

## 📄 License

MIT License - see LICENSE file for details.

---

## 🙏 Credits

Built with:
- [PocketBase](https://pocketbase.io) - Backend framework
- [Go](https://go.dev) - Programming language
- SQLite - Database

---

## 📞 Support

- **Documentation:** [docs/](docs/)
- **Issues:** Open GitHub issue
- **Email:** support@campussync.edu (configure your own)

---

## 🎯 Roadmap

- [ ] Event categories customization
- [ ] Certificate generation
- [ ] Feedback/rating system
- [ ] Event photo gallery
- [ ] Leaderboard (most attended)
- [ ] Campus map integration
- [ ] WhatsApp bot for notifications
- [ ] Multi-language support (Hindi, regional)
- [ ] Payment integration (for paid events)
- [ ] Event merchandise management

---

## 🌟 Star History

If this project helped your college manage events better, please ⭐ star it!

---

<p align="center">
  Made with ❤️ for Indian Colleges
</p>

<p align="center">
  <strong>Happy Event Organizing! 🎉</strong>
</p>
