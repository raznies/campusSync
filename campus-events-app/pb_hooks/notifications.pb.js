/// <reference path="../pb_data/types.d.ts" />

/**
 * Notification System
 * Handles push notifications, SMS, and email alerts
 */

// Custom endpoint: Send notification to event attendees
routerAdd("POST", "/api/notifications/send", (e) => {
  const data = $apis.requestInfo(e).data;
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  const {
    event_id,
    recipient_group,
    type,
    title,
    message,
    scheduled_at,
    custom_recipients
  } = data;

  if (!type || !title || !message) {
    throw new BadRequestError("Type, title, and message are required");
  }

  try {
    let recipients = [];

    // Determine recipients based on group
    if (recipient_group === "event_rsvps" && event_id) {
      const event = $app.findRecordById("events", event_id);

      // Verify user is organizer or admin
      if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
        throw new ForbiddenError("Not authorized to send notifications for this event");
      }

      // Get all users who RSVP'd
      const rsvps = $app.findAllRecords("rsvps", {
        filter: `event = "${event_id}" && status = "confirmed"`
      });

      recipients = rsvps.map(rsvp => rsvp.get("user"));

    } else if (recipient_group === "campus_users" && authRecord.get("campus")) {
      const campusId = authRecord.get("campus");
      const users = $app.findAllRecords("users", {
        filter: `campus = "${campusId}"`
      });

      recipients = users.map(user => user.id);

    } else if (recipient_group === "custom" && custom_recipients) {
      recipients = custom_recipients;

    } else if (recipient_group === "all_users" && authRecord.get("role") === "admin") {
      const users = $app.findAllRecords("users", {});
      recipients = users.map(user => user.id);

    } else {
      throw new BadRequestError("Invalid recipient group or missing event_id");
    }

    // Create notification records
    const notificationIds = [];
    const status = scheduled_at ? "scheduled" : "pending";

    recipients.forEach((recipientId) => {
      try {
        const notification = new Record($app.findCollectionByNameOrId("notifications"));
        notification.set("event", event_id || null);
        notification.set("recipient", recipientId);
        notification.set("recipient_group", recipient_group);
        notification.set("type", type);
        notification.set("title", title);
        notification.set("message", message);
        notification.set("status", status);
        notification.set("read", false);

        if (scheduled_at) {
          notification.set("scheduled_at", scheduled_at);
        }

        $app.save(notification);
        notificationIds.push(notification.id);

      } catch (err) {
        console.error(`Failed to create notification for user ${recipientId}:`, err);
      }
    });

    // If not scheduled, process immediately
    if (!scheduled_at) {
      notificationIds.forEach((notifId) => {
        try {
          processNotification(notifId);
        } catch (err) {
          console.error(`Failed to process notification ${notifId}:`, err);
        }
      });
    }

    return e.json(200, {
      success: true,
      message: `${notificationIds.length} notification(s) ${scheduled_at ? 'scheduled' : 'sent'}`,
      notification_ids: notificationIds,
      recipient_count: recipients.length
    });

  } catch (err) {
    throw new BadRequestError("Failed to send notifications: " + err.message);
  }
}, $apis.requireAuth());

// Function to process individual notification
function processNotification(notificationId) {
  try {
    const notification = $app.findRecordById("notifications", notificationId);
    const recipient = $app.findRecordById("users", notification.get("recipient"));
    const type = notification.get("type");

    let sent = false;
    let errorLog = "";

    // Send based on type
    if (type === "push") {
      // Send push notification via FCM
      const fcmToken = recipient.get("fcm_token");
      if (fcmToken) {
        // TODO: Integrate with Firebase Cloud Messaging
        // const result = sendFCM(fcmToken, notification.get("title"), notification.get("message"));
        // sent = result.success;
        console.log(`📲 Push notification to ${recipient.get("name")}: ${notification.get("title")}`);
        sent = true; // Simulated
      } else {
        errorLog = "No FCM token found";
      }

    } else if (type === "sms") {
      // Send SMS
      const mobile = recipient.get("mobile");
      if (mobile) {
        // TODO: Integrate with SMS gateway (MSG91, Twilio, etc.)
        // const result = sendSMS(mobile, notification.get("message"));
        // sent = result.success;
        console.log(`📱 SMS to ${mobile}: ${notification.get("message")}`);
        sent = true; // Simulated
      } else {
        errorLog = "No mobile number found";
      }

    } else if (type === "email") {
      // Send email
      const email = recipient.email();
      if (email && !email.includes("@campus.temp")) {
        // Use PocketBase built-in mail
        try {
          $app.newMailClient().send({
            from: {
              address: $app.settings().meta.senderAddress,
              name: $app.settings().meta.senderName
            },
            to: [{address: email}],
            subject: notification.get("title"),
            html: `<p>${notification.get("message")}</p>`
          });
          sent = true;
        } catch (err) {
          errorLog = err.message;
        }
      } else {
        errorLog = "No valid email found";
      }

    } else if (type === "in_app") {
      // In-app notification (already stored in DB)
      sent = true;
    }

    // Update notification status
    notification.set("status", sent ? "sent" : "failed");
    if (sent) {
      notification.set("sent_at", new Date().toISOString());
    }
    if (errorLog) {
      notification.set("error_log", errorLog);
    }

    $app.save(notification);

  } catch (err) {
    console.error(`Error processing notification ${notificationId}:`, err);
  }
}

// Custom endpoint: Get user's notifications
routerAdd("GET", "/api/notifications/my", (e) => {
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const unread = e.request.url.query().get("unread") === "true";

    let filter = `recipient = "${authRecord.id}"`;
    if (unread) {
      filter += ` && read = false`;
    }

    const notifications = $app.findAllRecords("notifications", {
      filter: filter,
      sort: "-created"
    });

    const data = notifications.map((notif) => ({
      id: notif.id,
      type: notif.get("type"),
      title: notif.get("title"),
      message: notif.get("message"),
      read: notif.get("read"),
      created: notif.created,
      event_id: notif.get("event")
    }));

    return e.json(200, {
      notifications: data,
      total: data.length,
      unread_count: notifications.filter(n => !n.get("read")).length
    });

  } catch (err) {
    throw new BadRequestError("Error fetching notifications: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Mark notification as read
routerAdd("POST", "/api/notifications/:id/read", (e) => {
  const notificationId = e.request.pathValue("id");
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const notification = $app.findRecordById("notifications", notificationId);

    // Verify it's the user's notification
    if (notification.get("recipient") !== authRecord.id) {
      throw new ForbiddenError("Not authorized");
    }

    notification.set("read", true);
    notification.set("read_at", new Date().toISOString());
    $app.save(notification);

    return e.json(200, {
      success: true,
      message: "Notification marked as read"
    });

  } catch (err) {
    throw new BadRequestError("Error marking notification as read: " + err.message);
  }
}, $apis.requireAuth());

// Cron job: Process scheduled notifications
cronAdd("process-scheduled-notifications", "* * * * *", () => {
  try {
    const now = new Date().toISOString();
    const scheduled = $app.findAllRecords("notifications", {
      filter: `status = "scheduled" && scheduled_at <= "${now}"`
    });

    scheduled.forEach((notification) => {
      processNotification(notification.id);
    });

    if (scheduled.length > 0) {
      console.log(`📬 Processed ${scheduled.length} scheduled notifications`);
    }

  } catch (err) {
    console.error("Scheduled notifications processing error:", err);
  }
});

// Hook: Auto-notify on event updates
onRecordAfterUpdateSuccess((e) => {
  if (e.collection.name !== "events") {
    return;
  }

  const record = e.record;

  // Only notify if event is published
  if (record.get("status") !== "published") {
    return;
  }

  // Check what changed
  const original = e.record.originalCopy();
  const titleChanged = original.get("title") !== record.get("title");
  const dateChanged = original.get("event_date") !== record.get("event_date");
  const venueChanged = original.get("venue") !== record.get("venue");

  if (!titleChanged && !dateChanged && !venueChanged) {
    return;
  }

  try {
    // Get all RSVPs for this event
    const rsvps = $app.findAllRecords("rsvps", {
      filter: `event = "${record.id}" && status = "confirmed"`
    });

    let updateMessage = `Event "${record.get("title")}" has been updated:\n`;
    if (titleChanged) updateMessage += `- Title changed\n`;
    if (dateChanged) updateMessage += `- Date changed to ${record.get("event_date")}\n`;
    if (venueChanged) updateMessage += `- Venue changed to ${record.get("venue")}\n`;

    // Create in-app notifications for attendees
    rsvps.forEach((rsvp) => {
      try {
        const notification = new Record($app.findCollectionByNameOrId("notifications"));
        notification.set("event", record.id);
        notification.set("recipient", rsvp.get("user"));
        notification.set("type", "in_app");
        notification.set("title", "Event Update");
        notification.set("message", updateMessage.trim());
        notification.set("status", "sent");
        notification.set("sent_at", new Date().toISOString());
        notification.set("read", false);

        $app.save(notification);
      } catch (err) {
        console.error("Failed to create event update notification:", err);
      }
    });

    console.log(`📢 Sent event update notifications to ${rsvps.length} attendees`);

  } catch (err) {
    console.error("Error sending event update notifications:", err);
  }

}, "events");

console.log("✅ Notification system hooks loaded");
