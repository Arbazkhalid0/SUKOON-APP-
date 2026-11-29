
/* SUKOON — Firestore moon-sighting announcements
   Public read only. Publishing is managed from the trusted Firebase console.
*/
(() => {
  "use strict";

  const COLLECTION = "announcements";
  const CACHE_KEY = "moon_announcement_last_published";
  const SEEN_KEY = "moon_announcement_seen_ids";

  const $ = (id) => document.getElementById(id);

  function readJSON(key, fallback) {
    try {
      const value = localStorage.getItem(`sukoon_${key}`);
      return value ? JSON.parse(value) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(`sukoon_${key}`, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("SUKOON: Could not cache announcement.", error);
      return false;
    }
  }

  function normalizeDocument(doc) {
    const data = doc.data() || {};

    if (data.isPublished !== true || data.isTest !== false) {
      return null;
    }

    const title = typeof data.title === "string"
      ? data.title.trim() : "";

    const message = typeof data.message === "string"
      ? data.message.trim()
      : (typeof data.body === "string" ? data.body.trim() : "");

    if (!title || !message) return null;

    let publishedAt = 0;

    if (data.publishedAt && typeof data.publishedAt.toMillis === "function") {
      publishedAt = data.publishedAt.toMillis();
    } else if (typeof data.publishedAt === "string") {
      publishedAt = Date.parse(data.publishedAt) || 0;
    } else if (typeof data.publishedAt === "number") {
      publishedAt = data.publishedAt;
    }

    return {
      id: doc.id,
      title,
      message,
      monthName: typeof data.monthName === "string"
        ? data.monthName.trim() : "",
      hijriDay: Number.isInteger(data.hijriDay) ? data.hijriDay : null,
      hijriMonth: Number.isInteger(data.hijriMonth) ? data.hijriMonth : null,
      hijriYear: Number.isInteger(data.hijriYear) ? data.hijriYear : null,
      firstDayGregorian: typeof data.firstDayGregorian === "string"
        ? data.firstDayGregorian : "",
      monthDays: Number.isInteger(data.monthDays) ? data.monthDays : null,
      announcementDate: typeof data.announcementDate === "string"
        ? data.announcementDate : "",
      sourceName: typeof data.sourceName === "string"
        ? data.sourceName.trim() : "سرکاری اعلان",
      publishedAt
    };
  }

  function getSeenIds() {
    const ids = readJSON(SEEN_KEY, []);
    return Array.isArray(ids) ? ids : [];
  }

  function markSeen(id) {
    const ids = getSeenIds();

    if (!ids.includes(id)) ids.push(id);

    writeJSON(SEEN_KEY, ids.slice(-100));
  }

  function applyHijriAnchor(announcement) {
    if (!window.SukoonHijriCalendar) return;

    const valid =
      /^\d{4}-\d{2}-\d{2}$/.test(announcement.firstDayGregorian) &&
      Number.isInteger(announcement.hijriDay) &&
      announcement.hijriDay >= 1 &&
      announcement.hijriDay <= 30 &&
      Number.isInteger(announcement.hijriMonth) &&
      announcement.hijriMonth >= 1 &&
      announcement.hijriMonth <= 12 &&
      Number.isInteger(announcement.hijriYear) &&
      announcement.hijriYear > 0 &&
      (announcement.monthDays === 29 || announcement.monthDays === 30);

    if (!valid) return;

    window.SukoonHijriCalendar.setOfficialAnchor({
      gregorianDate: announcement.firstDayGregorian,
      hijriDay: announcement.hijriDay,
      hijriMonth: announcement.hijriMonth,
      hijriYear: announcement.hijriYear,
      monthDays: announcement.monthDays,
      announcementId: announcement.id,
      verifiedAt: new Date().toISOString()
    });
  }

  function openModal(announcement) {
    const modal = $("moon-announcement");
    if (!modal) return;

    $("moon-announcement-title").textContent = announcement.title;

    $("moon-announcement-month").textContent =
      announcement.monthName || "رویتِ ہلال کا اعلان";

    $("moon-announcement-message").textContent = announcement.message;

    $("moon-announcement-date").textContent =
      announcement.announcementDate;

    $("moon-announcement-date").hidden =
      !announcement.announcementDate;

    $("moon-announcement-source").textContent =
      announcement.sourceName || "";

    modal.dataset.announcementId = announcement.id;
    modal.classList.add("is-visible");
    modal.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    applyHijriAnchor(announcement);
  }

  function closeModal() {
    const modal = $("moon-announcement");
    if (!modal) return;

    const id = modal.dataset.announcementId;

    if (id) markSeen(id);

    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
  }

  function showIfUnseen(announcement) {
    if (!announcement || getSeenIds().includes(announcement.id)) {
      return;
    }

    openModal(announcement);
  }

  function setupCloseButtons() {
    document.querySelectorAll("[data-moon-close]").forEach((button) => {
      button.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeModal();
    });
  }

  async function fetchLatestAnnouncement() {
    const db = window.SUKOON_FIREBASE_DB;

    if (!db) {
      throw new Error("Firebase Firestore is not initialized.");
    }

    const snapshot = await db.collection(COLLECTION).get();

    const announcements = [];

    snapshot.forEach((doc) => {
      const item = normalizeDocument(doc);

      if (item) announcements.push(item);
    });

    announcements.sort((a, b) => b.publishedAt - a.publishedAt);

    return announcements[0] || null;
  }

  async function initialize() {
    setupCloseButtons();

    const cached = readJSON(CACHE_KEY, null);

    try {
      const latest = await fetchLatestAnnouncement();

      if (latest) {
        writeJSON(CACHE_KEY, latest);
        showIfUnseen(latest);
      } else if (cached && cached.id && cached.title && cached.message) {
        showIfUnseen(cached);
      }
    } catch (error) {
      console.info(
        "SUKOON: Using cached moon announcement if available.",
        error
      );

      if (cached && cached.id && cached.title && cached.message) {
        showIfUnseen(cached);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

