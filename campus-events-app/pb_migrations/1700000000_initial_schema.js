/// <reference path="../pb_data/types.d.ts" />

/**
 * CampusSync Initial Database Schema
 * Creates all collections for the college event organizer app
 */

migrate((app) => {
  // ========================================
  // 1. CAMPUSES COLLECTION
  // ========================================
  const campuses = new Collection({
    name: "campuses",
    type: "base",
    schema: [
      {
        name: "name",
        type: "text",
        required: true,
        options: {
          min: 2,
          max: 200
        }
      },
      {
        name: "code",
        type: "text",
        required: true,
        options: {
          min: 2,
          max: 50,
          pattern: "^[A-Z0-9_]+$"
        }
      },
      {
        name: "location",
        type: "text",
        required: true,
        options: {
          max: 500
        }
      },
      {
        name: "city",
        type: "text",
        required: true,
        options: {
          max: 100
        }
      },
      {
        name: "state",
        type: "text",
        required: true,
        options: {
          max: 100
        }
      },
      {
        name: "coordinates",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "contact_email",
        type: "email",
        required: false,
        options: {}
      },
      {
        name: "contact_phone",
        type: "text",
        required: false,
        options: {
          max: 15
        }
      },
      {
        name: "logo",
        type: "file",
        required: false,
        options: {
          maxSelect: 1,
          maxSize: 2097152, // 2MB
          mimeTypes: ["image/jpeg", "image/png", "image/svg+xml"]
        }
      },
      {
        name: "active",
        type: "bool",
        required: true,
        options: {}
      }
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_campus_code ON campuses (code)",
      "CREATE INDEX idx_campus_city ON campuses (city)",
      "CREATE INDEX idx_campus_active ON campuses (active)"
    ],
    listRule: "",
    viewRule: "",
    createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
    updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
    deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'"
  });

  app.save(campuses);

  // ========================================
  // 2. USERS COLLECTION (Extended Auth)
  // ========================================
  const users = new Collection({
    name: "users",
    type: "auth",
    schema: [
      {
        name: "name",
        type: "text",
        required: true,
        options: {
          min: 2,
          max: 100
        }
      },
      {
        name: "mobile",
        type: "text",
        required: true,
        options: {
          min: 10,
          max: 15,
          pattern: "^[+]?[0-9]{10,15}$"
        }
      },
      {
        name: "mobile_verified",
        type: "bool",
        required: true,
        options: {}
      },
      {
        name: "role",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["student", "organizer", "admin"]
        }
      },
      {
        name: "campus",
        type: "relation",
        required: false,
        options: {
          collectionId: campuses.id,
          cascadeDelete: false,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name"]
        }
      },
      {
        name: "student_id",
        type: "text",
        required: false,
        options: {
          max: 50
        }
      },
      {
        name: "department",
        type: "text",
        required: false,
        options: {
          max: 100
        }
      },
      {
        name: "year",
        type: "number",
        required: false,
        options: {
          min: 1,
          max: 10
        }
      },
      {
        name: "avatar",
        type: "file",
        required: false,
        options: {
          maxSelect: 1,
          maxSize: 2097152,
          mimeTypes: ["image/jpeg", "image/png"]
        }
      },
      {
        name: "fcm_token",
        type: "text",
        required: false,
        options: {
          max: 500
        }
      },
      {
        name: "preferences",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "last_login",
        type: "date",
        required: false,
        options: {}
      }
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_user_mobile ON users (mobile)",
      "CREATE INDEX idx_user_campus ON users (campus)",
      "CREATE INDEX idx_user_role ON users (role)",
      "CREATE INDEX idx_user_student_id ON users (student_id)"
    ],
    authRule: "",
    manageRule: "@request.auth.id = id || @request.auth.role = 'admin'",
    listRule: "@request.auth.id != ''",
    viewRule: "@request.auth.id != ''",
    createRule: "",
    updateRule: "@request.auth.id = id || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.id = id || @request.auth.role = 'admin'"
  });

  app.save(users);

  // ========================================
  // 3. EVENTS COLLECTION
  // ========================================
  const events = new Collection({
    name: "events",
    type: "base",
    schema: [
      {
        name: "title",
        type: "text",
        required: true,
        options: {
          min: 3,
          max: 200
        }
      },
      {
        name: "slug",
        type: "text",
        required: true,
        options: {
          min: 3,
          max: 200,
          pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$"
        }
      },
      {
        name: "description",
        type: "editor",
        required: true,
        options: {
          convertUrls: true
        }
      },
      {
        name: "short_description",
        type: "text",
        required: false,
        options: {
          max: 500
        }
      },
      {
        name: "campus",
        type: "relation",
        required: true,
        options: {
          collectionId: campuses.id,
          cascadeDelete: false,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name"]
        }
      },
      {
        name: "organizers",
        type: "relation",
        required: true,
        options: {
          collectionId: users.id,
          cascadeDelete: false,
          minSelect: 1,
          maxSelect: null,
          displayFields: ["name", "email"]
        }
      },
      {
        name: "event_date",
        type: "date",
        required: true,
        options: {}
      },
      {
        name: "start_time",
        type: "text",
        required: true,
        options: {
          pattern: "^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
        }
      },
      {
        name: "end_time",
        type: "text",
        required: true,
        options: {
          pattern: "^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
        }
      },
      {
        name: "venue",
        type: "text",
        required: true,
        options: {
          max: 200
        }
      },
      {
        name: "venue_details",
        type: "text",
        required: false,
        options: {
          max: 500
        }
      },
      {
        name: "location_coordinates",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "category",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: [
            "workshop",
            "seminar",
            "cultural",
            "sports",
            "technical",
            "hackathon",
            "conference",
            "fest",
            "meetup",
            "other"
          ]
        }
      },
      {
        name: "tags",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "max_attendees",
        type: "number",
        required: false,
        options: {
          min: 1
        }
      },
      {
        name: "registration_deadline",
        type: "date",
        required: false,
        options: {}
      },
      {
        name: "rsvp_enabled",
        type: "bool",
        required: true,
        options: {}
      },
      {
        name: "check_in_enabled",
        type: "bool",
        required: true,
        options: {}
      },
      {
        name: "status",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["draft", "published", "ongoing", "completed", "cancelled"]
        }
      },
      {
        name: "banner",
        type: "file",
        required: false,
        options: {
          maxSelect: 1,
          maxSize: 5242880, // 5MB
          mimeTypes: ["image/jpeg", "image/png", "image/webp"]
        }
      },
      {
        name: "attachments",
        type: "file",
        required: false,
        options: {
          maxSelect: 5,
          maxSize: 10485760, // 10MB
          mimeTypes: ["application/pdf", "image/jpeg", "image/png"]
        }
      },
      {
        name: "contact_email",
        type: "email",
        required: false,
        options: {}
      },
      {
        name: "contact_phone",
        type: "text",
        required: false,
        options: {
          max: 15
        }
      },
      {
        name: "external_url",
        type: "url",
        required: false,
        options: {}
      },
      {
        name: "fees",
        type: "number",
        required: false,
        options: {
          min: 0
        }
      },
      {
        name: "requirements",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "metadata",
        type: "json",
        required: false,
        options: {}
      }
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_event_slug ON events (slug)",
      "CREATE INDEX idx_event_campus ON events (campus)",
      "CREATE INDEX idx_event_date ON events (event_date)",
      "CREATE INDEX idx_event_status ON events (status)",
      "CREATE INDEX idx_event_category ON events (category)"
    ],
    listRule: "status = 'published' || (@request.auth.id != '' && organizers.id ?= @request.auth.id) || @request.auth.role = 'admin'",
    viewRule: "status = 'published' || (@request.auth.id != '' && organizers.id ?= @request.auth.id) || @request.auth.role = 'admin'",
    createRule: "@request.auth.id != '' && (@request.auth.role = 'organizer' || @request.auth.role = 'admin')",
    updateRule: "(@request.auth.id != '' && organizers.id ?= @request.auth.id) || @request.auth.role = 'admin'",
    deleteRule: "(@request.auth.id != '' && organizers.id ?= @request.auth.id) || @request.auth.role = 'admin'"
  });

  app.save(events);

  // ========================================
  // 4. RSVPS COLLECTION
  // ========================================
  const rsvps = new Collection({
    name: "rsvps",
    type: "base",
    schema: [
      {
        name: "event",
        type: "relation",
        required: true,
        options: {
          collectionId: events.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["title"]
        }
      },
      {
        name: "user",
        type: "relation",
        required: true,
        options: {
          collectionId: users.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name", "email"]
        }
      },
      {
        name: "qr_code",
        type: "text",
        required: true,
        options: {
          min: 10,
          max: 100
        }
      },
      {
        name: "status",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["confirmed", "waitlist", "cancelled"]
        }
      },
      {
        name: "registration_data",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "payment_status",
        type: "select",
        required: false,
        options: {
          maxSelect: 1,
          values: ["pending", "paid", "refunded", "na"]
        }
      },
      {
        name: "payment_id",
        type: "text",
        required: false,
        options: {
          max: 100
        }
      },
      {
        name: "notes",
        type: "text",
        required: false,
        options: {
          max: 1000
        }
      }
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_rsvp_event_user ON rsvps (event, user)",
      "CREATE UNIQUE INDEX idx_rsvp_qr_code ON rsvps (qr_code)",
      "CREATE INDEX idx_rsvp_event ON rsvps (event)",
      "CREATE INDEX idx_rsvp_user ON rsvps (user)",
      "CREATE INDEX idx_rsvp_status ON rsvps (status)"
    ],
    listRule: "@request.auth.id = user.id || @request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'",
    viewRule: "@request.auth.id = user.id || @request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'",
    createRule: "@request.auth.id != '' && @request.auth.id = @request.body.user",
    updateRule: "@request.auth.id = user.id || @request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.id = user.id || @request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'"
  });

  app.save(rsvps);

  // ========================================
  // 5. CHECKINS COLLECTION
  // ========================================
  const checkins = new Collection({
    name: "checkins",
    type: "base",
    schema: [
      {
        name: "rsvp",
        type: "relation",
        required: true,
        options: {
          collectionId: rsvps.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: null
        }
      },
      {
        name: "event",
        type: "relation",
        required: true,
        options: {
          collectionId: events.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["title"]
        }
      },
      {
        name: "user",
        type: "relation",
        required: true,
        options: {
          collectionId: users.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name"]
        }
      },
      {
        name: "checked_in_by",
        type: "relation",
        required: true,
        options: {
          collectionId: users.id,
          cascadeDelete: false,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name"]
        }
      },
      {
        name: "check_in_time",
        type: "date",
        required: true,
        options: {}
      },
      {
        name: "check_in_method",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["qr_scan", "manual", "bulk"]
        }
      },
      {
        name: "location",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "device_info",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "notes",
        type: "text",
        required: false,
        options: {
          max: 500
        }
      }
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_checkin_rsvp ON checkins (rsvp)",
      "CREATE INDEX idx_checkin_event ON checkins (event)",
      "CREATE INDEX idx_checkin_user ON checkins (user)",
      "CREATE INDEX idx_checkin_time ON checkins (check_in_time)"
    ],
    listRule: "@request.auth.id = user.id || @request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'",
    viewRule: "@request.auth.id = user.id || @request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'",
    createRule: "@request.auth.id != '' && (@request.auth.id ?= event.organizers.id || @request.auth.role = 'admin')",
    updateRule: "@request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.id ?= event.organizers.id || @request.auth.role = 'admin'"
  });

  app.save(checkins);

  // ========================================
  // 6. NOTIFICATIONS COLLECTION
  // ========================================
  const notifications = new Collection({
    name: "notifications",
    type: "base",
    schema: [
      {
        name: "event",
        type: "relation",
        required: false,
        options: {
          collectionId: events.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["title"]
        }
      },
      {
        name: "recipient",
        type: "relation",
        required: false,
        options: {
          collectionId: users.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name", "mobile"]
        }
      },
      {
        name: "recipient_group",
        type: "select",
        required: false,
        options: {
          maxSelect: 1,
          values: ["all_users", "event_rsvps", "campus_users", "custom"]
        }
      },
      {
        name: "type",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["push", "sms", "email", "in_app"]
        }
      },
      {
        name: "title",
        type: "text",
        required: true,
        options: {
          max: 200
        }
      },
      {
        name: "message",
        type: "text",
        required: true,
        options: {
          max: 1000
        }
      },
      {
        name: "status",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["pending", "sent", "failed", "scheduled"]
        }
      },
      {
        name: "scheduled_at",
        type: "date",
        required: false,
        options: {}
      },
      {
        name: "sent_at",
        type: "date",
        required: false,
        options: {}
      },
      {
        name: "read",
        type: "bool",
        required: true,
        options: {}
      },
      {
        name: "read_at",
        type: "date",
        required: false,
        options: {}
      },
      {
        name: "metadata",
        type: "json",
        required: false,
        options: {}
      },
      {
        name: "error_log",
        type: "text",
        required: false,
        options: {
          max: 1000
        }
      }
    ],
    indexes: [
      "CREATE INDEX idx_notification_recipient ON notifications (recipient)",
      "CREATE INDEX idx_notification_event ON notifications (event)",
      "CREATE INDEX idx_notification_status ON notifications (status)",
      "CREATE INDEX idx_notification_type ON notifications (type)",
      "CREATE INDEX idx_notification_scheduled ON notifications (scheduled_at)"
    ],
    listRule: "@request.auth.id = recipient.id || @request.auth.role = 'admin'",
    viewRule: "@request.auth.id = recipient.id || @request.auth.role = 'admin'",
    createRule: "@request.auth.id != '' && (@request.auth.role = 'organizer' || @request.auth.role = 'admin')",
    updateRule: "@request.auth.id = recipient.id || @request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'admin'"
  });

  app.save(notifications);

  // ========================================
  // 7. OTP CODES COLLECTION (for mobile auth)
  // ========================================
  const otpCodes = new Collection({
    name: "otp_codes",
    type: "base",
    schema: [
      {
        name: "mobile",
        type: "text",
        required: true,
        options: {
          min: 10,
          max: 15,
          pattern: "^[+]?[0-9]{10,15}$"
        }
      },
      {
        name: "code",
        type: "text",
        required: true,
        options: {
          min: 4,
          max: 6,
          pattern: "^[0-9]{4,6}$"
        }
      },
      {
        name: "expires_at",
        type: "date",
        required: true,
        options: {}
      },
      {
        name: "verified",
        type: "bool",
        required: true,
        options: {}
      },
      {
        name: "attempts",
        type: "number",
        required: true,
        options: {
          min: 0,
          max: 10
        }
      },
      {
        name: "ip_address",
        type: "text",
        required: false,
        options: {
          max: 50
        }
      }
    ],
    indexes: [
      "CREATE INDEX idx_otp_mobile ON otp_codes (mobile)",
      "CREATE INDEX idx_otp_expires ON otp_codes (expires_at)",
      "CREATE INDEX idx_otp_verified ON otp_codes (verified)"
    ],
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null
  });

  app.save(otpCodes);

  // ========================================
  // 8. SYNC LOGS COLLECTION (for offline sync)
  // ========================================
  const syncLogs = new Collection({
    name: "sync_logs",
    type: "base",
    schema: [
      {
        name: "user",
        type: "relation",
        required: true,
        options: {
          collectionId: users.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ["name"]
        }
      },
      {
        name: "device_id",
        type: "text",
        required: true,
        options: {
          max: 100
        }
      },
      {
        name: "sync_type",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["full", "incremental", "offline_queue"]
        }
      },
      {
        name: "collections_synced",
        type: "json",
        required: true,
        options: {}
      },
      {
        name: "records_count",
        type: "number",
        required: true,
        options: {
          min: 0
        }
      },
      {
        name: "status",
        type: "select",
        required: true,
        options: {
          maxSelect: 1,
          values: ["success", "partial", "failed"]
        }
      },
      {
        name: "error_log",
        type: "text",
        required: false,
        options: {
          max: 2000
        }
      },
      {
        name: "sync_duration_ms",
        type: "number",
        required: false,
        options: {
          min: 0
        }
      }
    ],
    indexes: [
      "CREATE INDEX idx_sync_user ON sync_logs (user)",
      "CREATE INDEX idx_sync_device ON sync_logs (device_id)",
      "CREATE INDEX idx_sync_created ON sync_logs (created)"
    ],
    listRule: "@request.auth.id = user.id || @request.auth.role = 'admin'",
    viewRule: "@request.auth.id = user.id || @request.auth.role = 'admin'",
    createRule: "@request.auth.id != ''",
    updateRule: null,
    deleteRule: "@request.auth.role = 'admin'"
  });

  app.save(syncLogs);

  console.log("✅ CampusSync database schema created successfully!");

}, (app) => {
  // Rollback migration
  const collections = [
    "sync_logs",
    "otp_codes",
    "notifications",
    "checkins",
    "rsvps",
    "events",
    "users",
    "campuses"
  ];

  collections.forEach(name => {
    try {
      const collection = app.findCollectionByNameOrId(name);
      if (collection) {
        app.delete(collection);
      }
    } catch (e) {
      console.log(`Collection ${name} not found, skipping...`);
    }
  });

  console.log("✅ CampusSync database schema rolled back!");
});
