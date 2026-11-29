
/* SUKOON — Firestore moon-sighting announcements
   Public read only. Official announcements are published by the trusted
   GitHub monitor using the Firebase service account.
*/
(() => {
  "use strict";

  const COLLECTION = "announcements";
  const CACHE_KEY = "moon_announcement_last_published";
  const SEEN_KEY = "moon_announcement_seen_ids";

  const $ = (id) => document.getElementById(id);

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(`sukoon_${key}`);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.warn("SUKOON: Could not read announcement cache.", error);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(`sukoon_${key}`, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("SUKOON: Could not save announcement cache.", error);
      return false;
    }
  }

  function parsePublishedAt(value) {
    if (value && typeof value.toMillis === "function") return value.toMillis();
    if (typeof value === "string") return Date.parse(value) || 0;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    return 0;
  }

  function isValidGregorianDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function normalizeDocument(doc) {
    const data = doc.data() || {};

    if (data.isPublished !== true || data.isTest !== false) return null;

    const title = typeof data.title === "string" ? data.title.trim() : "";
    const message = typeof data.message === "string"
      ? data.message.trim()
      : (typeof data.body === "string" ? data.body.trim() : "");

    if (!title || !message) return null;

    return {
      id: doc.id,
      title,
      message,
      monthName: typeof data.monthName === "string" ? data.monthName.trim() : "",
      hijriDay: Number.isInteger(data.hijriDay) ? data.hijriDay : null,
      hijriMonth: Number.isInteger(data.hijriMonth) ? data.hijriMonth : null,
      hijriYear: Number.isInteger(data.hijriYear) ? data.hijriYear : null,
      firstDayGregorian: typeof data.firstDayGregorian === "string"
        ? data.firstDayGregorian.trim() : "",
      monthDays: Number.isInteger(data.monthDays) ? data.monthDays : null,
      announcementDate: typeof data.announcementDate === "string"
        ? data.announcementDate.trim() : "",
      sourceName: typeof data.sourceName === "string" && data.sourceName.trim()
        ? data.sourceName.trim() : "سرکاری اعلان",
      publishedAt: parsePublishedAt(data.publishedAt)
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
    if (!announcement || !window.SukoonHijriCalendar) return;

    const valid =
      isValidGregorianDate(announcement.firstDayGregorian) &&
      Number.isInteger(announcement.hijriDay) &&
      announcement.hijriDay >= 1 && announcement.hijriDay <= 30 &&
      Number.isInteger(announcement.hijriMonth) &&
      announcement.hijriMonth >= 1 && announcement.hijriMonth <= 12 &&
      Number.isInteger(announcement.hijriYear) &&
      announcement.hijriYear > 0 &&
      (
        announcement.monthDays === null ||
        announcement.monthDays === 29 ||
        announcement.monthDays === 30
      );

    if (!valid) {
      console.info("SUKOON: Announcement has no valid official Hijri date anchor.");
      return;
    }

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
    if (!modal) {
      console.warn("SUKOON: Moon announcement modal markup was not found.");
      return;
    }

    const title = $("moon-announcement-title");
    const month = $("moon-announcement-month");
    const message = $("moon-announcement-message");
    const date = $("moon-announcement-date");
    const source = $("moon-announcement-source");

    if (!title || !month || !message || !date || !source) {
      console.warn("SUKOON: One or more announcement modal fields are missing.");
      return;
    }

    title.textContent = announcement.title;
    month.textContent = announcement.monthName || "رویتِ ہلال کا اعلان";
    message.textContent = announcement.message;
    date.textContent = announcement.announcementDate || "";
    date.hidden = !announcement.announcementDate;
    source.textContent = announcement.sourceName || "";
    modal.dataset.announcementId = announcement.id;
    modal.classList.add("is-visible");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    const closeButton = modal.querySelector("[data-moon-close]");
    if (closeButton) closeButton.focus();
  }

  function closeModal() {
    const modal = $("moon-announcement");
    if (!modal || !modal.classList.contains("is-visible")) return;

    const id = modal.dataset.announcementId;
    if (id) markSeen(id);
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function showIfUnseen(announcement) {
    if (!announcement || getSeenIds().includes(announcement.id)) return;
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
    if (!db) throw new Error("Firebase Firestore is not initialized.");

    const snapshot = await db.collection(COLLECTION).get();
    const announcements = [];

    snapshot.forEach((doc) => {
      const item = normalizeDocument(doc);
      if (item) announcements.push(item);
    });

    announcements.sort((a, b) => {
      if (b.publishedAt !== a.publishedAt) return b.publishedAt - a.publishedAt;
      return String(b.id).localeCompare(String(a.id));
    });

    return announcements[0] || null;
  }

  async function initialize() {
    setupCloseButtons();

    const cached = readJSON(CACHE_KEY, null);

    if (cached && cached.id && cached.title && cached.message) {
      applyHijriAnchor(cached);
    }

    try {
      const latest = await fetchLatestAnnouncement();

      if (latest) {
        writeJSON(CACHE_KEY, latest);
        applyHijriAnchor(latest);
        showIfUnseen(latest);
      } else if (cached && cached.id && cached.title && cached.message) {
        applyHijriAnchor(cached);
        showIfUnseen(cached);
      }
    } catch (error) {
      console.info(
        "SUKOON: Firebase unavailable; using cached announcement if available.",
        error
      );
      if (cached && cached.id && cached.title && cached.message) {
        applyHijriAnchor(cached);
        showIfUnseen(cached);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
