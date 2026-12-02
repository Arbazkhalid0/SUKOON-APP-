
/* ==================================================
   SUKOON — DAILY PRAYER TRACKER
================================================== */

(() => {
  "use strict";

  const records = window.SukoonPrayerRecords;

  if (!records) {
    console.error("SUKOON Prayer Records engine not loaded.");
    return;
  }

  let selectedDate = records.todayDate();

  const $ = id => document.getElementById(id);

  const prayerNames = {
    fajr: "فجر",
    dhuhr: "ظہر",
    asr: "عصر",
    maghrib: "مغرب",
    isha: "عشاء"
  };

  function formatDate(dateText) {
    const [year, month, day] = dateText.split("-").map(Number);

    return new Intl.DateTimeFormat("ur-PK", {
      dateStyle: "full"
    }).format(new Date(year, month - 1, day));
  }

  function formatTime(value) {
    if (!value) return "وقت درج نہیں";

    return new Intl.DateTimeFormat("ur-PK", {
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date(value));
  }

  function statusInfo(status) {
    const states = {
      ada: {
        label: "ادا ہو گئی",
        className: "status-ada",
        icon: "✓"
      },
      qaza: {
        label: "قضا",
        className: "status-qaza",
        icon: "↻"
      },
      pending: {
        label: "ابھی باقی",
        className: "status-pending",
        icon: "◷"
      }
    };

    return states[status] || states.pending;
  }

  function renderHeader() {
    const today = records.todayDate();

    $("selected-date").textContent =
      selectedDate === today ? "آج" : formatDate(selectedDate);

    $("selected-date-hijri").textContent = formatDate(selectedDate);

    $("next-day").disabled = selectedDate >= today;
  }

  function renderSummary() {
    const summary = records.getDaySummary(selectedDate);

    $("ada-count").textContent = summary.ada;
    $("qaza-count").textContent = summary.qaza;
    $("pending-count").textContent = summary.pending;

    const streak = records.getStreak();

    $("current-streak").textContent = streak.current;
    $("longest-streak").textContent = streak.longest;

    const panel = $("completion-panel");

    if (summary.complete) {
      panel.classList.add("is-complete");
      $("completion-title").textContent = "ماشاء اللہ! پانچوں نمازیں مکمل";
      $("completion-message").textContent =
        "آج کا مکمل نماز بیج آپ کے ریکارڈ میں محفوظ ہے۔";
    } else {
      panel.classList.remove("is-complete");
      $("completion-title").textContent = "آج کا سفر جاری ہے";
      $("completion-message").textContent =
        `${summary.ada} نمازیں ادا ہوئیں، ${summary.pending} باقی ہیں۔`;
    }
  }

  function renderPrayerCard(prayer) {
    const day = records.getDay(selectedDate);
    const item = day.prayers[prayer.key];
    const status = statusInfo(item.status);

    const timeText = item.performedAt
      ? `ادا کرنے کا وقت: ${formatTime(item.performedAt)}`
      : item.status === "qaza"
        ? "یہ نماز قضا کے ریکارڈ میں محفوظ ہے"
        : "ابھی ادائیگی کا ریکارڈ موجود نہیں";

    let actions = "";

    if (item.status === "pending") {
      actions = `
        <button class="action-button action-ada"
          data-action="ada"
          data-prayer="${prayer.key}">
          ✓ نماز ادا کر لی
        </button>
      `;
    }

    if (item.status === "qaza") {
      actions = `
        <div class="action-stack">
          <button class="action-button action-qaza-paid"
            data-action="qaza-paid"
            data-prayer="${prayer.key}">
            قضا نماز ادا کر دی
          </button>

          <button class="correction-toggle"
            data-action="show-correction"
            data-prayer="${prayer.key}">
            میں نے اسی دن نماز ادا کی تھی — ریکارڈ درست کریں
          </button>

          <div class="correction-box" id="correction-${prayer.key}" hidden>
            <label for="correction-time-${prayer.key}">
              نماز ادا کرنے کی اصل تاریخ اور وقت
            </label>
            <input
              type="datetime-local"
              id="correction-time-${prayer.key}"
              value="${selectedDate}T12:00"
            >
            <button class="action-button action-ada"
              data-action="correct"
              data-prayer="${prayer.key}">
              ریکارڈ درست محفوظ کریں
            </button>
          </div>
        </div>
      `;
    }

    if (item.status === "ada") {
      actions = `
        <span class="saved-label">✓ ریکارڈ محفوظ ہے</span>
      `;
    }

    return `
      <article class="prayer-card ${status.className}">
        <div class="prayer-card-top">
          <div class="prayer-name">
            <span class="prayer-card-symbol">${prayer.icon}</span>
            <div>
              <h3>${prayer.name}</h3>
              <small>${prayer.english}</small>
            </div>
          </div>

          <span class="status-pill">
            ${status.icon} ${status.label}
          </span>
        </div>

        <p class="prayer-record-time">${timeText}</p>

        <div class="prayer-card-actions">
          ${actions}
        </div>
      </article>
    `;
  }

  function renderPrayers() {
    const prayers = [
      { key: "fajr", name: "فجر", english: "FAJR", icon: "🌅" },
      { key: "dhuhr", name: "ظہر", english: "DHUHR", icon: "☀️" },
      { key: "asr", name: "عصر", english: "ASR", icon: "🌤️" },
      { key: "maghrib", name: "مغرب", english: "MAGHRIB", icon: "🌇" },
      { key: "isha", name: "عشاء", english: "ISHA", icon: "🌙" }
    ];

    $("prayer-list").innerHTML = prayers
      .map(renderPrayerCard)
      .join("");
  }

  function render() {
    renderHeader();
    renderSummary();
    renderPrayers();
  }

  function handleAction(event) {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const prayer = button.dataset.prayer;

    if (action === "ada") {
      const confirmed = confirm(
        `${prayerNames[prayer]} کی نماز ادا کرنے کی تصدیق کریں؟`
      );

      if (!confirmed) return;

      records.markPrayerAda(selectedDate, prayer);
      render();
    }

    if (action === "qaza-paid") {
      const confirmed = confirm(
        `${prayerNames[prayer]} کی قضا نماز ادا کر دی گئی؟`
      );

      if (!confirmed) return;

      records.markQazaPaid(selectedDate, prayer);
      render();
    }

    if (action === "show-correction") {
      const box = $(`correction-${prayer}`);

      if (box) {
        box.hidden = !box.hidden;
      }
    }

    if (action === "correct") {
      const input = $(`correction-time-${prayer}`);

      if (!input || !input.value) {
        alert("اصل تاریخ اور وقت منتخب کریں۔");
        return;
      }

      const performedAt = new Date(input.value);

      if (Number.isNaN(performedAt.getTime())) {
        alert("درج کیا گیا وقت درست نہیں ہے۔");
        return;
      }

      if (performedAt.getTime() > Date.now()) {
        alert("مستقبل کا وقت منتخب نہیں کیا جا سکتا۔");
        return;
      }

      const confirmed = confirm(
        "کیا آپ تصدیق کرتے ہیں کہ یہ نماز اسی دن ادا کی گئی تھی؟"
      );

      if (!confirmed) return;

      records.markPrayerAda(selectedDate, prayer, performedAt);
      render();
    }
  }

  function changeDate(amount) {
    const today = records.todayDate();
    const next = records.shiftDate(selectedDate, amount);

    if (next > today) return;

    selectedDate = next;
    render();
  }

  $("previous-day").addEventListener("click", () => {
    changeDate(-1);
  });

  $("next-day").addEventListener("click", () => {
    changeDate(1);
  });

  $("prayer-list").addEventListener("click", handleAction);

  window.addEventListener(
    "sukoon:prayer-records-updated",
    render
  );

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      records.reconcileExpiredPrayers();
      render();
    }
  });

  render();

})();
