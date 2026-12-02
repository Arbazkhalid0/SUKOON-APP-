
/* =====================================================
   SUKOON — PRAYER RECORDS ENGINE
   Daily Prayer Records • Automatic Qaza • Corrections
   Qaza History • Prayer Streaks • Monthly Statistics

   Storage: SukoonStorage
   Global API: window.SukoonPrayerRecords
===================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "prayer_records_v1";

  const PRAYERS = [
    { key: "fajr", name: "فجر", expiry: "Sunrise" },
    { key: "dhuhr", name: "ظہر", expiry: "Asr" },
    { key: "asr", name: "عصر", expiry: "Maghrib" },
    { key: "maghrib", name: "مغرب", expiry: "Isha" },
    { key: "isha", name: "عشاء", expiry: "NextFajr" }
  ];

  const VALID_KEYS = PRAYERS.map(p => p.key);

  /* ---------------------------------
     STORAGE
  --------------------------------- */

  function readDatabase() {
    try {
      const data = window.SukoonStorage
        ? window.SukoonStorage.get(STORAGE_KEY, null)
        : JSON.parse(localStorage.getItem("sukoon_" + STORAGE_KEY));

      if (
        data &&
        typeof data === "object" &&
        data.days &&
        data.qaza
      ) {
        return data;
      }
    } catch (error) {
      console.error("SUKOON Prayer Records: Read error", error);
    }

    return {
      version: 1,
      days: {},
      qaza: [],
      updatedAt: null
    };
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
      console.error("SUKOON Prayer Records: Save error", error);
      return false;
    }
  }

  function notifyChange() {
    saveDatabase();

    window.dispatchEvent(
      new CustomEvent("sukoon:prayer-records-updated", {
        detail: { updatedAt: database.updatedAt }
      })
    );
  }

  /* ---------------------------------
     DATE AND TIME HELPERS
  --------------------------------- */

  function getTimezone() {
    const location = window.SukoonStorage
      ? window.SukoonStorage.get("location", null)
      : null;

    return location?.timezone || "Asia/Karachi";
  }

  function getDateParts(date = new Date(), timezone = getTimezone()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);

    const result = {};

    parts.forEach(part => {
      if (part.type !== "literal") {
        result[part.type] = Number(part.value);
      }
    });

    return result;
  }

  function todayDate() {
    const p = getDateParts();

    return [
      p.year,
      String(p.month).padStart(2, "0"),
      String(p.day).padStart(2, "0")
    ].join("-");
  }

  function shiftDate(dateText, amount) {
    const [year, month, day] = dateText.split("-").map(Number);

    const date = new Date(
      Date.UTC(year, month - 1, day + amount)
    );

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
    const [year, month, day] = dateText.split("-").map(Number);
    const [hour, minute] = cleanTime(timeText).split(":").map(Number);

    if (
      !year || !month || !day ||
      Number.isNaN(hour) ||
      Number.isNaN(minute)
    ) {
      return null;
    }

    const timezone = getTimezone();

    const desiredUTC = Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
      0
    );

    let guess = desiredUTC;

    for (let i = 0; i < 3; i++) {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
      }).formatToParts(new Date(guess));

      const actual = {};

      parts.forEach(part => {
        if (part.type !== "literal") {
          actual[part.type] = Number(part.value);
        }
      });

      const actualUTC = Date.UTC(
        actual.year,
        actual.month - 1,
        actual.day,
        actual.hour,
        actual.minute,
        actual.second
      );

      guess += desiredUTC - actualUTC;
    }

    return new Date(guess);
  }

  function validDate(dateText) {
    return /^\d{4}-\d{2}-\d{2}$/.test(dateText);
  }

  function getPrayer(key) {
    return PRAYERS.find(prayer => prayer.key === key);
  }

  function createDay(dateText) {
    return {
      date: dateText,
      prayers: {
        fajr: { status: "pending", performedAt: null },
        dhuhr: { status: "pending", performedAt: null },
        asr: { status: "pending", performedAt: null },
        maghrib: { status: "pending", performedAt: null },
        isha: { status: "pending", performedAt: null }
      },
      timings: null,
      createdAt: new Date().toISOString()
    };
  }

  function ensureDay(dateText) {
    if (!database.days[dateText]) {
      database.days[dateText] = createDay(dateText);
    }

    return database.days[dateText];
  }

  /* ---------------------------------
     QAZA RECORD HELPERS
  --------------------------------- */

  function findQaza(dateText, prayerKey) {
    return database.qaza.find(item =>
      item.originalDate === dateText &&
      item.prayer === prayerKey &&
      item.status === "outstanding"
    );
  }

  function addQaza(dateText, prayerKey, reason = "automatic") {
    if (findQaza(dateText, prayerKey)) {
      return findQaza(dateText, prayerKey);
    }

    const item = {
      id: `${dateText}_${prayerKey}`,
      prayer: prayerKey,
      prayerName: getPrayer(prayerKey).name,
      originalDate: dateText,
      status: "outstanding",
      reason,
      missedAt: new Date().toISOString(),
      paidAt: null,
      correctedAt: null
    };

    database.qaza.push(item);

    return item;
  }

  /* ---------------------------------
     SAVE DAILY PRAYER TIMINGS

     Call this after the dashboard loads
     today's and tomorrow's prayer times.
  --------------------------------- */

  function registerDayTimings(dateText, timings, nextDayTimings = null) {
    if (!validDate(dateText) || !timings) {
      return false;
    }

    const day = ensureDay(dateText);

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
        ? shiftDate(dateText, 1)
        : dateText;

      const date = zonedDateTime(expiryDate, time);

      if (date) {
        expiryAt[key] = date.toISOString();
      }
    });

    day.timings = {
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

    notifyChange();

    return true;
  }

  /* ---------------------------------
     AUTOMATIC QAZA RECONCILIATION

     Pending prayers become qaza only
     after their saved expiry time passes.
  --------------------------------- */

  function reconcileExpiredPrayers(now = new Date()) {
    let changed = false;

    Object.entries(database.days).forEach(([dateText, day]) => {
      if (!day.timings?.expiryAt) return;

      PRAYERS.forEach(prayer => {
        const record = day.prayers[prayer.key];

        if (!record || record.status !== "pending") {
          return;
        }

        const expiry = day.timings.expiryAt[prayer.key];

        if (!expiry) return;

        if (now.getTime() >= new Date(expiry).getTime()) {
          record.status = "qaza";
          record.missedAt = expiry;

          addQaza(dateText, prayer.key, "automatic");

          changed = true;
        }
      });
    });

    if (changed) {
      notifyChange();
    }

    return changed;
  }

  /* ---------------------------------
     MARK PRAYER AS ADA
  --------------------------------- */

  function markPrayerAda(
    dateText,
    prayerKey,
    performedAt = new Date()
  ) {
    if (!validDate(dateText) || !VALID_KEYS.includes(prayerKey)) {
      return false;
    }

    const day = ensureDay(dateText);
    const record = day.prayers[prayerKey];

    const previousQaza = findQaza(dateText, prayerKey);

    if (previousQaza) {
      previousQaza.status = "corrected_to_ada";
      previousQaza.correctedAt = new Date().toISOString();
    }

    record.status = "ada";
    record.performedAt = new Date(performedAt).toISOString();
    record.missedAt = null;

    notifyChange();

    return true;
  }

  /* ---------------------------------
     MARK QAZA PRAYER AS PAID

     Original missed date remains saved.
     Payment date is saved separately.
  --------------------------------- */

  function markQazaPaid(
    originalDate,
    prayerKey,
    paidAt = new Date()
  ) {
    if (
      !validDate(originalDate) ||
      !VALID_KEYS.includes(prayerKey)
    ) {
      return false;
    }

    const item = findQaza(originalDate, prayerKey);

    if (!item) return false;

    item.status = "paid";
    item.paidAt = new Date(paidAt).toISOString();

    notifyChange();

    return true;
  }

  /* ---------------------------------
     MANUAL QAZA ENTRY

     For older missed prayers that were
     not tracked by the app.
  --------------------------------- */

  function addManualQaza(originalDate, prayerKey) {
    if (
      !validDate(originalDate) ||
      !VALID_KEYS.includes(prayerKey)
    ) {
      return false;
    }

    const item = addQaza(originalDate, prayerKey, "manual");

    const day = ensureDay(originalDate);
    day.prayers[prayerKey].status = "qaza";

    notifyChange();

    return item;
  }

  /* ---------------------------------
     DAILY RECORD
  --------------------------------- */

  function getDay(dateText = todayDate()) {
    const day = database.days[dateText];

    if (!day) {
      return createDay(dateText);
    }

    return JSON.parse(JSON.stringify(day));
  }

  function getDaySummary(dateText = todayDate()) {
    const day = getDay(dateText);

    const summary = {
      date: dateText,
      ada: 0,
      qaza: 0,
      pending: 0,
      complete: false,
      prayers: day.prayers
    };

    PRAYERS.forEach(prayer => {
      const status = day.prayers[prayer.key]?.status;

      if (status === "ada") summary.ada++;
      else if (status === "qaza") summary.qaza++;
      else summary.pending++;
    });

    summary.complete = summary.ada === 5;

    return summary;
  }

  /* ---------------------------------
     QAZA HISTORY AND COUNTS
  --------------------------------- */

  function getQazaHistory(filter = "all") {
    let items = [...database.qaza];

    if (filter !== "all") {
      items = items.filter(item => item.status === filter);
    }

    return items.sort((a, b) =>
      b.originalDate.localeCompare(a.originalDate)
    );
  }

  function getQazaSummary() {
    return {
      total: database.qaza.length,

      outstanding: database.qaza.filter(
        item => item.status === "outstanding"
      ).length,

      paid: database.qaza.filter(
        item => item.status === "paid"
      ).length,

      corrected: database.qaza.filter(
        item => item.status === "corrected_to_ada"
      ).length
    };
  }

  /* ---------------------------------
     COMPLETED DAYS AND STREAK
  --------------------------------- */

  function getCompletedDates() {
    return Object.keys(database.days)
      .filter(dateText => {
        const day = database.days[dateText];

        return PRAYERS.every(
          prayer => day.prayers[prayer.key]?.status === "ada"
        );
      })
      .sort();
  }

  function getStreak() {
    const completed = getCompletedDates();
    const today = todayDate();

    let current = 0;
    let longest = 0;
    let run = 0;

    const completedSet = new Set(completed);

    completed.forEach((dateText, index) => {
      if (
        index > 0 &&
        shiftDate(completed[index - 1], 1) !== dateText
      ) {
        run = 0;
      }

      run++;
      longest = Math.max(longest, run);
    });

    let cursor = completedSet.has(today)
      ? today
      : shiftDate(today, -1);

    while (completedSet.has(cursor)) {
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

  /* ---------------------------------
     MONTHLY SUMMARY
  --------------------------------- */

  function getMonthSummary(year, month) {
    const prefix =
      `${year}-${String(month).padStart(2, "0")}`;

    const days = Object.keys(database.days)
      .filter(dateText => dateText.startsWith(prefix));

    let completeDays = 0;
    let ada = 0;
    let qaza = 0;
    let pending = 0;

    days.forEach(dateText => {
      const summary = getDaySummary(dateText);

      ada += summary.ada;
      qaza += summary.qaza;
      pending += summary.pending;

      if (summary.complete) {
        completeDays++;
      }
    });

    return {
      year,
      month,
      recordedDays: days.length,
      completeDays,
      ada,
      qaza,
      pending
    };
  }

  /* ---------------------------------
     PUBLIC API
  --------------------------------- */

  const API = {
    prayers: PRAYERS,

    todayDate,
    shiftDate,

    registerDayTimings,
    reconcileExpiredPrayers,

    markPrayerAda,
    markQazaPaid,
    addManualQaza,

    getDay,
    getDaySummary,
    getQazaHistory,
    getQazaSummary,
    getStreak,
    getCompletedDates,
    getMonthSummary,

    refresh() {
      database = readDatabase();
      return true;
    },

    exportData() {
      return JSON.parse(JSON.stringify(database));
    }
  };

  window.SukoonPrayerRecords = API;

  // Check already saved expiry times when this file loads.
  reconcileExpiredPrayers();

  // Recheck while the page remains open.
  window.setInterval(() => {
    reconcileExpiredPrayers();
  }, 60 * 1000);

})();
