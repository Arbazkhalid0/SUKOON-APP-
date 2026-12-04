
/* =====================================================
   SUKOON — DAILY PRAYER TRACKER
   Prayer start lock • Ada • Qaza • Not prayed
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
    { key: "fajr", name: "فجر", en: "FAJR", icon: "☀", timeKey: "Fajr" },
    { key: "dhuhr", name: "ظہر", en: "DHUHR", icon: "◉", timeKey: "Dhuhr" },
    { key: "asr", name: "عصر", en: "ASR", icon: "◒", timeKey: "Asr" },
    { key: "maghrib", name: "مغرب", en: "MAGHRIB", icon: "◉", timeKey: "Maghrib" },
    { key: "isha", name: "عشاء", en: "ISHA", icon: "☾", timeKey: "Isha" }
  ];

  const prayerNames = Object.fromEntries(
    prayers.map(prayer => [prayer.key, prayer.name])
  );

  const today = () => records.todayDate();

  function getTimezone() {
    try {
      return window.SukoonStorage?.get("location", null)?.timezone
        || "Asia/Karachi";
    } catch {
      return "Asia/Karachi";
    }
  }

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

  function cleanTime(value) {
    return String(value || "")
      .replace(/\s*\([^)]*\)/g, "")
      .trim()
      .slice(0, 5);
  }

  // موجودہ وقت کو منتخب شہر کے ٹائم زون میں حاصل کریں
  function getCurrentPrayerTime() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: getTimezone(),
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date());

    const result = {};
    parts.forEach(part => {
      if (part.type !== "literal") {
        result[part.type] = Number(part.value);
      }
    });

    return result.hour * 60 + result.minute;
  }

  // نماز کا وقت شروع ہوا یا نہیں؟
  function hasPrayerStarted(prayer, day) {
    if (selectedDate < today()) return true;
    if (selectedDate > today()) return false;

    const prayerTimes = day?.timings?.prayerTimes;
    const timeText = cleanTime(prayerTimes?.[prayer.timeKey]);

    if (!/^\d{2}:\d{2}$/.test(timeText)) {
      return false;
    }

    const [hour, minute] = timeText.split(":").map(Number);

    if (hour > 23 || minute > 59) return false;

    const prayerMinutes = hour * 60 + minute;
    return getCurrentPrayerTime() >= prayerMinutes;
  }

  function isExpired(record) {
    return [
      "unmarked",
      "not_prayed",
      "qaza"
    ].includes(getStatus(record)) || selectedDate < today();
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

  function choiceButtonStyle(background, selected = false) {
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

  // نماز شروع ہونے سے پہلے غیر فعال دائرہ
  function renderLockedButton(prayer) {
    return `
      <button
        type="button"
        class="orbit-check"
        disabled
        aria-label="${prayer.name} کا وقت ابھی شروع نہیں ہوا"
        title="نماز کا وقت ابھی شروع نہیں ہوا"
        style="
          background:#F1EADF;
          border:1px solid #E4D8C7;
          color:#B8AA96;
          opacity:.65;
          cursor:not-allowed;
        "
      ></button>
    `;
  }

  // وقت شروع ہونے کے بعد خالی دائرہ یا ٹِک
  function renderAdaCircle(prayer, selected) {
    return `
      <button
        type="button"
        class="orbit-check ${selected ? "checked" : ""}"
        data-action="${selected ? "clear" : "set-status"}"
        data-status="ada"
        data-prayer="${prayer.key}"
        aria-label="${prayer.name} ${selected ? "کا نشان ہٹائیں" : "ادا کی"}"
        title="${selected ? "نشان ہٹائیں" : "ادا کی"}
        "
        style="
          width:42px;
          height:42px;
          border-radius:50%;
          display:grid;
          place-items:center;
          background:${selected ? "#218653" : "#FBF7F0"};
          border:2px solid ${selected ? "#218653" : "#D6C4A9"};
          color:${selected ? "#FFFFFF" : "transparent"};
          font-size:23px;
          font-weight:800;
          cursor:pointer;
        "
      >${selected ? "✓" : ""}</button>
    `;
  }

  // وقت ختم ہونے کے بعد تین انتخاب
  function renderExpiredChoices(prayer, status) {
    return `
      <div
        class="orbit-choice-group"
        style="
          display:flex;
          gap:5px;
          align-items:center;
          justify-content:flex-end;
          flex-wrap:wrap;
        "
      >
        <button
          type="button"
          data-action="set-status"
          data-status="ada"
          data-prayer="${prayer.key}"
          style="${choiceButtonStyle("#218653", status === "ada")}"
        >ادا</button>

        <button
          type="button"
          data-action="set-status"
          data-status="qaza"
          data-prayer="${prayer.key}"
          style="${choiceButtonStyle("#E58A25", status === "qaza")}"
        >قضا</button>

        <button
          type="button"
          data-action="set-status"
          data-status="not_prayed"
          data-prayer="${prayer.key}"
          style="${choiceButtonStyle("#991F2D", status === "not_prayed")}"
        >نہیں پڑھی</button>
      </div>
    `;
  }

  function renderPrayer(prayer, day) {
    const item = day.prayers[prayer.key] || { status: "pending" };
    const status = getStatus(item);

    const started = hasPrayerStarted(prayer, day);
    const expired = isExpired(item);

    const isAda = status === "ada";
    const isQaza = status === "qaza";
    const isNotPrayed = status === "not_prayed";
    const isAlert = status === "unmarked" || isNotPrayed;

    let statusText = "نماز کا وقت ابھی شروع نہیں ہوا";

    if (started && !expired) statusText = "نماز کا وقت باقی ہے";
    if (isAda) statusText = "وقت پر ادا کی گئی";
    if (isQaza) statusText = "وقت کے بعد ادا کی گئی";
    if (isNotPrayed) statusText = "ابھی نماز نہیں پڑھی";
    if (status === "unmarked") statusText = "ریکارڈ ابھی مکمل نہیں کیا";

    let rowClass = "prayer-orbit-row";
    if (isAda) rowClass += " is-ada";
    if (isQaza) rowClass += " is-qaza";
    if (isAlert) rowClass += " is-unmarked";
    if (!started) rowClass += " is-locked";

    const alertStyle = isAlert
      ? "background:#B5122B;color:#FFFFFF;border-radius:14px;padding:10px;margin:8px 0;border:1px solid #8F1024"
      : isAda
        ? "background:#EAF4ED;border-radius:14px;padding:10px;margin:8px 0"
        : isQaza
          ? "background:#FFF0DF;border-radius:14px;padding:10px;margin:8px 0"
          : "padding:8px 0";

    const textColor = isAlert ? "#FFFFFF" : "#321923";
    const mutedColor = isAlert ? "#FFE2E5" : "#897B7A";

    const symbol = isNotPrayed
      ? "×"
      : status === "unmarked"
        ? "!"
        : isAda || isQaza
          ? "✓"
          : prayer.icon;

    let actionButton;

    if (!started) {
      actionButton = renderLockedButton(prayer);
    } else if (expired) {
      actionButton = renderExpiredChoices(prayer, status);
    } else {
      actionButton = renderAdaCircle(prayer, isAda);
    }

    return `
      <article class="${rowClass}" style="${alertStyle}">
        <div
          class="orbit-symbol"
          style="${
            isAlert
              ? "background:#8F1024;color:#FFFFFF;border-color:#FFFFFF55;font-size:25px;font-weight:800"
              : isQaza
                ? "background:#E58A25;color:#FFFFFF;border-color:#E58A25"
                : isAda
                  ? "background:#218653;color:#FFFFFF;border-color:#218653"
                  : ""
          }"
        >${symbol}</div>

        <div class="orbit-prayer-name">
          <strong style="color:${textColor}">${prayer.name}</strong>
          <small style="color:${mutedColor}">${prayer.en}</small>
          <em style="color:${mutedColor}">${statusText}</em>
        </div>

        ${actionButton}

        ${
          isAlert
            ? `<div style="grid-column:1/-1;color:#FFFFFF;font-size:10px;padding:2px 3px 0">
                 <span>${isNotPrayed ? "×" : "●"}</span>
                 ${isNotPrayed ? "یہ نماز نہیں پڑھی گئی" : "اس نماز کا ریکارڈ مکمل کرنا باقی ہے"}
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

    const day = records.getDay(selectedDate);
    const prayer = prayers.find(item => item.key === key);

    if (!prayer) return false;

    // آج کی نماز کا وقت شروع ہونے سے پہلے ریکارڈ نہ بننے دیں
    if (
      selectedDate === today() &&
      !hasPrayerStarted(prayer, day)
    ) {
      alert("اس نماز کا وقت ابھی شروع نہیں ہوا۔");
      return false;
    }

    let success = false;

    if (status === "ada") {
      success = records.markPrayerAda(selectedDate, key);
    } else if (status === "qaza") {
      success = records.markPrayerQaza(selectedDate, key);
    } else if (status === "not_prayed") {
      success = records.markPrayerNotPrayed(selectedDate, key);
    }

    if (!success) {
      alert("ریکارڈ محفوظ نہیں ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔");
      return false;
    }

    render();
    return true;
  }

  // ٹِک پر دوبارہ کلک کرنے سے اسے ہٹا دیں
  function clearStatus(key) {
    if (!prayerNames[key]) return;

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
    if (!button || button.disabled) return;

    const action = button.dataset.action;
    const key = button.dataset.prayer;

    if (!prayerNames[key]) return;

    if (action === "set-status") {
      setStatus(key, button.dataset.status);
      return;
    }

    if (action === "clear") {
      clearStatus(key);
    }
  });

  window.addEventListener("sukoon:prayer-records-updated", render);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      records.reconcileExpiredPrayers();
      render();
    }
  });

  // وقت بدلنے پر بٹن اور نمازوں کی حالت اپڈیٹ کریں
  window.setInterval(() => {
    records.reconcileExpiredPrayers();
    render();
  }, 30000);

  render();
})();
