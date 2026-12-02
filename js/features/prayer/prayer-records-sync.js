
/* =====================================================
   SUKOON — PRAYER RECORDS SYNC
   Connects Prayer Dashboard timings to Prayer Records
===================================================== */

(() => {
  "use strict";

  const CACHE_KEY = "sukoon_prayer_dashboard_cache";
  const SYNC_INTERVAL = 15000;

  let lastSyncedSignature = "";

  function getStorage() {
    return window.SukoonStorage || null;
  }

  function readDashboardCache() {
    try {
      const storage = getStorage();

      if (!storage) return null;

      return storage.get(CACHE_KEY, null);
    } catch (error) {
      console.error("SUKOON Prayer Sync: Cache read error", error);
      return null;
    }
  }

  function getRecordsEngine() {
    return window.SukoonPrayerRecords || null;
  }

  function getLocalDate(timezone) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const result = {};

    parts.forEach(part => {
      if (part.type !== "literal") {
        result[part.type] = part.value;
      }
    });

    return `${result.year}-${result.month}-${result.day}`;
  }

  function getTomorrow(dateText, records) {
    return records.shiftDate(dateText, 1);
  }

  function createSignature(cache) {
    return JSON.stringify({
      date: cache.date,
      today: cache.today,
      tomorrow: cache.tomorrow,
      latitude: cache.locationLatitude,
      longitude: cache.locationLongitude
    });
  }

  function syncPrayerTimings() {
    const records = getRecordsEngine();

    if (!records) {
      return false;
    }

    const cache = readDashboardCache();

    if (!cache || !cache.today || !cache.tomorrow) {
      return false;
    }

    const location = getStorage()?.get("location", null);

    const timezone = location?.timezone || "Asia/Karachi";
    const currentDate = getLocalDate(timezone);

    // Do not use outdated timings after a date change.
    if (cache.date !== currentDate) {
      return false;
    }

    const signature = createSignature(cache);

    if (signature === lastSyncedSignature) {
      records.reconcileExpiredPrayers();
      return true;
    }

    const tomorrowDate = getTomorrow(currentDate, records);
    const dayAfterTomorrow = getTomorrow(tomorrowDate, records);

    // Save today's prayer times and today's expiry times.
    records.registerDayTimings(
      currentDate,
      cache.today,
      cache.tomorrow
    );

    // Save tomorrow's timings too.
    // Its Isha expiry will be completed when the next day's
    // timings become available from the dashboard.
    records.registerDayTimings(
      tomorrowDate,
      cache.tomorrow,
      null
    );

    records.reconcileExpiredPrayers();

    lastSyncedSignature = signature;

    window.dispatchEvent(
      new CustomEvent("sukoon:prayer-timings-synced", {
        detail: {
          date: currentDate,
          tomorrow: tomorrowDate,
          dayAfterTomorrow
        }
      })
    );

    console.info(
      "SUKOON: Prayer timings connected to prayer records."
    );

    return true;
  }

  function startSync() {
    syncPrayerTimings();

    window.setInterval(() => {
      syncPrayerTimings();
    }, SYNC_INTERVAL);
  }

  // Wait until the dashboard and record engine are loaded.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startSync, {
      once: true
    });
  } else {
    startSync();
  }

  // Recheck after location changes.
  window.addEventListener("sukoon:locationChanged", () => {
    lastSyncedSignature = "";
    syncPrayerTimings();
  });

  // Allow other app modules to request a sync.
  window.SukoonPrayerSync = {
    sync: syncPrayerTimings
  };

})();
