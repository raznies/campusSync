/// <reference path="../pb_data/types.d.ts" />

/**
 * Check-in Management
 * Handles QR code scanning and attendance tracking
 */

// Custom endpoint: Check-in via QR code
routerAdd("POST", "/api/checkin/qr", (e) => {
  const data = $apis.requestInfo(e).data;
  const qrCode = data.qr_code;
  const eventId = data.event_id;
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  if (!qrCode || !eventId) {
    throw new BadRequestError("QR code and event ID are required");
  }

  try {
    // Find RSVP by QR code
    const rsvps = $app.findAllRecords("rsvps", {
      filter: `qr_code = "${qrCode}" && event = "${eventId}"`
    });

    if (rsvps.length === 0) {
      return e.json(404, {
        success: false,
        message: "Invalid QR code or RSVP not found"
      });
    }

    const rsvp = rsvps[0];
    const event = $app.findRecordById("events", eventId);

    // Verify user is organizer or admin
    if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to check in attendees");
    }

    // Check if already checked in
    const existingCheckins = $app.findAllRecords("checkins", {
      filter: `rsvp = "${rsvp.id}"`
    });

    if (existingCheckins.length > 0) {
      return e.json(400, {
        success: false,
        message: "Already checked in",
        checkin: {
          time: existingCheckins[0].get("check_in_time"),
          by: existingCheckins[0].get("checked_in_by")
        }
      });
    }

    // Create check-in record
    const checkin = new Record($app.findCollectionByNameOrId("checkins"));
    checkin.set("rsvp", rsvp.id);
    checkin.set("event", eventId);
    checkin.set("user", rsvp.get("user"));
    checkin.set("checked_in_by", authRecord.id);
    checkin.set("check_in_time", new Date().toISOString());
    checkin.set("check_in_method", "qr_scan");

    // Add location if provided
    if (data.location) {
      checkin.set("location", data.location);
    }

    // Add device info if provided
    if (data.device_info) {
      checkin.set("device_info", data.device_info);
    }

    $app.save(checkin);

    const user = $app.findRecordById("users", rsvp.get("user"));

    return e.json(200, {
      success: true,
      message: "Check-in successful",
      checkin: {
        id: checkin.id,
        time: checkin.get("check_in_time"),
        user: {
          id: user.id,
          name: user.get("name"),
          email: user.email(),
          student_id: user.get("student_id")
        }
      }
    });

  } catch (err) {
    throw new BadRequestError("Check-in failed: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Manual check-in (by name/email/student ID)
routerAdd("POST", "/api/checkin/manual", (e) => {
  const data = $apis.requestInfo(e).data;
  const eventId = data.event_id;
  const searchTerm = data.search; // name, email, or student_id
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  if (!searchTerm || !eventId) {
    throw new BadRequestError("Search term and event ID are required");
  }

  try {
    const event = $app.findRecordById("events", eventId);

    // Verify user is organizer or admin
    if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to check in attendees");
    }

    // Search for user
    const users = $app.findAllRecords("users", {
      filter: `name ~ "${searchTerm}" || email ~ "${searchTerm}" || student_id = "${searchTerm}"`
    });

    if (users.length === 0) {
      return e.json(404, {
        success: false,
        message: "User not found"
      });
    }

    const user = users[0];

    // Find RSVP for this user and event
    const rsvps = $app.findAllRecords("rsvps", {
      filter: `user = "${user.id}" && event = "${eventId}"`
    });

    if (rsvps.length === 0) {
      return e.json(404, {
        success: false,
        message: "No RSVP found for this user"
      });
    }

    const rsvp = rsvps[0];

    // Check if already checked in
    const existingCheckins = $app.findAllRecords("checkins", {
      filter: `rsvp = "${rsvp.id}"`
    });

    if (existingCheckins.length > 0) {
      return e.json(400, {
        success: false,
        message: "Already checked in",
        checkin: {
          time: existingCheckins[0].get("check_in_time")
        }
      });
    }

    // Create check-in record
    const checkin = new Record($app.findCollectionByNameOrId("checkins"));
    checkin.set("rsvp", rsvp.id);
    checkin.set("event", eventId);
    checkin.set("user", user.id);
    checkin.set("checked_in_by", authRecord.id);
    checkin.set("check_in_time", new Date().toISOString());
    checkin.set("check_in_method", "manual");

    if (data.notes) {
      checkin.set("notes", data.notes);
    }

    $app.save(checkin);

    return e.json(200, {
      success: true,
      message: "Manual check-in successful",
      checkin: {
        id: checkin.id,
        time: checkin.get("check_in_time"),
        user: {
          id: user.id,
          name: user.get("name"),
          email: user.email(),
          student_id: user.get("student_id")
        }
      }
    });

  } catch (err) {
    throw new BadRequestError("Manual check-in failed: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Bulk check-in (array of QR codes or user IDs)
routerAdd("POST", "/api/checkin/bulk", (e) => {
  const data = $apis.requestInfo(e).data;
  const eventId = data.event_id;
  const identifiers = data.identifiers; // Array of QR codes or user IDs
  const identifierType = data.identifier_type || "qr_code"; // "qr_code" or "user_id"
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  if (!identifiers || !Array.isArray(identifiers) || !eventId) {
    throw new BadRequestError("Identifiers array and event ID are required");
  }

  try {
    const event = $app.findRecordById("events", eventId);

    // Verify user is organizer or admin
    if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to perform bulk check-in");
    }

    const results = {
      total: identifiers.length,
      successful: [],
      failed: [],
      already_checked_in: []
    };

    identifiers.forEach((identifier) => {
      try {
        let rsvp;

        if (identifierType === "qr_code") {
          const rsvps = $app.findAllRecords("rsvps", {
            filter: `qr_code = "${identifier}" && event = "${eventId}"`
          });
          rsvp = rsvps.length > 0 ? rsvps[0] : null;
        } else {
          const rsvps = $app.findAllRecords("rsvps", {
            filter: `user = "${identifier}" && event = "${eventId}"`
          });
          rsvp = rsvps.length > 0 ? rsvps[0] : null;
        }

        if (!rsvp) {
          results.failed.push({
            identifier: identifier,
            reason: "RSVP not found"
          });
          return;
        }

        // Check if already checked in
        const existingCheckins = $app.findAllRecords("checkins", {
          filter: `rsvp = "${rsvp.id}"`
        });

        if (existingCheckins.length > 0) {
          const user = $app.findRecordById("users", rsvp.get("user"));
          results.already_checked_in.push({
            identifier: identifier,
            user_name: user.get("name"),
            checkin_time: existingCheckins[0].get("check_in_time")
          });
          return;
        }

        // Create check-in
        const checkin = new Record($app.findCollectionByNameOrId("checkins"));
        checkin.set("rsvp", rsvp.id);
        checkin.set("event", eventId);
        checkin.set("user", rsvp.get("user"));
        checkin.set("checked_in_by", authRecord.id);
        checkin.set("check_in_time", new Date().toISOString());
        checkin.set("check_in_method", "bulk");

        $app.save(checkin);

        const user = $app.findRecordById("users", rsvp.get("user"));
        results.successful.push({
          identifier: identifier,
          user_name: user.get("name"),
          checkin_id: checkin.id
        });

      } catch (err) {
        results.failed.push({
          identifier: identifier,
          reason: err.message
        });
      }
    });

    return e.json(200, {
      success: true,
      message: `Bulk check-in completed: ${results.successful.length} successful, ${results.failed.length} failed, ${results.already_checked_in.length} already checked in`,
      results: results
    });

  } catch (err) {
    throw new BadRequestError("Bulk check-in failed: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Get check-in statistics for an event
routerAdd("GET", "/api/events/:id/checkin-stats", (e) => {
  const eventId = e.request.pathValue("id");
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const event = $app.findRecordById("events", eventId);

    // Verify user is organizer or admin
    if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to view check-in statistics");
    }

    const totalRsvps = $app.findAllRecords("rsvps", {
      filter: `event = "${eventId}"`
    }).length;

    const totalCheckins = $app.findAllRecords("checkins", {
      filter: `event = "${eventId}"`
    }).length;

    const checkins = $app.findAllRecords("checkins", {
      filter: `event = "${eventId}"`,
      sort: "-check_in_time"
    });

    const checkInsByMethod = {
      qr_scan: 0,
      manual: 0,
      bulk: 0
    };

    const recentCheckins = [];

    checkins.forEach((checkin) => {
      const method = checkin.get("check_in_method");
      checkInsByMethod[method]++;

      if (recentCheckins.length < 10) {
        const user = $app.findRecordById("users", checkin.get("user"));
        recentCheckins.push({
          user_name: user.get("name"),
          time: checkin.get("check_in_time"),
          method: method
        });
      }
    });

    return e.json(200, {
      event_id: eventId,
      event_title: event.get("title"),
      statistics: {
        total_rsvps: totalRsvps,
        total_checked_in: totalCheckins,
        pending_checkin: totalRsvps - totalCheckins,
        attendance_rate: totalRsvps > 0 ? ((totalCheckins / totalRsvps) * 100).toFixed(2) + "%" : "0%",
        by_method: checkInsByMethod
      },
      recent_checkins: recentCheckins
    });

  } catch (err) {
    throw new BadRequestError("Error fetching check-in stats: " + err.message);
  }
}, $apis.requireAuth());

console.log("✅ Check-in management hooks loaded");
