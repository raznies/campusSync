/// <reference path="../pb_data/types.d.ts" />

/**
 * Admin Dashboard & Reports
 * Handles bulk operations, analytics, and report generation
 */

// Custom endpoint: Event attendance report (PDF/CSV export)
routerAdd("GET", "/api/admin/reports/attendance/:event_id", (e) => {
  const eventId = e.request.pathValue("event_id");
  const authRecord = e.auth;
  const format = e.request.url.query().get("format") || "json"; // json, csv

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const event = $app.findRecordById("events", eventId);

    // Verify permissions
    if (!event.get("organizers").includes(authRecord.id) && authRecord.get("role") !== "admin") {
      throw new ForbiddenError("Not authorized to view reports");
    }

    // Get all RSVPs
    const rsvps = $app.findAllRecords("rsvps", {
      filter: `event = "${eventId}"`
    });

    // Get all check-ins
    const checkins = $app.findAllRecords("checkins", {
      filter: `event = "${eventId}"`
    });

    const checkinMap = {};
    checkins.forEach(checkin => {
      checkinMap[checkin.get("rsvp")] = checkin;
    });

    const attendanceData = rsvps.map(rsvp => {
      const user = $app.findRecordById("users", rsvp.get("user"));
      const checkin = checkinMap[rsvp.id];

      return {
        user_name: user.get("name"),
        user_email: user.email(),
        user_mobile: user.get("mobile"),
        student_id: user.get("student_id") || "N/A",
        department: user.get("department") || "N/A",
        rsvp_status: rsvp.get("status"),
        payment_status: rsvp.get("payment_status") || "N/A",
        registered_at: rsvp.created,
        checked_in: !!checkin,
        check_in_time: checkin ? checkin.get("check_in_time") : null,
        check_in_method: checkin ? checkin.get("check_in_method") : null
      };
    });

    const stats = {
      total_rsvps: rsvps.length,
      confirmed_rsvps: rsvps.filter(r => r.get("status") === "confirmed").length,
      waitlist: rsvps.filter(r => r.get("status") === "waitlist").length,
      cancelled: rsvps.filter(r => r.get("status") === "cancelled").length,
      total_checked_in: checkins.length,
      attendance_rate: rsvps.length > 0 ? ((checkins.length / rsvps.length) * 100).toFixed(2) + "%" : "0%",
      by_check_in_method: {
        qr_scan: checkins.filter(c => c.get("check_in_method") === "qr_scan").length,
        manual: checkins.filter(c => c.get("check_in_method") === "manual").length,
        bulk: checkins.filter(c => c.get("check_in_method") === "bulk").length
      }
    };

    if (format === "csv") {
      const headers = [
        "Name", "Email", "Mobile", "Student ID", "Department",
        "RSVP Status", "Payment", "Registered At", "Checked In",
        "Check-in Time", "Check-in Method"
      ];

      let csv = headers.join(",") + "\n";
      attendanceData.forEach(row => {
        csv += [
          `"${row.user_name}"`,
          row.user_email,
          row.user_mobile,
          row.student_id,
          `"${row.department}"`,
          row.rsvp_status,
          row.payment_status,
          row.registered_at,
          row.checked_in ? "Yes" : "No",
          row.check_in_time || "",
          row.check_in_method || ""
        ].join(",") + "\n";
      });

      e.response.header().set("Content-Type", "text/csv");
      e.response.header().set("Content-Disposition", `attachment; filename="attendance_${event.get("slug")}_${Date.now()}.csv"`);
      return e.string(200, csv);
    }

    return e.json(200, {
      event: {
        id: event.id,
        title: event.get("title"),
        date: event.get("event_date"),
        venue: event.get("venue")
      },
      statistics: stats,
      attendance_data: attendanceData
    });

  } catch (err) {
    throw new BadRequestError("Error generating attendance report: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Campus-wide analytics
routerAdd("GET", "/api/admin/reports/campus-analytics", (e) => {
  const authRecord = e.auth;

  if (!authRecord || authRecord.get("role") !== "admin") {
    throw new ForbiddenError("Admin access required");
  }

  const campusId = e.request.url.query().get("campus_id");
  const startDate = e.request.url.query().get("start_date") || "1970-01-01";
  const endDate = e.request.url.query().get("end_date") || "2099-12-31";

  try {
    let eventsFilter = `event_date >= "${startDate}" && event_date <= "${endDate}"`;
    if (campusId) {
      eventsFilter += ` && campus = "${campusId}"`;
    }

    const events = $app.findAllRecords("events", {
      filter: eventsFilter
    });

    const eventIds = events.map(e => e.id);
    let rsvpsFilter = eventIds.map(id => `event = "${id}"`).join(" || ");
    if (!rsvpsFilter) rsvpsFilter = "id = ''"; // Empty filter

    const rsvps = $app.findAllRecords("rsvps", {
      filter: rsvpsFilter
    });

    const checkins = $app.findAllRecords("checkins", {
      filter: rsvpsFilter.replace(/event/g, "event")
    });

    // Category breakdown
    const categoryStats = {};
    events.forEach(event => {
      const category = event.get("category");
      if (!categoryStats[category]) {
        categoryStats[category] = {
          total_events: 0,
          total_rsvps: 0,
          total_checkins: 0
        };
      }
      categoryStats[category].total_events++;

      const eventRsvps = rsvps.filter(r => r.get("event") === event.id);
      const eventCheckins = checkins.filter(c => c.get("event") === event.id);

      categoryStats[category].total_rsvps += eventRsvps.length;
      categoryStats[category].total_checkins += eventCheckins.length;
    });

    // Monthly trend
    const monthlyStats = {};
    events.forEach(event => {
      const date = new Date(event.get("event_date"));
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyStats[monthKey]) {
        monthlyStats[monthKey] = {
          events: 0,
          rsvps: 0,
          checkins: 0
        };
      }

      monthlyStats[monthKey].events++;
      monthlyStats[monthKey].rsvps += rsvps.filter(r => r.get("event") === event.id).length;
      monthlyStats[monthKey].checkins += checkins.filter(c => c.get("event") === event.id).length;
    });

    const analytics = {
      period: { start: startDate, end: endDate },
      overall: {
        total_events: events.length,
        total_rsvps: rsvps.length,
        total_checkins: checkins.length,
        average_attendance_rate: rsvps.length > 0 ?
          ((checkins.length / rsvps.length) * 100).toFixed(2) + "%" : "0%",
        events_by_status: {
          draft: events.filter(e => e.get("status") === "draft").length,
          published: events.filter(e => e.get("status") === "published").length,
          ongoing: events.filter(e => e.get("status") === "ongoing").length,
          completed: events.filter(e => e.get("status") === "completed").length,
          cancelled: events.filter(e => e.get("status") === "cancelled").length
        }
      },
      by_category: categoryStats,
      monthly_trend: monthlyStats
    };

    return e.json(200, analytics);

  } catch (err) {
    throw new BadRequestError("Error generating campus analytics: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: User engagement report
routerAdd("GET", "/api/admin/reports/user-engagement", (e) => {
  const authRecord = e.auth;

  if (!authRecord || authRecord.get("role") !== "admin") {
    throw new ForbiddenError("Admin access required");
  }

  const campusId = e.request.url.query().get("campus_id");

  try {
    let usersFilter = "";
    if (campusId) {
      usersFilter = `campus = "${campusId}"`;
    }

    const users = $app.findAllRecords("users", {
      filter: usersFilter
    });

    const engagementData = users.map(user => {
      const userRsvps = $app.findAllRecords("rsvps", {
        filter: `user = "${user.id}"`
      });

      const userCheckins = $app.findAllRecords("checkins", {
        filter: `user = "${user.id}"`
      });

      return {
        user_id: user.id,
        name: user.get("name"),
        email: user.email(),
        role: user.get("role"),
        total_rsvps: userRsvps.length,
        total_attended: userCheckins.length,
        attendance_rate: userRsvps.length > 0 ?
          ((userCheckins.length / userRsvps.length) * 100).toFixed(2) + "%" : "0%",
        last_login: user.get("last_login")
      };
    });

    // Sort by engagement (total RSVPs)
    engagementData.sort((a, b) => b.total_rsvps - a.total_rsvps);

    const summary = {
      total_users: users.length,
      active_users: engagementData.filter(u => u.total_rsvps > 0).length,
      average_rsvps_per_user: (engagementData.reduce((sum, u) => sum + u.total_rsvps, 0) / users.length).toFixed(2),
      top_engaged_users: engagementData.slice(0, 10)
    };

    return e.json(200, {
      summary: summary,
      user_engagement: engagementData
    });

  } catch (err) {
    throw new BadRequestError("Error generating user engagement report: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Export all data for backup
routerAdd("GET", "/api/admin/backup/export", (e) => {
  const authRecord = e.auth;

  if (!authRecord || authRecord.get("role") !== "admin") {
    throw new ForbiddenError("Admin access required");
  }

  try {
    const backup = {
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      data: {}
    };

    // Export all collections
    const collections = ["campuses", "events", "rsvps", "checkins", "notifications"];

    collections.forEach(collectionName => {
      try {
        const records = $app.findAllRecords(collectionName, {});
        backup.data[collectionName] = records.map(r => r.export());
      } catch (err) {
        console.error(`Failed to export ${collectionName}:`, err);
      }
    });

    e.response.header().set("Content-Type", "application/json");
    e.response.header().set("Content-Disposition", `attachment; filename="campussync_backup_${Date.now()}.json"`);

    return e.json(200, backup);

  } catch (err) {
    throw new BadRequestError("Backup export failed: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Dashboard summary
routerAdd("GET", "/api/admin/dashboard", (e) => {
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    let stats = {};

    if (authRecord.get("role") === "admin") {
      // Admin dashboard
      stats = {
        total_campuses: $app.findAllRecords("campuses", {}).length,
        total_users: $app.findAllRecords("users", {}).length,
        total_events: $app.findAllRecords("events", {}).length,
        total_rsvps: $app.findAllRecords("rsvps", {}).length,
        total_checkins: $app.findAllRecords("checkins", {}).length,
        recent_events: $app.findAllRecords("events", {
          sort: "-created",
          limit: 5
        }).map(e => ({
          id: e.id,
          title: e.get("title"),
          date: e.get("event_date"),
          status: e.get("status")
        }))
      };

    } else if (authRecord.get("role") === "organizer") {
      // Organizer dashboard
      const myEvents = $app.findAllRecords("events", {
        filter: `organizers.id ?= "${authRecord.id}"`
      });

      const eventIds = myEvents.map(e => e.id);
      let rsvpsFilter = eventIds.map(id => `event = "${id}"`).join(" || ");
      if (!rsvpsFilter) rsvpsFilter = "id = ''";

      stats = {
        my_events: myEvents.length,
        total_rsvps: $app.findAllRecords("rsvps", { filter: rsvpsFilter }).length,
        total_checkins: $app.findAllRecords("checkins", { filter: rsvpsFilter }).length,
        upcoming_events: myEvents.filter(e =>
          new Date(e.get("event_date")) > new Date() && e.get("status") === "published"
        ).length,
        recent_events: myEvents.slice(0, 5).map(e => ({
          id: e.id,
          title: e.get("title"),
          date: e.get("event_date"),
          status: e.get("status")
        }))
      };

    } else {
      // Student dashboard
      const myRsvps = $app.findAllRecords("rsvps", {
        filter: `user = "${authRecord.id}"`
      });

      const myCheckins = $app.findAllRecords("checkins", {
        filter: `user = "${authRecord.id}"`
      });

      stats = {
        my_rsvps: myRsvps.length,
        my_checkins: myCheckins.length,
        upcoming_events: myRsvps.filter(rsvp => {
          const event = $app.findRecordById("events", rsvp.get("event"));
          return new Date(event.get("event_date")) > new Date();
        }).length
      };
    }

    return e.json(200, stats);

  } catch (err) {
    throw new BadRequestError("Error fetching dashboard: " + err.message);
  }
}, $apis.requireAuth());

console.log("✅ Admin reports and dashboard hooks loaded");
