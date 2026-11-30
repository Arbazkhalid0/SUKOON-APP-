
/* ==========================================
   SUKOON — HIJRI CALENDAR
   Approximate Umm al-Qura date + manual adjustment
   Official Pakistan anchor takes priority when available.
========================================== */
(() => {
  "use strict";

  const STORAGE_KEY = "hijri_official_anchor";
  const CACHE_KEY = "hijri_last_display";
  const ADJUSTMENT_KEY = "hijri_date_adjustment";

  const MONTHS = [
    "", "محرم", "صفر", "ربیع الاول", "ربیع الثانی",
    "جمادی الاول", "جمادی الثانی", "رجب", "شعبان",
    "رمضان", "شوال", "ذوالقعدہ", "ذوالحجہ"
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

    const date = {};
    parts.forEach(part => {
      if (part.type !== "literal") date[part.type] = Number(part.value);
    });
    return date;
  }

  function dateString(date) {
    return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
  }

  function shiftGregorianDate(value, days) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  }

  function dayNumber(year, month, day) {
    return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  }

  function getAdjustment() {
    if (!window.SukoonStorage) return 0;
    const value = Number(window.SukoonStorage.get(ADJUSTMENT_KEY, 0));
    return Number.isInteger(value) ? Math.max(-2, Math.min(2, value)) : 0;
  }

  function isValidAnchor(data) {
    if (!data || typeof data.gregorianDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data.gregorianDate)) {
      return false;
    }

    const date = new Date(`${data.gregorianDate}T00:00:00Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== data.gregorianDate
    ) {
      return false;
    }

    return (
      Number.isInteger(data.hijriDay) &&
      data.hijriDay >= 1 && data.hijriDay <= 30 &&
      Number.isInteger(data.hijriMonth) &&
      data.hijriMonth >= 1 && data.hijriMonth <= 12 &&
      Number.isInteger(data.hijriYear) &&
      data.hijriYear > 0 &&
      (
        data.monthDays === null ||
        data.monthDays === undefined ||
        data.monthDays === 29 ||
        data.monthDays === 30
      )
    );
  }

  function getAnchor() {
    if (!window.SukoonStorage) return null;
    const saved = window.SukoonStorage.get(STORAGE_KEY, null);
    return isValidAnchor(saved) ? saved : null;
  }

  function getCalculatedDate(gregorianDate) {
    const [year, month, day] = gregorianDate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    const calendars = ["islamic-umalqura", "islamic-civil", "islamic"];

    for (const calendar of calendars) {
      try {
        const formatter = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
          timeZone: "Asia/Karachi",
          day: "numeric",
          month: "numeric",
          year: "numeric"
        });

        const parts = formatter.formatToParts(date);
        const values = {};
        parts.forEach(part => {
          if (["day", "month", "year"].includes(part.type)) {
            values[part.type] = Number(part.value);
          }
        });

        if (values.day && values.month && values.year) {
          return {
            day: values.day,
            month: values.month,
            year: values.year,
            calendar
          };
        }
      } catch (error) {
        // Try the next supported Islamic calendar.
      }
    }

    return null;
  }

  function getHijriDate() {
    const adjustment = getAdjustment();
    const today = getPakistanDate();
    const shiftedGregorian = shiftGregorianDate(dateString(today), adjustment);
    const anchor = getAnchor();

    if (anchor) {
      const [anchorYear, anchorMonth, anchorDay] = anchor.gregorianDate.split("-").map(Number);
      const [shiftYear, shiftMonth, shiftDay] = shiftedGregorian.split("-").map(Number);
      const difference =
        dayNumber(shiftYear, shiftMonth, shiftDay) -
        dayNumber(anchorYear, anchorMonth, anchorDay);

      const trustedMonthDays = anchor.monthDays || 29;

      if (difference >= 0 && difference < trustedMonthDays) {
        const hijriDay = anchor.hijriDay + difference;

        return {
          text: `${toUrduDigits(hijriDay)} ${MONTHS[anchor.hijriMonth]} ${toUrduDigits(anchor.hijriYear)}ھ`,
          source: "Pakistan-official-announcement",
          adjustment,
          estimated: false
        };
      }
    }

    const calculated = getCalculatedDate(shiftedGregorian);
    if (!calculated) {
      return {
        text: "ہجری تاریخ دستیاب نہیں",
        source: "calculation-unavailable",
        adjustment,
        estimated: true
      };
    }

    return {
      text: `${toUrduDigits(calculated.day)} ${MONTHS[calculated.month]} ${toUrduDigits(calculated.year)}ھ`,
      source: calculated.calendar,
      adjustment,
      estimated: true
    };
  }

  // Home page Hijri date opens the Islamic Calendar page.
  function makeHomeHijriDateClickable() {
    const element = document.getElementById("today-hijri");
    if (!element || element.dataset.calendarLinkBound === "true") return;

    element.dataset.calendarLinkBound = "true";
    element.setAttribute("role", "link");
    element.setAttribute("tabindex", "0");
    element.setAttribute("aria-label", "اسلامی کیلنڈر کھولیں");
    element.setAttribute("title", "اسلامی کیلنڈر کھولنے کے لیے ٹیپ کریں");
    element.style.cursor = "pointer";

    function openCalendar() {
      window.location.href = new URL("islamic-calendar.html", window.location.href).href;
    }

    element.addEventListener("click", openCalendar);

    element.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openCalendar();
      }
    });
  }

  function updateHomeHijriDate() {
    const result = getHijriDate();
    const element = document.getElementById("today-hijri");

    if (element) {
      element.textContent = result.text;
      makeHomeHijriDateClickable();
    }

    if (window.SukoonStorage) {
      window.SukoonStorage.set(CACHE_KEY, {
        text: result.text,
        source: result.source,
        adjustment: result.adjustment,
        updatedAt: new Date().toISOString()
      });
    }

    return result;
  }

  function setAdjustment(value) {
    const number = Number(value);
    if (
      !Number.isInteger(number) ||
      number < -2 ||
      number > 2 ||
      !window.SukoonStorage
    ) {
      return false;
    }

    const saved = window.SukoonStorage.set(ADJUSTMENT_KEY, number);
    if (saved) updateHomeHijriDate();
    return saved;
  }

  function setOfficialAnchor(data) {
    if (!isValidAnchor(data) || !window.SukoonStorage) return false;

    const saved = window.SukoonStorage.set(STORAGE_KEY, {
      gregorianDate: data.gregorianDate,
      hijriDay: data.hijriDay,
      hijriMonth: data.hijriMonth,
      hijriYear: data.hijriYear,
      monthDays: data.monthDays ?? null,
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
    setOfficialAnchor,
    getAdjustment,
    setAdjustment
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();
