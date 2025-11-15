/// <reference path="../pb_data/types.d.ts" />

/**
 * RSVP and QR Code Management
 * Handles event registration and QR code generation
 */

// Generate unique QR code for RSVP
function generateQRCode(eventId, userId) {
  const timestamp = new Date().getTime();
  const random = Math.random().toString(36).substring(2, 15);
  const hash = $security.hs256(`${eventId}-${userId}-${timestamp}-${random}`, "campus-sync-secret");
  return hash.substring(0, 32).toUpperCase();
}

// Hook: Create RSVP with QR Code
onRecordCreateRequest((e) => {
  const record = e.record;

  if (e.collection.name !== "rsvps") {
    return;
  }

  // Generate unique QR code
  const qrCode = generateQRCode(record.get("event"), record.get("user"));
  record.set("qr_code", qrCode);

  // Set default status
  if (!record.get("status")) {
    record.set("status", "confirmed");
  }

  // Set default payment status
  if (!record.get("payment_status")) {
    record.set("payment_status", "na");
  }

}, "rsvps");

// Hook: After RSVP creation, send notification
onRecordAfterCreateSuccess((e) => {
  if (e.collection.name !== "rsvps") {
    return;
  }

  const record = e.record;

  try {
    // Get event details
    const event = $app.findRecordById("events", record.get("event"));
    const user = $app.findRecordById("users", record.get("user"));

    // Create notification
    const notificationData = new Record($app.findCollectionByNameOrId("notifications"));
    notificationData.set("event", event.id);
    notificationData.set("recipient", user.id);
    notificationData.set("type", "in_app");
    notificationData.set("title", "RSVP Confirmed!");
    notificationData.set("message", `Your registration for "${event.get("title")}" has been confirmed. Your QR code: ${record.get("qr_code")}`);
    notificationData.set("status", "pending");
    notificationData.set("read", false);
    notificationData.set("metadata", {
      rsvp_id: record.id,
      qr_code: record.get("qr_code")
    });

    $app.save(notificationData);

  } catch (err) {
    console.error("Error creating RSVP notification:", err);
  }

}, "rsvps");

// Custom endpoint: Get RSVP with QR code
routerAdd("GET", "/api/rsvp/:id/qr", (e) => {
  const rsvpId = e.request.pathValue("id");
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const rsvp = $app.findRecordById("rsvps", rsvpId);
    const event = $app.findRecordById("events", rsvp.get("event"));
    const user = $app.findRecordById("users", rsvp.get("user"));

    // Check permissions
    if (authRecord.id !== user.id && !event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to view this RSVP");
    }

    return e.json(200, {
      rsvp_id: rsvp.id,
      qr_code: rsvp.get("qr_code"),
      event: {
        id: event.id,
        title: event.get("title"),
        date: event.get("event_date"),
        venue: event.get("venue")
      },
      user: {
        id: user.id,
        name: user.get("name"),
        email: user.email()
      },
      status: rsvp.get("status")
    });

  } catch (err) {
    throw new BadRequestError("RSVP not found: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Validate QR code
routerAdd("POST", "/api/rsvp/validate-qr", (e) => {
  const data = $apis.requestInfo(e).data;
  const qrCode = data.qr_code;
  const eventId = data.event_id;

  if (!qrCode || !eventId) {
    throw new BadRequestError("QR code and event ID are required");
  }

  try {
    const rsvps = $app.findAllRecords("rsvps", {
      filter: `qr_code = "${qrCode}" && event = "${eventId}"`
    });

    if (rsvps.length === 0) {
      return e.json(404, {
        valid: false,
        message: "Invalid QR code"
      });
    }

    const rsvp = rsvps[0];
    const user = $app.findRecordById("users", rsvp.get("user"));
    const event = $app.findRecordById("events", rsvp.get("event"));

    // Check if already checked in
    const existingCheckins = $app.findAllRecords("checkins", {
      filter: `rsvp = "${rsvp.id}"`
    });

    const alreadyCheckedIn = existingCheckins.length > 0;

    return e.json(200, {
      valid: true,
      already_checked_in: alreadyCheckedIn,
      rsvp: {
        id: rsvp.id,
        status: rsvp.get("status")
      },
      user: {
        id: user.id,
        name: user.get("name"),
        email: user.email(),
        student_id: user.get("student_id")
      },
      event: {
        id: event.id,
        title: event.get("title")
      },
      checkin_info: alreadyCheckedIn ? {
        checked_in_at: existingCheckins[0].get("check_in_time")
      } : null
    });

  } catch (err) {
    throw new BadRequestError("Error validating QR code: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Bulk RSVP export
routerAdd("GET", "/api/events/:id/rsvps/export", (e) => {
  const eventId = e.request.pathValue("id");
  const authRecord = e.auth;
  const format = e.request.url.query().get("format") || "json"; // json or csv

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const event = $app.findRecordById("events", eventId);

    // Check if user is organizer or admin
    if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to export RSVPs");
    }

    const rsvps = $app.findAllRecords("rsvps", {
      filter: `event = "${eventId}"`,
      sort: "created"
    });

    const data = rsvps.map((rsvp) => {
      const user = $app.findRecordById("users", rsvp.get("user"));
      const checkins = $app.findAllRecords("checkins", {
        filter: `rsvp = "${rsvp.id}"`
      });
      const checkedIn = checkins.length > 0;

      return {
        rsvp_id: rsvp.id,
        qr_code: rsvp.get("qr_code"),
        user_name: user.get("name"),
        user_email: user.email(),
        user_mobile: user.get("mobile"),
        student_id: user.get("student_id"),
        department: user.get("department"),
        status: rsvp.get("status"),
        payment_status: rsvp.get("payment_status"),
        registered_at: rsvp.created,
        checked_in: checkedIn,
        check_in_time: checkedIn ? checkins[0].get("check_in_time") : null
      };
    });

    if (format === "csv") {
      // Generate CSV
      const headers = [
        "RSVP ID", "QR Code", "Name", "Email", "Mobile", "Student ID",
        "Department", "Status", "Payment", "Registered At", "Checked In", "Check-in Time"
      ];

      let csv = headers.join(",") + "\n";
      data.forEach(row => {
        csv += [
          row.rsvp_id,
          row.qr_code,
          `"${row.user_name}"`,
          row.user_email,
          row.user_mobile,
          row.student_id || "",
          `"${row.department || ""}"`,
          row.status,
          row.payment_status || "",
          row.registered_at,
          row.checked_in ? "Yes" : "No",
          row.check_in_time || ""
        ].join(",") + "\n";
      });

      e.response.header().set("Content-Type", "text/csv");
      e.response.header().set("Content-Disposition", `attachment; filename="rsvps_${eventId}_${Date.now()}.csv"`);
      return e.string(200, csv);
    }

    return e.json(200, {
      event_id: eventId,
      event_title: event.get("title"),
      total_rsvps: data.length,
      rsvps: data
    });

  } catch (err) {
    throw new BadRequestError("Error exporting RSVPs: " + err.message);
  }
}, $apis.requireAuth());

console.log("✅ RSVP and QR Code hooks loaded");
