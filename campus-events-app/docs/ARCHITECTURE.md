# 🏗️ CampusSync Architecture

## System Overview

CampusSync is built on PocketBase, a single-file Go backend that combines:
- SQLite database
- RESTful API
- Realtime subscriptions
- File storage
- Admin dashboard

Custom JavaScript hooks extend PocketBase with domain-specific logic.

---

## 🎯 Design Principles

1. **Offline-First:** App works completely offline, syncs when online
2. **Low Bandwidth:** Optimized for 2G/3G networks
3. **Simple Deployment:** Single binary, no complex setup
4. **Secure by Default:** JWT auth, HTTPS, input validation
5. **Scalable:** Handles 1000+ concurrent users
6. **Real-time:** WebSocket updates for live data

---

## 📐 System Architecture

```
┌────────────────────────────────────────────────────────────┐
│                    Frontend Layer                          │
├────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  PWA (Web)   │  │ Mobile App   │  │ Admin Panel  │    │
│  │  React/Vue   │  │ RN/Flutter   │  │ Web Dashboard│    │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘    │
│         │                 │                  │             │
│         └─────────────────┴──────────────────┘             │
│                           │                                │
│                    REST API + WebSockets                   │
└───────────────────────────┼────────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────────┐
│                   Backend Layer (PocketBase)               │
├────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐  │
│  │           Custom Hooks (JavaScript)                 │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │  • rsvp_qr.pb.js       → RSVP & QR generation      │  │
│  │  • checkin.pb.js       → Check-in logic            │  │
│  │  • otp_auth.pb.js      → Mobile OTP authentication │  │
│  │  • notifications.pb.js → Push/SMS/Email            │  │
│  │  • offline_sync.pb.js  → Sync management           │  │
│  │  • admin_reports.pb.js → Analytics & exports       │  │
│  └─────────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              Core PocketBase                        │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │  • Collection CRUD APIs                            │  │
│  │  • Authentication (JWT)                            │  │
│  │  • Realtime subscriptions                          │  │
│  │  • File storage & serving                          │  │
│  │  • Admin UI                                        │  │
│  │  • Auto migrations                                 │  │
│  └─────────────────────────────────────────────────────┘  │
└───────────────────────────┬────────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────────┐
│                    Data Layer                              │
├────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐              │
│  │  SQLite Database │  │  File Storage    │              │
│  │  • Collections   │  │  • Event banners │              │
│  │  • Indexes       │  │  • Attachments   │              │
│  │  • Migrations    │  │  • User avatars  │              │
│  └──────────────────┘  └──────────────────┘              │
└────────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────────┐
│                  External Services                         │
├────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  SMS Gateway │  │  FCM (Push)  │  │ Email (SMTP) │    │
│  │  MSG91/Twilio│  │  Firebase    │  │  Gmail/SMTP  │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
└────────────────────────────────────────────────────────────┘
```

---

## 🗃️ Data Model

### Entity Relationship Diagram

```
┌──────────────┐
│   campuses   │
│──────────────│
│ id           │───┐
│ name         │   │
│ code (UNIQUE)│   │
│ location     │   │
└──────────────┘   │
                   │ 1:N
        ┌──────────┴──────────┐
        │                     │
┌───────▼──────┐      ┌───────▼──────┐
│    users     │      │    events    │
│──────────────│      │──────────────│
│ id           │◄─┐   │ id           │
│ mobile(UNIQUE│  │   │ title        │
│ name         │  │   │ slug (UNIQUE)│
│ role         │  │   │ event_date   │
│ campus    (FK│  │   │ venue        │
│ student_id   │  │   │ campus    (FK│
└──────┬───────┘  │   │ organizers[] │
       │          │   └───────┬──────┘
       │ 1:N      │           │
       │          │ M:N       │ 1:N
       │          │           │
┌──────▼──────────┴───┐   ┌───▼──────────────┐
│       rsvps          │   │  notifications   │
│──────────────────────│   │──────────────────│
│ id                   │   │ id               │
│ event             (FK│   │ event         (FK│
│ user              (FK│   │ recipient     (FK│
│ qr_code      (UNIQUE)│   │ type             │
│ status               │   │ title            │
│ payment_status       │   │ message          │
└──────┬───────────────┘   │ status           │
       │                   └──────────────────┘
       │ 1:1
┌──────▼───────────────┐
│      checkins        │
│──────────────────────│
│ id                   │
│ rsvp       (FK,UNIQUE│
│ event             (FK│
│ user              (FK│
│ checked_in_by     (FK│
│ check_in_time        │
│ check_in_method      │
└──────────────────────┘
```

### Collection Details

#### **users** (Auth Collection)
- Primary authentication via mobile OTP
- Roles: student, organizer, admin
- Linked to campus
- Stores FCM token for push notifications

#### **events**
- Created by organizers
- Linked to campus
- Multiple organizers (many-to-many)
- Status: draft → published → ongoing → completed

#### **rsvps**
- One RSVP per user per event (unique constraint)
- Auto-generates QR code on creation
- Status: confirmed, waitlist, cancelled

#### **checkins**
- One check-in per RSVP (1:1 relationship)
- Tracks check-in method (QR scan, manual, bulk)
- Stores location & device info

#### **notifications**
- Types: push, sms, email, in_app
- Can be scheduled for future delivery
- Tracks read status

---

## 🔐 Security Model

### Authentication Flow

```
Client                    Server
  │                         │
  ├─ POST /api/auth/send-otp
  │  { mobile: "9876543210" }
  │                         │
  │                    Generate OTP
  │                    Store in DB
  │                    Send via SMS
  │                         │
  ├─ OTP: 123456 (SMS) ────┤
  │                         │
  ├─ POST /api/auth/verify-otp
  │  { mobile: "...", otp: "123456" }
  │                         │
  │                    Validate OTP
  │                    Create/Login User
  │                    Generate JWT
  │                         │
  │◄─ { token: "eyJ...", user: {...} }
  │                         │
  ├─ GET /api/... ─────────►│
  │  Authorization: Bearer eyJ...
  │                         │
  │                    Verify JWT
  │                    Check permissions
  │                    Return data
  │◄─ { data: [...] } ─────┤
  │                         │
```

### Access Control Rules

**Students:**
- Can view published events
- Can RSVP to events
- Can view their own RSVPs and check-ins
- Can view their notifications

**Organizers:**
- All student permissions +
- Can create/edit their own events
- Can view RSVPs for their events
- Can check in attendees
- Can export attendance reports
- Can send notifications to event attendees

**Admins:**
- Full access to all collections
- Can manage campuses
- Can view analytics for all events
- Can export backups
- Can send system-wide notifications

### Collection Rules (Examples)

```javascript
// events collection
listRule: "status = 'published' ||
           (@request.auth.id != '' && organizers.id ?= @request.auth.id) ||
           @request.auth.role = 'admin'"

// rsvps collection
createRule: "@request.auth.id != '' &&
             @request.auth.id = @request.body.user"

viewRule: "@request.auth.id = user.id ||
           @request.auth.id ?= event.organizers.id ||
           @request.auth.role = 'admin'"
```

---

## 🔄 Offline Sync Strategy

### Sync Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client Device                        │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────┐  │
│  │  App State (Zustand/Redux)                       │  │
│  │  • events[]                                      │  │
│  │  • rsvps[]                                       │  │
│  │  • checkins[]                                    │  │
│  │  • lastSyncTimestamp                             │  │
│  └──────────────────────────────────────────────────┘  │
│                           │                             │
│  ┌────────────────────────▼──────────────────────────┐ │
│  │  IndexedDB (Offline Storage)                      │ │
│  │  • Cached events, RSVPs, user data                │ │
│  │  • Offline queue (pending actions)                │ │
│  └───────────────────────────────────────────────────┘ │
│                           │                             │
│  ┌────────────────────────▼──────────────────────────┐ │
│  │  Service Worker (Workbox)                         │ │
│  │  • Cache API responses                            │ │
│  │  • Cache static assets                            │ │
│  │  • Background sync                                │ │
│  └───────────────────────────────────────────────────┘ │
└───────────────────────────┬─────────────────────────────┘
                            │
                     Network Available?
                            │
                   ┌────────┴────────┐
                   │                 │
                  YES               NO
                   │                 │
                   │              Use Cache
                   │                 │
┌──────────────────▼─────────────────▼──────────────────┐
│                Server (PocketBase)                     │
├────────────────────────────────────────────────────────┤
│  GET /api/sync/data?last_sync=2025-01-20T10:00:00Z   │
│  • Returns all data updated since last sync           │
│                                                        │
│  POST /api/sync/push                                  │
│  • Receives offline queue                             │
│  • Processes create/update/delete actions             │
│  • Returns success/failure for each action            │
└────────────────────────────────────────────────────────┘
```

### Sync Flow

**1. Initial Sync (Full)**
```
Client → Server: GET /api/sync/data?last_sync=1970-01-01
Server → Client: All events, RSVPs, notifications
Client: Store in IndexedDB
```

**2. Incremental Sync**
```
Client → Server: GET /api/sync/data?last_sync=2025-01-20T10:00
Server → Client: Only updated records since timestamp
Client: Merge with local data
```

**3. Offline Actions**
```
User Action (offline) → Add to offline queue (IndexedDB)
[{ action: "create", collection: "rsvps", data: {...} }]
```

**4. Push Offline Queue (when online)**
```
Client → Server: POST /api/sync/push
                  { offline_queue: [...] }
Server: Process each action
Server → Client: { successful: [], failed: [] }
Client: Remove successful, retry failed
```

---

## 📡 Realtime Updates

### WebSocket Connection

```javascript
// Client connects to realtime endpoint
const pb = new PocketBase('http://localhost:8090');

// Subscribe to events collection
pb.collection('events').subscribe('*', (e) => {
  if (e.action === 'create') {
    // New event created
  } else if (e.action === 'update') {
    // Event updated
  } else if (e.action === 'delete') {
    // Event deleted
  }
});

// Subscribe to specific event's RSVPs
pb.collection('rsvps').subscribe('*', (e) => {
  if (e.record.event === currentEventId) {
    updateRSVPCount();
  }
}, { filter: `event = "${currentEventId}"` });
```

### Use Cases

1. **Live Attendance:** Organizers see real-time check-ins
2. **Event Updates:** Students notified of changes instantly
3. **RSVP Counter:** Available seats update live
4. **Notifications:** In-app notifications appear immediately

---

## 🎯 Performance Optimization

### Database

- **Indexes:** Created on frequently queried fields
  - `events(status, event_date, campus)`
  - `rsvps(event, user, qr_code)`
  - `users(mobile, campus, role)`

- **Query Optimization:**
  - Use filter expressions instead of fetching all
  - Expand only needed relations
  - Paginate large result sets

### Caching

- **Static Assets:** Cached for 30 days
- **API Responses:** Cached with ETag/Last-Modified
- **Service Worker:** Stale-while-revalidate strategy

### File Storage

- **Images:** Compressed, WebP format
- **Thumbnails:** Auto-generated for banners
- **CDN:** Serve via Nginx or Cloudflare

---

## 🔧 Scalability

### Vertical Scaling

- PocketBase handles 1000+ concurrent connections
- SQLite supports 100K+ records efficiently
- Increase RAM for better caching

### Horizontal Scaling

- **Read Replicas:** SQLite replication for read-only instances
- **Load Balancer:** Nginx upstream to multiple instances
- **File Storage:** Shared NFS or S3-compatible storage

### Limits

- **Max File Size:** 10 MB (configurable)
- **Max Request Size:** 10 MB
- **WebSocket Connections:** 10,000+
- **Database Size:** Tested up to 10 GB

---

## 📊 Monitoring

### Metrics to Track

- **API Response Time:** < 100ms for most endpoints
- **Database Size:** Monitor growth
- **Connection Count:** Track concurrent users
- **Error Rate:** Log and alert on errors
- **Sync Success Rate:** Track offline sync failures

### Logging

```bash
# Application logs
sudo journalctl -u campussync -f

# Database logs
tail -f pb_data/logs/*.log

# Nginx logs
tail -f /var/log/nginx/campussync.access.log
```

---

## 🚀 Future Enhancements

1. **Multi-Region:** Deploy across multiple campuses
2. **Event Templates:** Pre-built event configurations
3. **Payment Integration:** Razorpay/Paytm for paid events
4. **AI Recommendations:** Suggest events based on interests
5. **Blockchain Certificates:** Immutable attendance proof
6. **Analytics Dashboard:** Advanced visualizations
7. **Mobile SDKs:** Native iOS/Android SDKs
8. **Plugin System:** Allow custom hooks

---

## 📚 References

- [PocketBase Documentation](https://pocketbase.io/docs)
- [SQLite Performance](https://www.sqlite.org/whentouse.html)
- [Offline-First Architecture](https://offlinefirst.org/)
- [Progressive Web Apps](https://web.dev/progressive-web-apps/)

---

**Last Updated:** January 2025
