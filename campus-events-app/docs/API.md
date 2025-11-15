# 📡 CampusSync API Documentation

Base URL: `http://your-server:8090/api`

---

## 🔐 Authentication

### Send OTP

Send OTP to mobile number for login/registration.

**Endpoint:** `POST /auth/send-otp`

**Request:**
```json
{
  "mobile": "9876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "mobile": "9876543210",
  "expires_in_minutes": 10,
  "dev_otp": "123456"
}
```

---

### Verify OTP

Verify OTP and login/register user.

**Endpoint:** `POST /auth/verify-otp`

**Request:**
```json
{
  "mobile": "9876543210",
  "otp": "123456",
  "name": "Rahul Kumar"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "is_new_user": false,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "abc123",
    "name": "Rahul Kumar",
    "email": "9876543210@campus.temp",
    "mobile": "9876543210",
    "role": "student",
    "campus": "campus_id",
    "student_id": "2021CS001",
    "verified": true
  }
}
```

---

### Resend OTP

**Endpoint:** `POST /auth/resend-otp`

**Request:**
```json
{
  "mobile": "9876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP resent successfully",
  "retry_after_seconds": 0
}
```

**Rate Limit:** 1 request per 60 seconds per mobile number

---

## 📅 Events

### List Events

Get all published events (with filters).

**Endpoint:** `GET /collections/events/records`

**Query Parameters:**
- `filter`: Filter expression (e.g., `status='published' && campus='campus_id'`)
- `sort`: Sort order (e.g., `-event_date`)
- `page`: Page number (default: 1)
- `perPage`: Records per page (default: 30, max: 100)

**Example:**
```
GET /collections/events/records?filter=status='published'&sort=-event_date&page=1&perPage=20
```

**Response:**
```json
{
  "page": 1,
  "perPage": 20,
  "totalItems": 50,
  "totalPages": 3,
  "items": [
    {
      "id": "event123",
      "title": "Tech Talk on AI",
      "slug": "tech-talk-ai",
      "description": "<p>Learn about AI...</p>",
      "short_description": "An exciting session on AI",
      "campus": "campus_id",
      "organizers": ["user_id"],
      "event_date": "2025-01-20 00:00:00.000Z",
      "start_time": "15:00",
      "end_time": "17:00",
      "venue": "Auditorium Hall A",
      "category": "technical",
      "max_attendees": 120,
      "rsvp_enabled": true,
      "check_in_enabled": true,
      "status": "published",
      "created": "2025-01-10 10:30:00.000Z",
      "updated": "2025-01-10 10:30:00.000Z"
    }
  ]
}
```

---

### Get Event Details

**Endpoint:** `GET /collections/events/records/:id`

**Response:**
```json
{
  "id": "event123",
  "title": "Tech Talk on AI",
  "description": "<p>Full description...</p>",
  "expand": {
    "organizers": [
      {
        "id": "user_id",
        "name": "Dr. Smith",
        "email": "smith@college.edu"
      }
    ]
  }
}
```

**Expand Relations:**
```
GET /collections/events/records/:id?expand=organizers,campus
```

---

## 🎟️ RSVP Management

### Create RSVP

Register for an event.

**Endpoint:** `POST /collections/rsvps/records`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "event": "event123",
  "user": "user123",
  "status": "confirmed"
}
```

**Response:**
```json
{
  "id": "rsvp123",
  "event": "event123",
  "user": "user123",
  "qr_code": "ABC123XYZ789",
  "status": "confirmed",
  "created": "2025-01-15 10:00:00.000Z"
}
```

---

### Get RSVP with QR Code

**Endpoint:** `GET /api/rsvp/:id/qr`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "rsvp_id": "rsvp123",
  "qr_code": "ABC123XYZ789",
  "event": {
    "id": "event123",
    "title": "Tech Talk on AI",
    "date": "2025-01-20",
    "venue": "Auditorium Hall A"
  },
  "user": {
    "id": "user123",
    "name": "Rahul Kumar",
    "email": "rahul@college.edu"
  },
  "status": "confirmed"
}
```

---

### Validate QR Code

Validate a QR code before check-in.

**Endpoint:** `POST /api/rsvp/validate-qr`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "qr_code": "ABC123XYZ789",
  "event_id": "event123"
}
```

**Response (Valid):**
```json
{
  "valid": true,
  "already_checked_in": false,
  "rsvp": {
    "id": "rsvp123",
    "status": "confirmed"
  },
  "user": {
    "id": "user123",
    "name": "Rahul Kumar",
    "email": "rahul@college.edu",
    "student_id": "2021CS001"
  },
  "event": {
    "id": "event123",
    "title": "Tech Talk on AI"
  },
  "checkin_info": null
}
```

**Response (Invalid):**
```json
{
  "valid": false,
  "message": "Invalid QR code"
}
```

---

### Export RSVPs (CSV/JSON)

**Endpoint:** `GET /api/events/:id/rsvps/export?format=csv`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `format`: `json` or `csv` (default: json)

**Response (CSV):**
```csv
RSVP ID,QR Code,Name,Email,Mobile,Student ID,Department,Status,Payment,Registered At,Checked In,Check-in Time
rsvp123,ABC123,Rahul Kumar,rahul@edu,9876543210,2021CS001,CSE,confirmed,na,2025-01-15,Yes,2025-01-20 15:05
```

---

## ✅ Check-in Management

### QR Code Check-in

**Endpoint:** `POST /api/checkin/qr`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "qr_code": "ABC123XYZ789",
  "event_id": "event123",
  "location": {
    "latitude": 28.6139,
    "longitude": 77.2090
  },
  "device_info": {
    "platform": "android",
    "version": "11"
  }
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Check-in successful",
  "checkin": {
    "id": "checkin123",
    "time": "2025-01-20 15:05:00.000Z",
    "user": {
      "id": "user123",
      "name": "Rahul Kumar",
      "email": "rahul@college.edu",
      "student_id": "2021CS001"
    }
  }
}
```

**Response (Already Checked In):**
```json
{
  "success": false,
  "message": "Already checked in",
  "checkin": {
    "time": "2025-01-20 15:00:00.000Z",
    "by": "organizer_id"
  }
}
```

---

### Manual Check-in

Search by name, email, or student ID.

**Endpoint:** `POST /api/checkin/manual`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "event_id": "event123",
  "search": "2021CS001",
  "notes": "Late arrival"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Manual check-in successful",
  "checkin": {
    "id": "checkin124",
    "time": "2025-01-20 15:30:00.000Z",
    "user": {
      "id": "user123",
      "name": "Rahul Kumar",
      "student_id": "2021CS001"
    }
  }
}
```

---

### Bulk Check-in

Check in multiple attendees at once.

**Endpoint:** `POST /api/checkin/bulk`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "event_id": "event123",
  "identifiers": ["ABC123", "XYZ789", "DEF456"],
  "identifier_type": "qr_code"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Bulk check-in completed: 2 successful, 1 failed, 0 already checked in",
  "results": {
    "total": 3,
    "successful": [
      {
        "identifier": "ABC123",
        "user_name": "Rahul Kumar",
        "checkin_id": "checkin125"
      },
      {
        "identifier": "XYZ789",
        "user_name": "Priya Sharma",
        "checkin_id": "checkin126"
      }
    ],
    "failed": [
      {
        "identifier": "DEF456",
        "reason": "RSVP not found"
      }
    ],
    "already_checked_in": []
  }
}
```

---

### Check-in Statistics

**Endpoint:** `GET /api/events/:id/checkin-stats`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "event_id": "event123",
  "event_title": "Tech Talk on AI",
  "statistics": {
    "total_rsvps": 85,
    "total_checked_in": 62,
    "pending_checkin": 23,
    "attendance_rate": "72.94%",
    "by_method": {
      "qr_scan": 58,
      "manual": 3,
      "bulk": 1
    }
  },
  "recent_checkins": [
    {
      "user_name": "Rahul Kumar",
      "time": "2025-01-20 15:30:00.000Z",
      "method": "qr_scan"
    }
  ]
}
```

---

## 🔔 Notifications

### Send Notification

**Endpoint:** `POST /api/notifications/send`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "event_id": "event123",
  "recipient_group": "event_rsvps",
  "type": "push",
  "title": "Event Reminder",
  "message": "Tech Talk starts in 1 hour!",
  "scheduled_at": null
}
```

**Response:**
```json
{
  "success": true,
  "message": "85 notification(s) sent",
  "notification_ids": ["notif1", "notif2"],
  "recipient_count": 85
}
```

**Recipient Groups:**
- `event_rsvps`: All confirmed RSVPs for an event
- `campus_users`: All users in organizer's campus
- `all_users`: All users (admin only)
- `custom`: Custom list of user IDs

---

### Get My Notifications

**Endpoint:** `GET /api/notifications/my?unread=true`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "notifications": [
    {
      "id": "notif123",
      "type": "push",
      "title": "Event Reminder",
      "message": "Tech Talk starts in 1 hour!",
      "read": false,
      "created": "2025-01-20 14:00:00.000Z",
      "event_id": "event123"
    }
  ],
  "total": 5,
  "unread_count": 3
}
```

---

### Mark as Read

**Endpoint:** `POST /api/notifications/:id/read`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

---

## 🔄 Offline Sync

### Get Sync Data

**Endpoint:** `GET /api/sync/data?last_sync=2025-01-20T10:00:00Z&device_id=device123`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "timestamp": "2025-01-20T15:00:00Z",
  "user": {
    "id": "user123",
    "name": "Rahul Kumar",
    "role": "student"
  },
  "collections": {
    "events": [],
    "rsvps": [],
    "checkins": [],
    "notifications": []
  }
}
```

---

### Push Offline Queue

**Endpoint:** `POST /api/sync/push`

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "device_id": "device123",
  "offline_queue": [
    {
      "collection": "rsvps",
      "action": "create",
      "local_id": "local_rsvp_1",
      "record_data": {
        "event": "event123",
        "user": "user123",
        "status": "confirmed"
      }
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Processed 1 of 1 offline actions",
  "results": {
    "total": 1,
    "successful": [
      {
        "local_id": "local_rsvp_1",
        "server_id": "rsvp123",
        "collection": "rsvps",
        "action": "create"
      }
    ],
    "failed": []
  }
}
```

---

### Ping Server

**Endpoint:** `GET /api/sync/ping`

**Response:**
```json
{
  "online": true,
  "timestamp": "2025-01-20T15:00:00Z",
  "server": "CampusSync v1.0.0"
}
```

---

## 📊 Admin & Reports

### Attendance Report

**Endpoint:** `GET /api/admin/reports/attendance/:event_id?format=csv`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `format`: `json` or `csv`

**Response:** CSV file or JSON with attendance data

---

### Campus Analytics

**Endpoint:** `GET /api/admin/reports/campus-analytics?campus_id=campus123&start_date=2025-01-01&end_date=2025-01-31`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "period": {
    "start": "2025-01-01",
    "end": "2025-01-31"
  },
  "overall": {
    "total_events": 45,
    "total_rsvps": 2340,
    "total_checkins": 1850,
    "average_attendance_rate": "79.06%"
  },
  "by_category": {
    "technical": {
      "total_events": 18,
      "total_rsvps": 980,
      "total_checkins": 820
    }
  },
  "monthly_trend": {}
}
```

---

### Dashboard Stats

**Endpoint:** `GET /api/admin/dashboard`

**Headers:**
```
Authorization: Bearer <token>
```

**Response (Admin):**
```json
{
  "total_campuses": 5,
  "total_users": 1250,
  "total_events": 125,
  "total_rsvps": 5400,
  "total_checkins": 4200,
  "recent_events": []
}
```

**Response (Organizer):**
```json
{
  "my_events": 8,
  "total_rsvps": 450,
  "total_checkins": 380,
  "upcoming_events": 3,
  "recent_events": []
}
```

---

## 🔍 PocketBase Standard APIs

All standard PocketBase collection APIs are available:

### Collections
- `GET /collections/:collection/records` - List records
- `GET /collections/:collection/records/:id` - Get record
- `POST /collections/:collection/records` - Create record
- `PATCH /collections/:collection/records/:id` - Update record
- `DELETE /collections/:collection/records/:id` - Delete record

### Realtime
- `GET /realtime` - WebSocket connection for live updates

### Files
- `GET /files/:collection/:record/:filename` - Get file

---

## 🛡️ Error Responses

### Common Error Codes:

**400 Bad Request:**
```json
{
  "code": 400,
  "message": "Invalid request data",
  "data": {
    "mobile": {
      "code": "validation_invalid_format",
      "message": "Invalid mobile number format"
    }
  }
}
```

**401 Unauthorized:**
```json
{
  "code": 401,
  "message": "The request requires valid authentication"
}
```

**403 Forbidden:**
```json
{
  "code": 403,
  "message": "Not authorized to perform this action"
}
```

**404 Not Found:**
```json
{
  "code": 404,
  "message": "Resource not found"
}
```

**429 Too Many Requests:**
```json
{
  "code": 429,
  "message": "Please wait 60 seconds before requesting a new OTP",
  "retry_after_seconds": 45
}
```

---

## 📝 Notes

1. All timestamps are in ISO 8601 format (UTC)
2. Authorization header format: `Authorization: Bearer <token>`
3. Token obtained from `/auth/verify-otp` endpoint
4. Token is valid for 7 days by default
5. Use `expand` parameter to include related records
6. Filter syntax: https://pocketbase.io/docs/api-filter/

---

**Happy Coding! 🚀**
