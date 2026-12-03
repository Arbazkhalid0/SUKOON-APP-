
/* =========================================================
   SUKOON — UNIFIED PRAYER & QAZA RECORDS ENGINE
   Version 3
   Existing storage key preserved: prayer_records_v1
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

  const KEYS = PRAYERS.map(p => p.key);

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function emptyDatabase() {
    return {
      version: 3,
      days: {},
      qaza: [],
      updatedAt: null
    };
  }

  function readDatabase() {
    try {
      const saved = window.SukoonStorage
        ? window.SukoonStorage.get(STORAGE_KEY, null)
        : JSON.parse(localStorage.getItem("sukoon_" + STORAGE_KEY) || "null");

      if (!saved || typeof saved !== "object") {
        return emptyDatabase();
      }

      const db = {
        ...saved,
        version: 3,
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

      Object.entries(db.days).forEach(([date, day]) => {
        if (!day || typeof day !== "object") {
          db.days[date] = createDay(date);
          return;
        }

        if (!day.prayers || typeof day.prayers !== "object") {
          day.prayers = {};
        }

        PRAYERS.forEach(prayer => {
          if (!day.prayers[prayer.key]) {
            day.prayers[prayer.key] = {
              status: "pending",
              performedAt: null,
              missedAt: null
            };
          }
        });
      });

      return db;
    } catch (error) {
      console.error("SUKOON records read error:", error);
      return emptyDatabase();
    }
  }

  let database = readDatabase();

  function saveDatabase() {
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

  // Complete rollback-safe database mutation.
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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {
      return false;
    }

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
    ) {
      return null;
    }

    const zone = timezone();
    const target = Date.UTC(year, month - 1, day, hour, minute, 0);
    let guess = target;

    try {
      for (let i = 0; i < 4; i++) {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: zone,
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
          if (part.type !== "literal") {
            result[part.type] = Number(part.value);
          }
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

  function createDay(date) {
    const prayers = {};

    PRAYERS.forEach(prayer => {
      prayers[prayer.key] = {
        status: "pending",
        performedAt: null,
        missedAt: null
      };
    });

    return {
      date,
      prayers,
      timings: null,
      createdAt: new Date().toISOString()
    };
  }

  function ensureDay(date) {
    if (!database.days[date]) {
      database.days[date] = createDay(date);
    }

    const day = database.days[date];

    if (!day.prayers) day.prayers = {};

    PRAYERS.forEach(prayer => {
      if (!day.prayers[prayer.key]) {
        day.prayers[prayer.key] = {
          status: "pending",
          performedAt: null,
          missedAt: null
        };
      }
    });

    return day;
  }

  function findQazaAny(date, key) {
    return database.qaza.find(item =>
      item.originalDate === date && item.prayer === key
    ) || null;
  }

  function findOutstanding(date, key) {
    return database.qaza.find(item =>
      item.originalDate === date &&
      item.prayer === key &&
      item.status === "outstanding"
    ) || null;
  }

  function addQazaInternal(date, key, reason = "automatic", missedAt = null) {
    const existing = findQazaAny(date, key);
    if (existing) return existing;

    const prayer = PRAYERS.find(item => item.key === key);
    if (!prayer) return null;

    const item = {
      id: `${date}_${key}`,
      prayer: key,
      prayerName: prayer.name,
      originalDate: date,
      status: "outstanding",
      reason,
      missedAt: missedAt || new Date().toISOString(),
      paidAt: null,
      correctedAt: null,
      correctedFromStatus: null
    };

    database.qaza.push(item);
    return item;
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

        const expiryDate = key === "isha"
          ? shiftDate(date, 1)
          : date;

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

  function reconcileExpiredPrayers(now = new Date()) {
    const due = [];

    Object.entries(database.days).forEach(([date, day]) => {
      if (!day?.timings?.expiryAt) return;

      PRAYERS.forEach(prayer => {
        const record = day.prayers?.[prayer.key];
        if (!record || record.status !== "pending") return;

        const expiry = day.timings.expiryAt[prayer.key];
        if (!expiry) return;

        const expiryDate = new Date(expiry);

        if (
          !Number.isNaN(expiryDate.getTime()) &&
          now >= expiryDate
        ) {
          due.push({
            date,
            key: prayer.key,
            expiry: expiryDate.toISOString()
          });
        }
      });
    });

    if (!due.length) return false;

    return mutate(() => {
      due.forEach(item => {
        const record = ensureDay(item.date).prayers[item.key];

        if (record.status !== "pending") return;

        const qaza = addQazaInternal(
          item.date,
          item.key,
          "automatic",
          item.expiry
        );

        if (qaza) {
          record.status = "qaza";
          record.missedAt = item.expiry;
        }
      });

      return true;
    });
  }

  function markPrayerAda(date, key, performedAt = new Date()) {
    if (!validDate(date) || !KEYS.includes(key)) return false;

    const when = new Date(performedAt);

    if (Number.isNaN(when.getTime()) || when > new Date()) {
      return false;
    }

    return mutate(() => {
      const day = ensureDay(date);
      const record = day.prayers[key];
      const qaza = findQazaAny(date, key);

      if (qaza) {
        if (qaza.status === "outstanding") {
          qaza.status = "corrected_to_ada";
          qaza.correctedFromStatus = "outstanding";
          qaza.correctedAt = when.toISOString();
        } else if (qaza.status === "paid") {
          qaza.status = "corrected_to_ada";
          qaza.correctedFromStatus = "paid";
          qaza.correctedAt = when.toISOString();
        } else if (qaza.status === "corrected_to_ada") {
          qaza.correctedAt = when.toISOString();
        } else {
          return false;
        }
      }

      record.status = "ada";
      record.performedAt = when.toISOString();
      record.missedAt = null;

      return true;
    });
  }

  function unmarkPrayerAda(date, key) {
    if (!validDate(date) || !KEYS.includes(key)) return false;

    return mutate(() => {
      const day = ensureDay(date);
      const record = day.prayers[key];

      if (record.status !== "ada") return false;

      const qaza = findQazaAny(date, key);
      const expiry = day.timings?.expiryAt?.[key];
      const expiryTime = expiry ? new Date(expiry) : null;

      const expired = expiryTime &&
        !Number.isNaN(expiryTime.getTime()) &&
        Date.now() >= expiryTime.getTime();

      if (qaza?.status === "corrected_to_ada") {
        if (
          qaza.correctedFromStatus === "paid" ||
          qaza.paidAt
        ) {
          qaza.status = "paid";
          qaza.correctedFromStatus = null;
          qaza.correctedAt = null;
          record.status = "qaza";
          record.missedAt = qaza.missedAt || null;
        } else {
          qaza.status = "outstanding";
          qaza.correctedFromStatus = null;
          qaza.correctedAt = null;
          record.status = "qaza";
          record.missedAt = qaza.missedAt || expiry || null;
        }
      } else if (qaza?.status === "paid") {
        record.status = "qaza";
        record.missedAt = qaza.missedAt || null;
      } else if (qaza?.status === "outstanding") {
        record.status = "qaza";
        record.missedAt = qaza.missedAt || expiry || null;
      } else if (expired) {
        const item = addQazaInternal(
          date,
          key,
          "automatic",
          expiryTime.toISOString()
        );

        record.status = "qaza";
        record.missedAt = item?.missedAt || expiry;
      } else {
        record.status = "pending";
        record.missedAt = null;
      }

      record.performedAt = null;
      return true;
    });
  }

  function togglePrayerAda(date, key, performedAt = new Date()) {
    if (!validDate(date) || !KEYS.includes(key)) return false;

    const status = database.days[date]?.prayers?.[key]?.status;

    return status === "ada"
      ? unmarkPrayerAda(date, key)
      : markPrayerAda(date, key, performedAt);
  }

  function markQazaPaid(date, key, paidAt = new Date()) {
    if (!validDate(date) || !KEYS.includes(key)) return false;

    const when = new Date(paidAt);

    if (Number.isNaN(when.getTime()) || when > new Date()) {
      return false;
    }

    return mutate(() => {
      const item = findOutstanding(date, key);
      if (!item) return false;

      item.status = "paid";
      item.paidAt = when.toISOString();
      item.correctedAt = null;
      item.correctedFromStatus = null;

      const day = ensureDay(date);
      day.prayers[key].status = "qaza";
      day.prayers[key].performedAt = null;

      return true;
    });
  }

  function addManualQaza(date, key) {
    if (
      !validDate(date) ||
      !KEYS.includes(key) ||
      date > todayDate()
    ) {
      return false;
    }

    return mutate(() => {
      if (findQazaAny(date, key)) return false;

      const day = ensureDay(date);

      if (day.prayers[key].status === "ada") return false;

      const item = addQazaInternal(date, key, "manual");
      if (!item) return false;

      day.prayers[key].status = "qaza";
      day.prayers[key].missedAt = item.missedAt;
      day.prayers[key].performedAt = null;

      return true;
    });
  }

  function getDay(date = todayDate()) {
    const day = database.days[date] || createDay(date);
    return clone(day);
  }

  function getDaySummary(date = todayDate()) {
    const day = getDay(date);

    const result = {
      date,
      ada: 0,
      qaza: 0,
      pending: 0,
      complete: false,
      prayers: day.prayers
    };

    PRAYERS.forEach(prayer => {
      const status = day.prayers[prayer.key]?.status;

      if (status === "ada") result.ada++;
      else if (status === "qaza") result.qaza++;
      else result.pending++;
    });

    result.complete = result.ada === 5;
    return result;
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
    const outstanding = database.qaza.filter(
      item => item.status === "outstanding"
    ).length;

    const paid = database.qaza.filter(
      item => item.status === "paid"
    ).length;

    const corrected = database.qaza.filter(
      item => item.status === "corrected_to_ada"
    ).length;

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
          database.days[date].prayers?.[prayer.key]?.status === "ada"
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
      if (
        index &&
        shiftDate(completed[index - 1], 1) !== date
      ) {
        run = 0;
      }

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

    const dates = Object.keys(database.days)
      .filter(date => date.startsWith(prefix));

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
    markPrayerAda,
    unmarkPrayerAda,
    togglePrayerAda,
    markQazaPaid,
    addManualQaza,
    getDay,
    getDaySummary,
    getQazaHistory,
    getQazaSummary,
    getStreak,
    getCompletedDates,
    getMonthSummary,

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

  reconcileExpiredPrayers();

  window.setInterval(() => {
    reconcileExpiredPrayers();
  }, 60000);

})();
