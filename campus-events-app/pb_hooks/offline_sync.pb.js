/// <reference path="../pb_data/types.d.ts" />

/**
 * Offline Sync Management
 * Handles offline-first data synchronization for low connectivity environments
 */

// Custom endpoint: Get sync data for user
routerAdd("GET", "/api/sync/data", (e) => {
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  const lastSyncTime = e.request.url.query().get("last_sync") || "1970-01-01 00:00:00";
  const deviceId = e.request.url.query().get("device_id") || "unknown";

  try {
    const syncData = {
      timestamp: new Date().toISOString(),
      user: {
        id: authRecord.id,
        name: authRecord.get("name"),
        mobile: authRecord.get("mobile"),
        role: authRecord.get("role"),
        campus: authRecord.get("campus")
      },
      collections: {}
    };

    // Get user's campus for filtering
    const campusId = authRecord.get("campus");

    // Sync events - campus events or events user RSVP'd to
    let eventsFilter = `updated >= "${lastSyncTime}" && status = "published"`;
    if (campusId) {
      eventsFilter += ` && campus = "${campusId}"`;
    }

    const events = $app.findAllRecords("events", {
      filter: eventsFilter,
      sort: "-updated"
    });

    syncData.collections.events = events.map((event) => ({
      id: event.id,
      title: event.get("title"),
      slug: event.get("slug"),
      description: event.get("description"),
      short_description: event.get("short_description"),
      campus: event.get("campus"),
      organizers: event.get("organizers"),
      event_date: event.get("event_date"),
      start_time: event.get("start_time"),
      end_time: event.get("end_time"),
      venue: event.get("venue"),
      category: event.get("category"),
      max_attendees: event.get("max_attendees"),
      rsvp_enabled: event.get("rsvp_enabled"),
      status: event.get("status"),
      created: event.created,
      updated: event.updated
    }));

    // Sync user's RSVPs
    const rsvps = $app.findAllRecords("rsvps", {
      filter: `user = "${authRecord.id}" && updated >= "${lastSyncTime}"`
    });

    syncData.collections.rsvps = rsvps.map((rsvp) => ({
      id: rsvp.id,
      event: rsvp.get("event"),
      qr_code: rsvp.get("qr_code"),
      status: rsvp.get("status"),
      payment_status: rsvp.get("payment_status"),
      created: rsvp.created,
      updated: rsvp.updated
    }));

    // Sync user's check-ins
    const checkins = $app.findAllRecords("checkins", {
      filter: `user = "${authRecord.id}" && updated >= "${lastSyncTime}"`
    });

    syncData.collections.checkins = checkins.map((checkin) => ({
      id: checkin.id,
      rsvp: checkin.get("rsvp"),
      event: checkin.get("event"),
      check_in_time: checkin.get("check_in_time"),
      check_in_method: checkin.get("check_in_method"),
      created: checkin.created
    }));

    // Sync user's notifications
    const notifications = $app.findAllRecords("notifications", {
      filter: `recipient = "${authRecord.id}" && updated >= "${lastSyncTime}"`
    });

    syncData.collections.notifications = notifications.map((notif) => ({
      id: notif.id,
      type: notif.get("type"),
      title: notif.get("title"),
      message: notif.get("message"),
      read: notif.get("read"),
      event: notif.get("event"),
      created: notif.created
    }));

    // If user is organizer, sync their events' data
    if (authRecord.get("role") === "organizer" || authRecord.get("role") === "admin") {
      const organizerEvents = $app.findAllRecords("events", {
        filter: `organizers.id ?= "${authRecord.id}"`
      });

      syncData.collections.organizer_events = organizerEvents.map((event) => event.id);

      // Get RSVPs and check-ins for organizer's events
      const eventIds = organizerEvents.map(e => e.id);
      if (eventIds.length > 0) {
        const eventIdsFilter = eventIds.map(id => `event = "${id}"`).join(" || ");

        const eventRsvps = $app.findAllRecords("rsvps", {
          filter: eventIdsFilter
        });

        const eventCheckins = $app.findAllRecords("checkins", {
          filter: eventIdsFilter
        });

        syncData.collections.event_rsvps = eventRsvps.map((rsvp) => ({
          id: rsvp.id,
          event: rsvp.get("event"),
          user: rsvp.get("user"),
          qr_code: rsvp.get("qr_code"),
          status: rsvp.get("status"),
          created: rsvp.created
        }));

        syncData.collections.event_checkins = eventCheckins.map((checkin) => ({
          id: checkin.id,
          rsvp: checkin.get("rsvp"),
          event: checkin.get("event"),
          user: checkin.get("user"),
          check_in_time: checkin.get("check_in_time"),
          check_in_method: checkin.get("check_in_method")
        }));
      }
    }

    // Log sync
    const syncLog = new Record($app.findCollectionByNameOrId("sync_logs"));
    syncLog.set("user", authRecord.id);
    syncLog.set("device_id", deviceId);
    syncLog.set("sync_type", lastSyncTime === "1970-01-01 00:00:00" ? "full" : "incremental");
    syncLog.set("collections_synced", Object.keys(syncData.collections));
    syncLog.set("records_count",
      (syncData.collections.events?.length || 0) +
      (syncData.collections.rsvps?.length || 0) +
      (syncData.collections.checkins?.length || 0) +
      (syncData.collections.notifications?.length || 0)
    );
    syncLog.set("status", "success");

    $app.save(syncLog);

    return e.json(200, syncData);

  } catch (err) {
    // Log failed sync
    try {
      const syncLog = new Record($app.findCollectionByNameOrId("sync_logs"));
      syncLog.set("user", authRecord.id);
      syncLog.set("device_id", deviceId);
      syncLog.set("sync_type", "failed");
      syncLog.set("collections_synced", []);
      syncLog.set("records_count", 0);
      syncLog.set("status", "failed");
      syncLog.set("error_log", err.message);
      $app.save(syncLog);
    } catch (e) {}

    throw new BadRequestError("Sync failed: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Push offline queue to server
routerAdd("POST", "/api/sync/push", (e) => {
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  const data = $apis.requestInfo(e).data;
  const offlineQueue = data.offline_queue || [];
  const deviceId = data.device_id || "unknown";

  try {
    const results = {
      total: offlineQueue.length,
      successful: [],
      failed: []
    };

    offlineQueue.forEach((item, index) => {
      try {
        const { collection, action, record_data, local_id } = item;

        if (action === "create") {
          // Create new record
          const newRecord = new Record($app.findCollectionByNameOrId(collection));

          Object.keys(record_data).forEach((key) => {
            if (key !== "id" && key !== "created" && key !== "updated") {
              newRecord.set(key, record_data[key]);
            }
          });

          $app.save(newRecord);

          results.successful.push({
            local_id: local_id,
            server_id: newRecord.id,
            collection: collection,
            action: action
          });

        } else if (action === "update") {
          // Update existing record
          const existingRecord = $app.findRecordById(collection, record_data.id);

          Object.keys(record_data).forEach((key) => {
            if (key !== "id" && key !== "created" && key !== "updated") {
              existingRecord.set(key, record_data[key]);
            }
          });

          $app.save(existingRecord);

          results.successful.push({
            local_id: local_id,
            server_id: existingRecord.id,
            collection: collection,
            action: action
          });

        } else if (action === "delete") {
          // Delete record
          const recordToDelete = $app.findRecordById(collection, record_data.id);
          $app.delete(recordToDelete);

          results.successful.push({
            local_id: local_id,
            server_id: record_data.id,
            collection: collection,
            action: action
          });
        }

      } catch (err) {
        results.failed.push({
          local_id: item.local_id,
          collection: item.collection,
          action: item.action,
          error: err.message
        });
      }
    });

    // Log sync
    const syncLog = new Record($app.findCollectionByNameOrId("sync_logs"));
    syncLog.set("user", authRecord.id);
    syncLog.set("device_id", deviceId);
    syncLog.set("sync_type", "offline_queue");
    syncLog.set("collections_synced", [...new Set(offlineQueue.map(i => i.collection))]);
    syncLog.set("records_count", results.successful.length);
    syncLog.set("status", results.failed.length === 0 ? "success" : "partial");
    if (results.failed.length > 0) {
      syncLog.set("error_log", JSON.stringify(results.failed));
    }

    $app.save(syncLog);

    return e.json(200, {
      success: true,
      message: `Processed ${results.successful.length} of ${results.total} offline actions`,
      results: results
    });

  } catch (err) {
    throw new BadRequestError("Offline queue push failed: " + err.message);
  }
}, $apis.requireAuth());

// Custom endpoint: Check server connectivity (lightweight ping)
routerAdd("GET", "/api/sync/ping", (e) => {
  return e.json(200, {
    online: true,
    timestamp: new Date().toISOString(),
    server: "CampusSync v1.0.0"
  });
});

// Custom endpoint: Get sync statistics for user
routerAdd("GET", "/api/sync/stats", (e) => {
  const authRecord = e.auth;

  if (!authRecord) {
    throw new ForbiddenError("Authentication required");
  }

  try {
    const syncLogs = $app.findAllRecords("sync_logs", {
      filter: `user = "${authRecord.id}"`,
      sort: "-created"
    });

    const stats = {
      total_syncs: syncLogs.length,
      last_sync: syncLogs.length > 0 ? syncLogs[0].created : null,
      successful_syncs: syncLogs.filter(log => log.get("status") === "success").length,
      failed_syncs: syncLogs.filter(log => log.get("status") === "failed").length,
      total_records_synced: syncLogs.reduce((sum, log) => sum + log.get("records_count"), 0),
      recent_syncs: syncLogs.slice(0, 10).map(log => ({
        type: log.get("sync_type"),
        status: log.get("status"),
        records_count: log.get("records_count"),
        timestamp: log.created
      }))
    };

    return e.json(200, stats);

  } catch (err) {
    throw new BadRequestError("Error fetching sync stats: " + err.message);
  }
}, $apis.requireAuth());

// Realtime subscription endpoint for live updates
onRealtimeConnectRequest((e) => {
  // Allow authenticated users to subscribe to realtime updates
  if (e.auth) {
    console.log(`👤 User ${e.auth.get("name")} connected to realtime`);
  }
});

onRealtimeDisconnectRequest((e) => {
  if (e.auth) {
    console.log(`👤 User ${e.auth.get("name")} disconnected from realtime`);
  }
});

console.log("✅ Offline sync management hooks loaded");
