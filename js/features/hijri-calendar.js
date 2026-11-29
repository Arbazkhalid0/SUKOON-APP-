/* ==========================================
   SUKOON — PAKISTAN OFFICIAL HIJRI DATE
   Uses a verified month-start announcement.
   Does not predict an unannounced new month.
========================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "hijri_official_anchor";
  const CACHE_KEY = "hijri_last_display";

  const MONTHS = [
    "",
    "محرم",
    "صفر",
    "ربیع الاول",
    "ربیع الثانی",
    "جمادی الاول",
    "جمادی الثانی",
    "رجب",
    "شعبان",
    "رمضان",
    "شوال",
    "ذوالقعدہ",
    "ذوالحجہ"
  ];

  function toUrduDigits(value) {
    return String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
  }

  function getPakistanDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const result = {};
    parts.forEach(part => {
      if (part.type !== "literal") result[part.type] = Number(part.value);
    });
    return result;
  }

  function dayNumber(year, month, day) {
    return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  }

  function isValidAnchor(data) {
    if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data.gregorianDate || "")) {
      return false;
    }

    const [year, month, day] = data.gregorianDate.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    // Reject impossible dates such as 2026-02-31 instead of normalizing them.
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() + 1 !== month ||
      parsed.getUTCDate() !== day
    ) return false;

    return (
      Number.isInteger(data.hijriDay) &&
      data.hijriDay >= 1 && data.hijriDay <= 30 &&
      Number.isInteger(data.hijriMonth) &&
      data.hijriMonth >= 1 && data.hijriMonth <= 12 &&
      Number.isInteger(data.hijriYear) &&
      data.hijriYear > 0 &&
      (data.monthDays === 29 || data.monthDays === 30)
    );
  }

  function getAnchor() {
    if (!window.SukoonStorage) return null;
    const saved = window.SukoonStorage.get(STORAGE_KEY, null);
    return isValidAnchor(saved) ? saved : null;
  }

  function getHijriDate() {
    const anchor = getAnchor();

    if (!anchor) {
      return { text: "سرکاری اعلان کا انتظار", source: "no-verified-anchor" };
    }

    const today = getPakistanDate();
    const [year, month, day] = anchor.gregorianDate.split("-").map(Number);
    const difference =
      dayNumber(today.year, today.month, today.day) -
      dayNumber(year, month, day);

    if (difference < 0) {
      return { text: "اسلامی تاریخ دستیاب نہیں", source: "before-anchor" };
    }

    const hijriDay = anchor.hijriDay + difference;

    // Never invent the next month's start. Wait for the next official sighting.
    if (hijriDay > anchor.monthDays) {
      return {
        text: "نئے چاند کے سرکاری اعلان کا انتظار",
        source: "awaiting-official-announcement"
      };
    }

    return {
      text:
        `${toUrduDigits(hijriDay)} ${MONTHS[anchor.hijriMonth]} ` +
        `${toUrduDigits(anchor.hijriYear)}ھ`,
      source: "Pakistan-official-announcement"
    };
  }

  function updateHomeHijriDate() {
    const result = getHijriDate();
    const element = document.getElementById("today-hijri");

    if (element) element.textContent = result.text;

    if (window.SukoonStorage) {
      window.SukoonStorage.set(CACHE_KEY, {
        text: result.text,
        source: result.source,
        updatedAt: new Date().toISOString()
      });
    }

    return result;
  }

  function setOfficialAnchor(data) {
    if (!isValidAnchor(data) || !window.SukoonStorage) return false;

    const saved = window.SukoonStorage.set(STORAGE_KEY, {
      gregorianDate: data.gregorianDate,
      hijriDay: data.hijriDay,
      hijriMonth: data.hijriMonth,
      hijriYear: data.hijriYear,
      monthDays: data.monthDays,
      announcementId: data.announcementId || null,
      verifiedAt: data.verifiedAt || new Date().toISOString()
    });

    if (saved) updateHomeHijriDate();
    return saved;
  }

  function initialize() {
    updateHomeHijriDate();

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) updateHomeHijriDate();
    });
  }

  window.SukoonHijriCalendar = {
    getToday: getHijriDate,
    update: updateHomeHijriDate,
    setOfficialAnchor
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
