
/* =====================================================
   SUKOON — DAILY PRAYER TRACKER
   Three choices after prayer time expires:
   ADA • QAZA • NOT PRAYED
===================================================== */
(() => {
  "use strict";

  const records = window.SukoonPrayerRecords;

  if (!records) {
    console.error("SUKOON: Prayer Records engine missing.");
    return;
  }

  const $ = id => document.getElementById(id);

  let selectedDate = records.todayDate();

  const prayers = [
    { key: "fajr", name: "فجر", en: "FAJR", icon: "☀" },
    { key: "dhuhr", name: "ظہر", en: "DHUHR", icon: "◉" },
    { key: "asr", name: "عصر", en: "ASR", icon: "◒" },
    { key: "maghrib", name: "مغرب", en: "MAGHRIB", icon: "◉" },
    { key: "isha", name: "عشاء", en: "ISHA", icon: "☾" }
  ];

  const prayerNames = Object.fromEntries(
    prayers.map(prayer => [prayer.key, prayer.name])
  );

  const today = () => records.todayDate();

  function localDateObject(dateText) {
    const [year, month, day] = dateText.split("-").map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
  }

  function formatDate(dateText) {
    return new Intl.DateTimeFormat("ur-PK", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(localDateObject(dateText));
  }

  function formatWeekday(dateText) {
    return new Intl.DateTimeFormat("ur-PK", {
      weekday: "short"
    }).format(localDateObject(dateText));
  }

  function getStatus(record) {
    return record?.status || "pending";
  }

  function isExpired(record) {
    return [
      "unmarked",
      "not_prayed",
      "qaza"
    ].includes(getStatus(record)) ||
      selectedDate < today();
  }

  function renderDate() {
    const isToday = selectedDate === today();

    $("selected-date").textContent = isToday
      ? "آج"
      : formatDate(selectedDate);

    $("date-full").textContent = formatDate(selectedDate);

    $("hero-date").textContent = isToday
      ? "آج کا ریکارڈ"
      : formatDate(selectedDate);

    $("top-date").textContent = isToday
      ? "TODAY"
      : "PRAYER RECORD";

    $("next-day").disabled = selectedDate >= today();
  }

  function renderProgress(summary) {
    const completed = summary.completed;
    const percent = Math.round((completed / 5) * 100);

    $("progress-count").textContent = `${completed}/5`;
    $("progress-percent").textContent = `${percent}% COMPLETE`;
    $("hero-ring").style.setProperty("--progress", `${percent}%`);

    $("progress-caption").textContent =
      `پانچ میں سے ${completed} نمازیں مکمل`;

    $("pending-count").textContent = summary.pending;
    $("current-streak").textContent = records.getStreak().current;
  }

  function buttonStyle(background, selected = false) {
    return [
      "border:0",
      "border-radius:10px",
      "padding:8px 10px",
      "min-width:48px",
      "font-size:11px",
      "font-weight:800",
      "color:#FFFFFF",
      `background:${background}`,
      "cursor:pointer",
      selected ? "outline:2px solid #FFFFFF" : "",
      selected ? "outline-offset:-4px" : ""
    ].filter(Boolean).join(";");
  }

  function renderChoices(prayer, status, expired) {
    if (!expired) {
      const selected = status === "ada";

      return `
        <button
          type="button"
          class="orbit-check ${selected ? "checked" : ""}"
          data-action="${selected ? "clear" : "set-status"}"
          data-status="ada"
          data-prayer="${prayer.key}"
          aria-label="${prayer.name} وقت پر ادا کی"
          style="${selected
            ? "background:#218653;color:#fff;border:0"
            : "background:#218653;color:#fff;border:0"}"
        >${selected ? "✓" : "ادا"}</button>
      `;
    }

    return `
      <div
        class="orbit-choice-group"
        style="display:flex;gap:5px;align-items:center;justify-content:flex-end;flex-wrap:wrap"
      >
        <button
          type="button"
          data-action="set-status"
          data-status="ada"
          data-prayer="${prayer.key}"
          style="${buttonStyle("#218653", status === "ada")}"
        >ادا</button>

        <button
          type="button"
          data-action="set-status"
          data-status="qaza"
          data-prayer="${prayer.key}"
          style="${buttonStyle("#E58A25", status === "qaza")}"
        >قضا</button>

        <button
          type="button"
          data-action="set-status"
          data-status="not_prayed"
          data-prayer="${prayer.key}"
          style="${buttonStyle("#991F2D", status === "not_prayed")}"
        >نہیں پڑھی</button>
      </div>
    `;
  }

  function renderPrayer(prayer, day) {
    const item = day.prayers[prayer.key] || { status: "pending" };
    const status = getStatus(item);
    const expired = isExpired(item);

    const isAda = status === "ada";
    const isQaza = status === "qaza";
    const isAlert = status === "unmarked" || status === "not_prayed";

    let statusText = "نماز کا وقت باقی ہے";

    if (isAda) statusText = "وقت پر ادا کی گئی";
    if (isQaza) statusText = "وقت کے بعد ادا کی گئی";
    if (status === "not_prayed") statusText = "ابھی نماز نہیں پڑھی";
    if (status === "unmarked") statusText = "ریکارڈ ابھی مکمل نہیں کیا";

    let rowClass = "prayer-orbit-row";
    if (isAda) rowClass += " is-ada";
    if (isQaza) rowClass += " is-qaza";
    if (isAlert) rowClass += " is-unmarked";

    const alertStyle = isAlert
      ? "background:#B5122B;color:#FFFFFF;border-radius:14px;padding:10px;margin:8px 0;border:1px solid #8F1024"
      : isAda
        ? "background:#EAF4ED;border-radius:14px;padding:10px;margin:8px 0"
        : isQaza
          ? "background:#FFF0DF;border-radius:14px;padding:10px;margin:8px 0"
          : "padding:8px 0";

    const textColor = isAlert ? "#FFFFFF" : "#321923";
    const mutedColor = isAlert ? "#FFE2E5" : "#897B7A";

    const symbol = isAda ? "✓" : isQaza ? "✓" : isAlert ? "!" : prayer.icon;

    return `
      <article class="${rowClass}" style="${alertStyle}">
        <div
          class="orbit-symbol"
          style="${
            isAlert
              ? "background:#8F1024;color:#FFFFFF;border-color:#FFFFFF55"
              : isQaza
                ? "background:#E58A25;color:#FFFFFF;border-color:#E58A25"
                : ""
          }"
        >${symbol}</div>

        <div class="orbit-prayer-name">
          <strong style="color:${textColor}">${prayer.name}</strong>
          <small style="color:${mutedColor}">${prayer.en}</small>
          <em style="color:${mutedColor}">${statusText}</em>
        </div>

        ${renderChoices(prayer, status, expired)}

        ${
          isAlert
            ? `<div style="grid-column:1/-1;color:#FFFFFF;font-size:10px;padding:2px 3px 0">
                 <span>●</span> اس نماز کا ریکارڈ مکمل کرنا باقی ہے
               </div>`
            : ""
        }
      </article>
    `;
  }

  function renderPrayers() {
    const day = records.getDay(selectedDate);

    $("prayer-list").innerHTML = prayers
      .map(prayer => renderPrayer(prayer, day))
      .join("");
  }

  function renderWeek() {
    const currentDate = today();
    const days = [];

    for (let index = 6; index >= 0; index--) {
      const date = records.shiftDate(currentDate, -index);
      const summary = records.getDaySummary(date);

      days.push({
        date,
        summary,
        weekday: formatWeekday(date)
      });
    }

    $("week-bars").innerHTML = days.map(day => {
      const completed = day.summary.completed;
      const height = Math.max(4, Math.round((completed / 5) * 61));

      return `
        <div
          class="orbit-week-day"
          title="${day.date}: ${completed}/5"
        >
          <div class="orbit-week-column">
            <div
              class="orbit-week-bar ${day.summary.complete ? "complete" : ""}"
              style="height:${height}px"
            ></div>
          </div>
          <small>${day.weekday}</small>
        </div>
      `;
    }).join("");
  }

  function render() {
    if (!$("prayer-list")) return;

    renderDate();

    const summary = records.getDaySummary(selectedDate);

    renderProgress(summary);
    renderPrayers();
    renderWeek();
  }

  function changeDate(amount) {
    const next = records.shiftDate(selectedDate, amount);

    if (!next || next > today()) return;

    selectedDate = next;
    render();
  }

  function setStatus(key, status) {
    if (!prayerNames[key]) return false;

    let success = false;

    if (status === "ada") {
      success = records.markPrayerAda(selectedDate, key);
    } else if (status === "qaza") {
      success = records.markPrayerQaza(selectedDate, key);
    } else if (status === "not_prayed") {
      success = records.markPrayerNotPrayed(selectedDate, key);
    }

    if (!success) {
      alert(
        "ریکارڈ محفوظ نہیں ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔"
      );
      return false;
    }

    render();
    return true;
  }

  function clearStatus(key) {
    if (!prayerNames[key]) return;

    const confirmed = confirm(
      `${prayerNames[key]} کا موجودہ نشان ہٹا دیں؟`
    );

    if (!confirmed) return;

    const success = records.unmarkPrayer(selectedDate, key);

    if (!success) {
      alert("نشان ہٹایا نہیں جا سکا۔");
      return;
    }

    render();
  }

  $("previous-day").addEventListener("click", () => {
    changeDate(-1);
  });

  $("next-day").addEventListener("click", () => {
    changeDate(1);
  });

  $("prayer-list").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const key = button.dataset.prayer;

    if (!prayerNames[key]) return;

    if (action === "set-status") {
      const status = button.dataset.status;
      setStatus(key, status);
      return;
    }

    if (action === "clear") {
      clearStatus(key);
    }
  });

  window.addEventListener("sukoon:prayer-records-updated", () => {
    render();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      records.reconcileExpiredPrayers();
      render();
    }
  });

  // Keep the tracker updated while it remains open.
  window.setInterval(() => {
    records.reconcileExpiredPrayers();
    render();
  }, 30000);

  render();
})();
