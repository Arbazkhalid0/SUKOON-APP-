
/* =====================================================
   SUKOON — DAILY PRAYER TRACKER
   Date Search • Ada / Qaza / Not Prayed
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

  const expiryKeys = {
    fajr: "Sunrise",
    dhuhr: "Asr",
    asr: "Maghrib",
    maghrib: "Isha"
  };

  const prayerNames = Object.fromEntries(
    prayers.map(p => [p.key, p.name])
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

  // Fetch timings for the date currently opened in the tracker.
  const timingCache = new Map();
  const timingRequests = new Map();

  function getSavedLocation() {
    try {
      return window.SukoonStorage?.get("location", null)
        || window.SukoonStorage?.get("sukoon_location", null)
        || null;
    } catch (error) {
      console.error("SUKOON: Location read error", error);
      return null;
    }
  }

  function apiDate(value) {
    const [year, month, day] = value.split("-");
    return `${day}-${month}-${year}`;
  }

  async function fetchTimingsForDate(value, location) {
    const latitude = Number(location?.latitude);
    const longitude = Number(location?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error("Settings میں منتخب لوکیشن کے coordinates دستیاب نہیں۔");
    }

    const cacheKey = `${value}|${latitude}|${longitude}`;

    if (timingCache.has(cacheKey)) {
      return timingCache.get(cacheKey);
    }

    if (timingRequests.has(cacheKey)) {
      return timingRequests.get(cacheKey);
    }

    const request = (async () => {
      const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        method: "1",
        school: "1"
      });

      const url =
        `https://api.aladhan.com/v1/timings/${apiDate(value)}?${params}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("اس تاریخ کے نماز اوقات حاصل نہیں ہو سکے۔");
      }

      const result = await response.json();

      if (result.code !== 200 || !result.data?.timings) {
        throw new Error("نماز کے اوقات کا ڈیٹا درست نہیں ملا۔");
      }

      timingCache.set(cacheKey, result.data.timings);
      return result.data.timings;
    })();

    timingRequests.set(cacheKey, request);

    try {
      return await request;
    } finally {
      timingRequests.delete(cacheKey);
    }
  }

  async function loadSelectedDateTimings() {
    const dateToLoad = selectedDate;
    const message = $("search-message");
    const location = getSavedLocation();

    if (!location) {
      if (message) {
        message.textContent =
          "نماز کے اوقات کے لیے پہلے Settings میں اپنی لوکیشن منتخب کریں۔";
        message.style.color = "#B5122B";
      }
      render();
      return;
    }

    if (message) {
      message.textContent = "اس تاریخ کے نماز اوقات حاصل کیے جا رہے ہیں...";
      message.style.color = "#897B7A";
    }

    try {
      const nextDate = records.shiftDate(dateToLoad, 1);

      const [dayTimings, nextDayTimings] = await Promise.all([
        fetchTimingsForDate(dateToLoad, location),
        fetchTimingsForDate(nextDate, location)
      ]);

      // Save timing metadata only. Existing prayer records remain untouched.
      records.registerDayTimings(
        dateToLoad,
        dayTimings,
        nextDayTimings
      );

      if (selectedDate === dateToLoad) {
        if (message) {
          message.textContent =
            `ریکارڈ: ${formatDate(dateToLoad)} — نماز کے اوقات بھی اپڈیٹ ہو گئے۔`;
          message.style.color = "#218653";
        }
        render();
      }
    } catch (error) {
      console.error("SUKOON tracker timings:", error);

      if (selectedDate === dateToLoad) {
        if (message) {
          message.textContent =
            error.message || "نماز کے اوقات حاصل نہیں ہو سکے۔";
          message.style.color = "#B5122B";
        }
        render();
      }
    }
  }

  function localDateObject(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("ur-PK", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(localDateObject(value));
  }

  function formatWeekday(value) {
    return new Intl.DateTimeFormat("ur-PK", {
      weekday: "short"
    }).format(localDateObject(value));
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

  function timeToMinutes(value) {
    const time = cleanTime(value);

    if (!/^\d{2}:\d{2}$/.test(time)) return null;

    const [hour, minute] = time.split(":").map(Number);

    if (hour > 23 || minute > 59) return null;

    return hour * 60 + minute;
  }

  function getCurrentMinutes() {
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

  function formatClock(value) {
    const minutes = timeToMinutes(value);

    if (minutes === null) return null;

    const date = new Date(Date.UTC(2020, 0, 1, 0, minutes));

    return new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC"
    }).format(date);
  }

  function formatExpiry(expiryAt) {
    if (!expiryAt) return null;

    const date = new Date(expiryAt);

    if (Number.isNaN(date.getTime())) return null;

    return new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: getTimezone()
    }).format(date);
  }

  function hasPrayerStarted(prayer, day) {
    if (selectedDate < today()) return true;
    if (selectedDate > today()) return false;

    const start = timeToMinutes(
      day?.timings?.prayerTimes?.[prayer.timeKey]
    );

    if (start === null) return false;

    return getCurrentMinutes() >= start;
  }

  function hasPrayerExpired(prayer, day) {
    if (selectedDate < today()) return true;
    if (selectedDate > today()) return false;

    const expiry = day?.timings?.expiryAt?.[prayer.key];

    if (expiry) {
      const expiryDate = new Date(expiry);

      if (!Number.isNaN(expiryDate.getTime())) {
        return Date.now() >= expiryDate.getTime();
      }
    }

    return false;
  }

  function getPrayerTimeRange(prayer, day) {
    const timings = day?.timings?.prayerTimes || {};
    const start = formatClock(timings[prayer.timeKey]);

    let end = null;

    if (prayer.key === "isha") {
      end = formatExpiry(day?.timings?.expiryAt?.isha);
    } else {
      const endKey = expiryKeys[prayer.key];
      end = formatClock(timings[endKey]);
    }

    if (!start || !end) {
      return "نماز کے اوقات دستیاب نہیں";
    }

    return `وقت: ${start} سے ${end} تک`;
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

  function buttonStyle(background) {
    return `
      border:0;
      border-radius:10px;
      padding:8px 10px;
      min-width:48px;
      font-size:11px;
      font-weight:800;
      color:#FFFFFF;
      background:${background};
      cursor:pointer;
    `;
  }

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

  function renderCircle(prayer, status) {
    let color = "#218653";
    let symbol = "✓";
    let label = "ادا";

    if (status === "qaza") {
      color = "#E58A25";
      label = "قضا";
    } else if (status === "not_prayed") {
      color = "#B5122B";
      symbol = "×";
      label = "نہیں پڑھی";
    }

    return `
      <button
        type="button"
        data-action="clear"
        data-prayer="${prayer.key}"
        aria-label="${prayer.name} ${label} کا نشان ہٹائیں"
        title="دوبارہ دبانے سے انتخاب ختم ہوگا"
        style="
          width:44px;
          height:44px;
          min-width:44px;
          border-radius:50%;
          display:grid;
          place-items:center;
          border:2px solid ${color};
          background:${color};
          color:#FFFFFF;
          font-size:25px;
          font-weight:800;
          cursor:pointer;
          box-shadow:0 3px 10px ${color}30;
        "
      >${symbol}</button>
    `;
  }

  function renderExpiredChoices(prayer) {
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
          style="${buttonStyle("#218653")}"
        >ادا</button>

        <button
          type="button"
          data-action="set-status"
          data-status="qaza"
          data-prayer="${prayer.key}"
          style="${buttonStyle("#E58A25")}"
        >قضا</button>

        <button
          type="button"
          data-action="set-status"
          data-status="not_prayed"
          data-prayer="${prayer.key}"
          style="${buttonStyle("#B5122B")}"
        >نہیں پڑھی</button>
      </div>
    `;
  }

  function renderPrayer(prayer, day) {
    const item = day.prayers[prayer.key] || { status: "pending" };
    const status = getStatus(item);

    const started = hasPrayerStarted(prayer, day);
    const expired = hasPrayerExpired(prayer, day);

    const selected = ["ada", "qaza", "not_prayed"].includes(status);
    const isNotPrayed = status === "not_prayed";
    const isUnmarked = status === "unmarked";
    const isAlert = isNotPrayed || isUnmarked;

    let statusText = "نماز کا وقت ابھی شروع نہیں ہوا";

    if (started && !expired) statusText = "نماز کا وقت باقی ہے";
    if (status === "ada") statusText = "وقت پر ادا کی گئی";
    if (status === "qaza") statusText = "وقت کے بعد ادا کی گئی";
    if (isNotPrayed) statusText = "یہ نماز نہیں پڑھی گئی";
    if (isUnmarked) statusText = "ریکارڈ مکمل کرنا باقی ہے";

    const timeRange = getPrayerTimeRange(prayer, day);

    let actionButton;

    if (!started) {
      actionButton = renderLockedButton(prayer);
    } else if (selected) {
      actionButton = renderCircle(prayer, status);
    } else if (expired || isUnmarked) {
      actionButton = renderExpiredChoices(prayer);
    } else {
      actionButton = `
        <button
          type="button"
          class="orbit-check"
          data-action="set-status"
          data-status="ada"
          data-prayer="${prayer.key}"
          aria-label="${prayer.name} ادا کی"
          title="نماز ادا کی"
          style="
            width:42px;
            height:42px;
            border-radius:50%;
            background:#FBF7F0;
            border:2px solid #D6C4A9;
            color:transparent;
            cursor:pointer;
          "
        ></button>
      `;
    }

    let rowBackground = "transparent";
    let rowBorder = "transparent";
    let symbol = prayer.icon;
    let symbolBackground = "#F3EBDD";
    let symbolColor = "#896A3F";

    if (status === "ada") {
      symbol = "✓";
      symbolBackground = "#218653";
      symbolColor = "#FFFFFF";
    } else if (status === "qaza") {
      symbol = "✓";
      symbolBackground = "#E58A25";
      symbolColor = "#FFFFFF";
    } else if (isNotPrayed) {
      symbol = "×";
      rowBackground = "#FCE9E9";
      rowBorder = "#EBC5C5";
      symbolBackground = "#B5122B";
      symbolColor = "#FFFFFF";
    } else if (isUnmarked) {
      symbol = "!";
      rowBackground = "#B5122B";
      rowBorder = "#8F1024";
      symbolBackground = "#8F1024";
      symbolColor = "#FFFFFF";
    }

    const textColor = isUnmarked ? "#FFFFFF" : "#321923";
    const mutedColor = isUnmarked ? "#FFE2E5" : "#897B7A";

    return `
      <article
        class="prayer-orbit-row ${status === "ada" ? "is-ada" : ""} ${status === "qaza" ? "is-qaza" : ""} ${isAlert ? "is-unmarked" : ""}"
        style="
          background:${rowBackground};
          border:1px solid ${rowBorder};
          border-radius:${isAlert ? "14px" : "0"};
          padding:${isAlert ? "10px" : "8px 0"};
          margin:${isAlert ? "8px 0" : "0"};
          grid-template-columns:42px minmax(0,1fr) auto;
        "
      >
        <div
          class="orbit-symbol"
          style="
            background:${symbolBackground};
            color:${symbolColor};
            border-color:${rowBorder || "#E9D9BE"};
            font-size:23px;
            font-weight:800;
          "
        >${symbol}</div>

        <div class="orbit-prayer-name">
          <strong style="color:${textColor}">${prayer.name}</strong>
          <small style="color:${mutedColor}">${prayer.en}</small>
          <em style="color:${mutedColor}">${statusText}</em>
          <em style="color:${mutedColor};font-size:9px">${timeRange}</em>
        </div>

        ${actionButton}

        ${
          isNotPrayed
            ? `<div style="grid-column:1/-1;color:#9F2634;font-size:10px;padding:3px">
                 × یہ نماز ابھی تک ادا نہیں ہوئی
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
        <div class="orbit-week-day" title="${day.date}: ${completed}/5">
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
    loadSelectedDateTimings();
  }

  function setStatus(key, status) {
    const prayer = prayers.find(item => item.key === key);

    if (!prayer) return false;

    const day = records.getDay(selectedDate);

    if (!hasPrayerStarted(prayer, day)) {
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
      alert("ریکارڈ محفوظ نہیں ہو سکا۔");
      return false;
    }

    render();
    return true;
  }

  function clearStatus(key) {
    if (!prayerNames[key]) return;

    const success = records.unmarkPrayer(selectedDate, key);

    if (!success) {
      alert("نشان ہٹایا نہیں جا سکا۔");
      return;
    }

    render();
  }

  // Search accepts YYYY-MM-DD, YYYY MM DD,
  // DD-MM-YYYY and DD MM YYYY.
  function parseSearchDate(raw) {
    const value = String(raw || "").trim();
    let match;

    match = value.match(/^(\d{4})[-/ .](\d{1,2})[-/ .](\d{1,2})$/);

    if (match) {
      return makeValidDate(
        Number(match[1]),
        Number(match[2]),
        Number(match[3])
      );
    }

    match = value.match(/^(\d{1,2})[-/ .](\d{1,2})[-/ .](\d{4})$/);

    if (match) {
      return makeValidDate(
        Number(match[3]),
        Number(match[2]),
        Number(match[1])
      );
    }

    return null;
  }

  function makeValidDate(year, month, day) {
    if (
      year < 1900 || month < 1 || month > 12 ||
      day < 1 || day > 31
    ) return null;

    const date = new Date(year, month - 1, day, 12);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) return null;

    const iso =
      `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    if (iso > today()) return null;

    return iso;
  }

  function searchDate() {
    const input = $("search-date");
    const message = $("search-message");

    if (!input || !message) return;

    const result = parseSearchDate(input.value);

    if (!result) {
      message.textContent =
        "درست اور آج سے پرانی تاریخ درج کریں، مثلاً 2024-10-20";
      message.style.color = "#B5122B";
      return;
    }

    selectedDate = result;

    message.textContent = `ریکارڈ: ${formatDate(result)}`;
    message.style.color = "#218653";

    render();
    loadSelectedDateTimings();
  }

  $("search-button")?.addEventListener("click", searchDate);

  $("search-date")?.addEventListener("keydown", event => {
    if (event.key === "Enter") searchDate();
  });

  $("previous-day").addEventListener("click", () => changeDate(-1));
  $("next-day").addEventListener("click", () => changeDate(1));

  $("prayer-list").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button || button.disabled) return;

    const key = button.dataset.prayer;
    const action = button.dataset.action;

    if (!prayerNames[key]) return;

    if (action === "set-status") {
      setStatus(key, button.dataset.status);
    } else if (action === "clear") {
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

  window.setInterval(() => {
    records.reconcileExpiredPrayers();
    render();
  }, 30000);

  render();
  loadSelectedDateTimings();
})();
