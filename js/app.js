
/* =========================================
   SUKOON — HOME SCREEN ENGINE
   Date • Live Clock • Prayer Pending Alert
========================================= */

(() => {
  "use strict";

  const PRAYER_RECORDS_PATH = "../js/features/prayer/prayer-records.js";
  let prayerAlertTimer = null;

  // آج کی تاریخ
  function updateTodayDate() {
    const element = document.getElementById("today-date");
    if (!element) return;

    const today = new Date();

    try {
      element.textContent = new Intl.DateTimeFormat("ur-PK", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(today);
    } catch (error) {
      element.textContent = today.toDateString();
    }
  }

  // مقامی وقت اور ہفتے کا دن
  function updateHomeClock() {
    const clockElement = document.getElementById("home-clock");
    const weekdayElement = document.getElementById("home-weekday");
    const now = new Date();

    if (clockElement) {
      try {
        clockElement.textContent = new Intl.DateTimeFormat("ur-PK", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true
        }).format(now);
      } catch (error) {
        clockElement.textContent = now.toLocaleTimeString();
      }
    }

    if (weekdayElement) {
      try {
        weekdayElement.textContent = new Intl.DateTimeFormat("ur-PK", {
          weekday: "long"
        }).format(now);
      } catch (error) {
        weekdayElement.textContent = now.toLocaleDateString("en", {
          weekday: "long"
        });
      }
    }
  }

  // نماز الرٹ کا ڈیزائن
  function addPrayerAlertStyles() {
    if (document.getElementById("sukoon-home-prayer-alert-style")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "sukoon-home-prayer-alert-style";

    style.textContent = `
      .path-prayer {
        position: relative;
      }

      .sukoon-home-prayer-alert {
        position: absolute;
        top: 7px;
        right: 8px;
        z-index: 5;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 8px;
        border: 1px solid rgba(255,255,255,.35);
        border-radius: 20px;
        background: #B5122B;
        color: #FFFFFF;
        font-family: Arial, sans-serif;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.2;
        box-shadow: 0 3px 9px rgba(181,18,43,.24);
        direction: rtl;
      }

      .sukoon-home-prayer-alert-dot {
        width: 7px;
        height: 7px;
        flex: 0 0 7px;
        border-radius: 50%;
        background: #FFFFFF;
      }

      .sukoon-home-prayer-alert[hidden] {
        display: none !important;
      }

      .path-prayer.has-prayer-alert .sukoon-v2-path-label strong {
        color: #B5122B;
      }
    `;

    document.head.appendChild(style);
  }

  // ہوم پیج کے نماز کارڈ پر الرٹ بنائیں
  function createPrayerAlert() {
    const prayerLink = document.querySelector(".sukoon-v2-path.path-prayer");
    if (!prayerLink) return null;

    let alert = prayerLink.querySelector(".sukoon-home-prayer-alert");

    if (!alert) {
      alert = document.createElement("span");
      alert.className = "sukoon-home-prayer-alert";
      alert.setAttribute("aria-live", "polite");
      alert.hidden = true;

      const dot = document.createElement("span");
      dot.className = "sukoon-home-prayer-alert-dot";
      dot.setAttribute("aria-hidden", "true");

      const text = document.createElement("span");
      text.className = "sukoon-home-prayer-alert-text";

      alert.appendChild(dot);
      alert.appendChild(text);
      prayerLink.appendChild(alert);
    }

    return alert;
  }

  // ریکارڈ سے باقی نمازوں کی تعداد حاصل کریں
  function updatePrayerAlert() {
    const records = window.SukoonPrayerRecords;
    const prayerLink = document.querySelector(".sukoon-v2-path.path-prayer");
    const alert = createPrayerAlert();

    if (!records || !prayerLink || !alert) return;

    let pendingCount = 0;

    try {
      pendingCount = records.getPendingAlertCount();
    } catch (error) {
      console.error("SUKOON Home Prayer Alert:", error);
      return;
    }

    const text = alert.querySelector(".sukoon-home-prayer-alert-text");

    if (pendingCount > 0) {
      text.textContent = `${pendingCount} نماز باقی`;
      alert.hidden = false;
      prayerLink.classList.add("has-prayer-alert");
      prayerLink.setAttribute(
        "aria-label",
        `نماز، ${pendingCount} نمازوں کا ریکارڈ باقی ہے`
      );
    } else {
      alert.hidden = true;
      prayerLink.classList.remove("has-prayer-alert");
      prayerLink.setAttribute("aria-label", "نماز");
    }
  }

  // نمازوں کا ریکارڈ سسٹم ہوم پیج پر لوڈ کریں
  function loadPrayerRecords() {
    if (window.SukoonPrayerRecords) {
      updatePrayerAlert();
      return;
    }

    const existingScript = document.querySelector(
      'script[data-sukoon-prayer-records="true"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", updatePrayerAlert, {
        once: true
      });
      return;
    }

    const script = document.createElement("script");
    script.src = PRAYER_RECORDS_PATH;
    script.dataset.sukoonPrayerRecords = "true";

    script.onload = () => {
      updatePrayerAlert();

      if (prayerAlertTimer) {
        clearInterval(prayerAlertTimer);
      }

      prayerAlertTimer = setInterval(updatePrayerAlert, 15000);
    };

    script.onerror = () => {
      console.error("SUKOON: Prayer records could not be loaded.");
    };

    document.body.appendChild(script);
  }

  // ہوم پیج شروع کریں
  function initializeSukoonApp() {
    updateTodayDate();
    updateHomeClock();

    addPrayerAlertStyles();
    createPrayerAlert();
    loadPrayerRecords();

    console.log("SUKOON Home Screen Started");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeSukoonApp, {
      once: true
    });
  } else {
    initializeSukoonApp();
  }

  // ہر 30 سیکنڈ بعد وقت اپڈیٹ کریں
  setInterval(updateHomeClock, 30000);

  // ریکارڈ تبدیل ہوتے ہی ہوم الرٹ اپڈیٹ کریں
  window.addEventListener("sukoon:prayer-records-updated", () => {
    updatePrayerAlert();
  });

  // ایپ دوبارہ کھولنے پر تازہ معلومات دکھائیں
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      updateTodayDate();
      updateHomeClock();
      updatePrayerAlert();
    }
  });

  // دوسرے ٹیب میں ریکارڈ تبدیل ہو تو بھی اپڈیٹ کریں
  window.addEventListener("storage", event => {
    if (event.key === "sukoon_prayer_records_v1") {
      updatePrayerAlert();
    }
  });

})();
