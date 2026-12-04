
/* =========================================================
   SUKOON — PRAYER RECORDS ENGINE
   Version 4 — User-confirmed prayer status system
   Preserves the existing storage key and legacy records.
========================================================= */
(() => {
  "use strict";

  const STORAGE_KEY = "prayer_records_v1";
  const PRAYERS = [
    { key: "fajr", name: "فجر" },
    { key: "dhuhr", name: "ظہر" },
    { key: "asr", name: "عصر" },
    { key: "maghrib", name: "مغرب" },
    { key: "isha", name: "عشاء" }
  ];
  const KEYS = PRAYERS.map(item => item.key);
  const COMPLETED_STATUSES = ["ada", "qaza"];
  const SELECTABLE_STATUSES = ["ada", "qaza", "not_prayed"];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function emptyDatabase() {
    return {
      version: 4,
      days: {},
      qaza: [],
      updatedAt: null
    };
  }

  function getSavedValue() {
    try {
      if (window.SukoonStorage) {
        return window.SukoonStorage.get(STORAGE_KEY, null);
      }
      return JSON.parse(
        localStorage.getItem("sukoon_" + STORAGE_KEY) || "null"
      );
    } catch (error) {
      console.error("SUKOON records read error:", error);
      return null;
    }
  }

  function createPrayerRecord() {
    return {
      status: "pending",
      performedAt: null,
      missedAt: null,
      updatedAt: null
    };
  }

  function createDay(date) {
    const prayers = {};
    PRAYERS.forEach(prayer => {
      prayers[prayer.key] = createPrayerRecord();
    });

    return {
      date,
      prayers,
      timings: null,
      createdAt: new Date().toISOString()
    };
  }

  function migrateLegacyDayStatus(db, shouldMigrateLegacy) {
    Object.entries(db.days).forEach(([date, day]) => {
      if (!day || typeof day !== "object") {
        db.days[date] = createDay(date);
        return;
      }

      if (!day.prayers || typeof day.prayers !== "object") {
        day.prayers = {};
      }

      PRAYERS.forEach(prayer => {
        let record = day.prayers[prayer.key];

        if (!record || typeof record !== "object") {
          record = createPrayerRecord();
          day.prayers[prayer.key] = record;
        }

        if (!record.status) record.status = "pending";

        /*
          Old version stored "qaza" for both:
          - a missed/unpaid prayer
          - a qaza prayer that had been paid.
          Resolve it using old qaza history without deleting history.
        */
        if (shouldMigrateLegacy && record.status === "qaza") {
          const legacy = db.qaza.find(item =>
            item &&
            item.originalDate === date &&
            item.prayer === prayer.key
          );

          if (legacy?.status === "paid") {
            record.status = "qaza";
          } else if (legacy?.status === "corrected_to_ada") {
            record.status = "ada";
          } else {
            record.status = "unmarked";
          }

          if (!record.performedAt && legacy?.paidAt) {
            record.performedAt = legacy.paidAt;
          }
        }

        if (!["pending", "unmarked", "not_prayed", "ada", "qaza"].includes(record.status)) {
          record.status = "pending";
        }

        if (record.performedAt === undefined) record.performedAt = null;
        if (record.missedAt === undefined) record.missedAt = null;
        if (record.updatedAt === undefined) record.updatedAt = null;
      });
    });
  }

  function readDatabase() {
    const saved = getSavedValue();
    if (!saved || typeof saved !== "object") return emptyDatabase();

    const previousVersion = Number(saved.version || 1);
    const db = {
      ...saved,
      version: 4,
      days: saved.days && typeof saved.days === "object" ? saved.days : {},
      qaza: Array.isArray(saved.qaza) ? saved.qaza : []
    };

    db.qaza.forEach(item => {
      if (!item || typeof item !== "object") return;
      if (!item.status) item.status = "outstanding";
      if (!item.id && item.originalDate && item.prayer) {
        item.id = `${item.originalDate}_${item.prayer}`;
      }
    });

    migrateLegacyDayStatus(db, previousVersion < 4);
    return db;
  }

  let database = readDatabase();

  function saveDatabase() {
    database.version = 4;
    database.updatedAt = new Date().toISOString();

    try {
      if (window.SukoonStorage) {
        return window.SukoonStorage.set(STORAGE_KEY, database);
      }

      localStorage.setItem(
        "sukoon_" + STORAGE_KEY,
        JSON.stringify(database)
      );
      return true;
    } catch (error) {
      console.error("SUKOON records save error:", error);
      return false;
    }
  }

  function mutate(callback) {
    const previous = clone(database);

    try {
      const result = callback();
      if (result === false || result === null) {
        database = previous;
        return false;
      }

      if (!saveDatabase()) {
        database = previous;
        return false;
      }

      window.dispatchEvent(new CustomEvent(
        "sukoon:prayer-records-updated",
        { detail: { updatedAt: database.updatedAt } }
      ));

      return result === undefined ? true : result;
    } catch (error) {
      database = previous;
      console.error("SUKOON records mutation error:", error);
      return false;
    }
  }

  function timezone() {
    try {
      return window.SukoonStorage?.get("location", null)?.timezone
        || "Asia/Karachi";
    } catch {
      return "Asia/Karachi";
    }
  }

  function todayDate() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone(),
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const result = {};
    parts.forEach(part => {
      if (part.type !== "literal") result[part.type] = part.value;
    });
    return `${result.year}-${result.month}-${result.day}`;
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
  }

  function shiftDate(value, amount) {
    if (!validDate(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + amount));
    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      String(date.getUTCDate()).padStart(2, "0")
    ].join("-");
  }

  function cleanTime(value) {
    return String(value || "")
      .replace(/\s*\([^)]*\)/g, "")
      .trim()
      .slice(0, 5);
  }

  function zonedDateTime(dateText, timeText) {
    if (!validDate(dateText) || !timeText) return null;

    const [year, month, day] = dateText.split("-").map(Number);
    const [hour, minute] = cleanTime(timeText).split(":").map(Number);

    if (
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      hour < 0 || hour > 23 ||
      minute < 0 || minute > 59
    ) return null;

    const target = Date.UTC(year, month - 1, day, hour, minute, 0);
    let guess = target;

    try {
      for (let index = 0; index < 4; index++) {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: timezone(),
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23"
        }).formatToParts(new Date(guess));

        const result = {};
        parts.forEach(part => {
          if (part.type !== "literal") result[part.type] = Number(part.value);
        });

        guess += target - Date.UTC(
          result.year,
          result.month - 1,
          result.day,
          result.hour,
          result.minute,
          result.second
        );
      }
      return new Date(guess);
    } catch (error) {
      console.error("SUKOON timezone conversion error:", error);
      return null;
    }
  }

  function ensureDay(date) {
    if (!database.days[date]) database.days[date] = createDay(date);
    const day = database.days[date];

    if (!day.prayers) day.prayers = {};
    PRAYERS.forEach(prayer => {
      if (!day.prayers[prayer.key]) {
        day.prayers[prayer.key] = createPrayerRecord();
      }
    });
    return day;
  }

  function getExpiryDate(date, key) {
    const expiry = database.days[date]?.timings?.expiryAt?.[key];
    if (!expiry) return null;
    const parsed = new Date(expiry);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  function isPrayerExpired(date, key, now = new Date()) {
    // Every prayer window on a previous local calendar day has ended.
    // Today's prayer requires its stored, prayer-specific expiry time.
    if (validDate(date) && date < todayDate()) return true;

    const expiry = getExpiryDate(date, key);
    return Boolean(expiry && now.getTime() >= expiry.getTime());
  }

  function registerDayTimings(date, timings, nextDayTimings = null) {
    if (!validDate(date) || !timings) return false;

    return mutate(() => {
      const expiryTimes = {
        fajr: timings.Sunrise,
        dhuhr: timings.Asr,
        asr: timings.Maghrib,
        maghrib: timings.Isha,
        isha: nextDayTimings?.Fajr || null
      };

      const expiryAt = {};
      Object.entries(expiryTimes).forEach(([key, time]) => {
        if (!time) return;
        const expiryDate = key === "isha" ? shiftDate(date, 1) : date;
        const parsed = zonedDateTime(expiryDate, time);
        if (parsed && !Number.isNaN(parsed.getTime())) {
          expiryAt[key] = parsed.toISOString();
        }
      });

      ensureDay(date).timings = {
        savedAt: new Date().toISOString(),
        prayerTimes: {
          Fajr: timings.Fajr || null,
          Sunrise: timings.Sunrise || null,
          Dhuhr: timings.Dhuhr || null,
          Asr: timings.Asr || null,
          Maghrib: timings.Maghrib || null,
          Isha: timings.Isha || null
        },
        expiryAt
      };
      return true;
    });
  }

  /*
    When a prayer's window ends, it becomes UNMARKED.
    The app does not decide that it was qaza and does not create
    an automatic qaza entry. The user chooses the actual record.
  */
  function reconcileExpiredPrayers(now = new Date()) {
    const due = [];

    Object.entries(database.days).forEach(([date, day]) => {
      PRAYERS.forEach(prayer => {
        const record = day?.prayers?.[prayer.key];
        if (!record || record.status !== "pending") return;
        if (isPrayerExpired(date, prayer.key, now)) {
          due.push({ date, key: prayer.key });
        }
      });
    });

    if (!due.length) return false;

    return mutate(() => {
      due.forEach(({ date, key }) => {
        const record = ensureDay(date).prayers[key];
        if (record.status === "pending" && isPrayerExpired(date, key, now)) {
          record.status = "unmarked";
          record.missedAt = getExpiryDate(date, key)?.toISOString() || null;
          record.updatedAt = now.toISOString();
        }
      });
      return true;
    });
  }

  function updateLegacyQazaHistory(date, key, status, when) {
    const item = database.qaza.find(entry =>
      entry && entry.originalDate === date && entry.prayer === key
    );
    if (!item) return;

    if (status === "ada") {
      const previousStatus = item.status;
      item.status = "corrected_to_ada";
      item.correctedFromStatus = previousStatus === "paid" ? "paid" : "outstanding";
      item.correctedAt = when.toISOString();
    } else if (status === "qaza") {
      item.status = "paid";
      item.paidAt = when.toISOString();
      item.correctedAt = null;
      item.correctedFromStatus = null;
    } else {
      item.status = "outstanding";
      item.paidAt = null;
      item.correctedAt = null;
      item.correctedFromStatus = null;
    }
  }

  function setPrayerStatus(date, key, status, performedAt = new Date()) {
    if (
      !validDate(date) ||
      !KEYS.includes(key) ||
      !SELECTABLE_STATUSES.includes(status)
    ) return false;

    const when = new Date(performedAt);
    if (
      Number.isNaN(when.getTime()) ||
      when > new Date() ||
      date > todayDate()
    ) return false;

    if (
      (status === "qaza" || status === "not_prayed") &&
      !isPrayerExpired(date, key)
    ) return false;

    return mutate(() => {
      const record = ensureDay(date).prayers[key];
      record.status = status;
      record.performedAt = COMPLETED_STATUSES.includes(status)
        ? when.toISOString()
        : null;
      record.updatedAt = new Date().toISOString();

      if (status === "not_prayed") {
        record.missedAt = getExpiryDate(date, key)?.toISOString() || null;
      } else {
        record.missedAt = null;
      }

      updateLegacyQazaHistory(date, key, status, when);
      return true;
    });
  }

  function markPrayerAda(date, key, performedAt = new Date()) {
    return setPrayerStatus(date, key, "ada", performedAt);
  }

  function markPrayerQaza(date, key, performedAt = new Date()) {
    return setPrayerStatus(date, key, "qaza", performedAt);
  }

  function markPrayerNotPrayed(date, key) {
    return setPrayerStatus(date, key, "not_prayed", new Date());
  }

  function unmarkPrayer(date, key) {
    if (!validDate(date) || !KEYS.includes(key)) return false;

    return mutate(() => {
      const record = ensureDay(date).prayers[key];
      const expired = isPrayerExpired(date, key);
      record.status = expired ? "unmarked" : "pending";
      record.performedAt = null;
      record.missedAt = expired
        ? getExpiryDate(date, key)?.toISOString() || null
        : null;
      record.updatedAt = new Date().toISOString();

      const legacy = database.qaza.find(item =>
        item && item.originalDate === date && item.prayer === key
      );
      if (legacy) {
        legacy.status = "outstanding";
        legacy.paidAt = null;
        legacy.correctedAt = null;
        legacy.correctedFromStatus = null;
      }
      return true;
    });
  }

  // Compatibility aliases for the previous tracker during the staged update.
  function unmarkPrayerAda(date, key) {
    const record = database.days[date]?.prayers?.[key];
    if (!record || !COMPLETED_STATUSES.includes(record.status)) return false;
    return unmarkPrayer(date, key);
  }

  function togglePrayerAda(date, key, performedAt = new Date()) {
    const record = database.days[date]?.prayers?.[key];
    return record && COMPLETED_STATUSES.includes(record.status)
      ? unmarkPrayer(date, key)
      : markPrayerAda(date, key, performedAt);
  }

  function getDay(date = todayDate()) {
    const source = database.days[date] || createDay(date);
    const day = clone(source);

    // Reflect expiry immediately even if the background sync has not run yet.
    PRAYERS.forEach(prayer => {
      const record = day.prayers?.[prayer.key];
      if (
        record?.status === "pending" &&
        isPrayerExpired(date, prayer.key)
      ) {
        record.status = "unmarked";
      }
    });

    return day;
  }

  function getDaySummary(date = todayDate()) {
    const day = getDay(date);
    const result = {
      date,
      ada: 0,
      qaza: 0,
      notPrayed: 0,
      unmarked: 0,
      pending: 0,
      completed: 0,
      complete: false,
      prayers: day.prayers
    };

    PRAYERS.forEach(prayer => {
      const status = day.prayers[prayer.key]?.status;
      if (status === "ada") result.ada++;
      else if (status === "qaza") result.qaza++;
      else if (status === "not_prayed") result.notPrayed++;
      else if (status === "unmarked") result.unmarked++;
      else result.pending++;
    });

    result.completed = result.ada + result.qaza;
    result.pending = 5 - result.completed;
    result.complete = result.completed === 5;
    return result;
  }

  function getPendingAlertCount(date = todayDate()) {
  const day = getDay(date);

  // صرف وہ نمازیں گنی جائیں جن کا ریکارڈ ابھی منتخب نہیں کیا گیا۔
  // "not_prayed" اب ریکارڈ شدہ انتخاب ہے، اس لیے الرٹ میں شامل نہیں۔
  return PRAYERS.filter(prayer => {
    const status = day.prayers[prayer.key]?.status;
    return status === "unmarked";
  }).length;
}

  function getQazaHistory(filter = "all") {
    return database.qaza
      .filter(item => filter === "all" || item.status === filter)
      .sort((a, b) => {
        const comparison = String(b.originalDate || "")
          .localeCompare(String(a.originalDate || ""));
        if (comparison !== 0) return comparison;
        return String(a.prayer || "").localeCompare(String(b.prayer || ""));
      })
      .map(item => clone(item));
  }

  function getQazaSummary() {
    const outstanding = database.qaza.filter(item => item.status === "outstanding").length;
    const paid = database.qaza.filter(item => item.status === "paid").length;
    const corrected = database.qaza.filter(item => item.status === "corrected_to_ada").length;

    return {
      total: database.qaza.length,
      outstanding,
      paid,
      corrected,
      completed: paid + corrected
    };
  }

  function getCompletedDates() {
    return Object.keys(database.days)
      .filter(date =>
        PRAYERS.every(prayer =>
          COMPLETED_STATUSES.includes(
            database.days[date].prayers?.[prayer.key]?.status
          )
        )
      )
      .sort();
  }

  function getStreak() {
    const completed = getCompletedDates();
    const today = todayDate();
    const set = new Set(completed);

    let longest = 0;
    let run = 0;
    completed.forEach((date, index) => {
      if (index && shiftDate(completed[index - 1], 1) !== date) run = 0;
      run++;
      longest = Math.max(longest, run);
    });

    let cursor = set.has(today) ? today : shiftDate(today, -1);
    let current = 0;
    while (set.has(cursor)) {
      current++;
      cursor = shiftDate(cursor, -1);
    }

    return {
      current,
      longest,
      totalCompletedDays: completed.length,
      completedDates: completed
    };
  }

  function getMonthSummary(year, month) {
    const prefix = `${year}-${String(month).padStart(2, "0")}`;
    const dates = Object.keys(database.days).filter(date => date.startsWith(prefix));

    const result = {
      year,
      month,
      recordedDays: dates.length,
      completeDays: 0,
      ada: 0,
      qaza: 0,
      pending: 0
    };

    dates.forEach(date => {
      const summary = getDaySummary(date);
      result.ada += summary.ada;
      result.qaza += summary.qaza;
      result.pending += summary.pending;
      if (summary.complete) result.completeDays++;
    });

    return result;
  }

  window.SukoonPrayerRecords = {
    prayers: PRAYERS,
    todayDate,
    shiftDate,
    registerDayTimings,
    reconcileExpiredPrayers,
    setPrayerStatus,
    markPrayerAda,
    markPrayerQaza,
    markPrayerNotPrayed,
    unmarkPrayer,
    unmarkPrayerAda,
    togglePrayerAda,
    getDay,
    getDaySummary,
    getPendingAlertCount,
    getQazaHistory,
    getQazaSummary,
    getStreak,
    getCompletedDates,
    getMonthSummary,

    // Legacy methods kept temporarily so old pages do not crash
    // while the new tracker and navigation are being installed.
    markQazaPaid(date, key, paidAt = new Date()) {
      const when = new Date(paidAt);
      if (Number.isNaN(when.getTime()) || when > new Date()) return false;
      const item = database.qaza.find(entry =>
        entry && entry.originalDate === date &&
        entry.prayer === key && entry.status === "outstanding"
      );
      if (!item) return false;

      return mutate(() => {
        item.status = "paid";
        item.paidAt = when.toISOString();
        return true;
      });
    },

    addManualQaza(date, key) {
      if (!validDate(date) || !KEYS.includes(key) || date > todayDate()) return false;
      const existing = database.qaza.find(item =>
        item && item.originalDate === date && item.prayer === key
      );
      if (existing) return false;

      return mutate(() => {
        const prayer = PRAYERS.find(item => item.key === key);
        database.qaza.push({
          id: `${date}_${key}`,
          prayer: key,
          prayerName: prayer.name,
          originalDate: date,
          status: "outstanding",
          reason: "manual_legacy",
          missedAt: new Date().toISOString(),
          paidAt: null,
          correctedAt: null,
          correctedFromStatus: null
        });
        return true;
      });
    },

    getLastTimingDate() {
      const dates = Object.keys(database.days)
        .filter(date => database.days[date]?.timings?.prayerTimes)
        .sort();
      return dates.at(-1) || null;
    },

    getRecordedDates() {
      return Object.keys(database.days).sort();
    },

    refresh() {
      database = readDatabase();
      return true;
    },

    exportData() {
      return clone(database);
    }
  };

  // Run migration and expiry reconciliation once at startup.
  saveDatabase();
  reconcileExpiredPrayers();

  window.setInterval(() => {
    reconcileExpiredPrayers();
  }, 60000);
})();
