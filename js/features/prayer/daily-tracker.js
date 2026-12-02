
/* SUKOON — MODERN COMPACT DAILY TRACKER */
(() => {
  "use strict";

  const records = window.SukoonPrayerRecords;
  if (!records) {
    console.error("SUKOON Prayer Records engine not loaded.");
    return;
  }

  const $ = id => document.getElementById(id);
  let selectedDate = records.todayDate();

  const prayers = [
    {key:"fajr",name:"فجر",english:"FAJR",icon:"☀"},
    {key:"dhuhr",name:"ظہر",english:"DHUHR",icon:"◉"},
    {key:"asr",name:"عصر",english:"ASR",icon:"◒"},
    {key:"maghrib",name:"مغرب",english:"MAGHRIB",icon:"◉"},
    {key:"isha",name:"عشاء",english:"ISHA",icon:"☾"}
  ];

  const prayerNames = Object.fromEntries(
    prayers.map(p => [p.key,p.name])
  );

  function formatDate(dateText) {
    const [y,m,d] = dateText.split("-").map(Number);
    return new Intl.DateTimeFormat("ur-PK", {
      dateStyle:"full"
    }).format(new Date(y,m-1,d));
  }

  function formatTime(value) {
    if (!value) return "";
    return new Intl.DateTimeFormat("ur-PK", {
      hour:"numeric",minute:"2-digit"
    }).format(new Date(value));
  }

  function renderDate() {
    const today = records.todayDate();
    $("selected-date").textContent =
      selectedDate === today ? "آج" : formatDate(selectedDate);
    $("selected-date-hijri").textContent = formatDate(selectedDate);
    $("next-day").disabled = selectedDate >= today;
  }

  function renderProgress(summary) {
    const percent = Math.round((summary.ada / 5) * 100);
    $("progress-count").textContent = `${summary.ada}/5`;
    $("progress-fill").style.width = `${percent}%`;
    $("progress-percent").textContent = `${percent}% مکمل`;
    $("prayer-status").textContent = `${summary.ada} از 5`;
    $("pending-count").textContent = summary.pending;

    const streak = records.getStreak();
    $("current-streak").textContent = streak.current;

    const panel = $("completion-panel");
    if (summary.complete) {
      panel.classList.add("complete");
      $("completion-title").textContent = "ماشاء اللہ! پانچوں نمازیں مکمل";
      $("completion-message").textContent =
        "آج کا مکمل دن آپ کے ریکارڈ میں محفوظ ہے۔";
    } else {
      panel.classList.remove("complete");
      $("completion-title").textContent = "آج کا سفر جاری ہے";
      $("completion-message").textContent =
        `${summary.ada} نمازیں ادا ہوئیں، ${summary.pending} باقی ہیں۔`;
    }
  }

  function renderPrayer(prayer, day) {
    const item = day.prayers[prayer.key];
    const isAda = item.status === "ada";
    const isQaza = item.status === "qaza";

    let action = "";
    if (isAda) {
      action = `<button class="prayer-action done" disabled aria-label="ادا ہو گئی">✓</button>`;
    } else if (isQaza) {
      action = `<button class="prayer-action qaza" data-action="qaza-paid" data-prayer="${prayer.key}">قضا ادا</button>`;
    } else {
      action = `<button class="prayer-action" data-action="ada" data-prayer="${prayer.key}">✓ ادا کی</button>`;
    }

    const statusText = isAda
      ? `ادا ہوگئی · ${formatTime(item.performedAt)}`
      : isQaza
        ? "قضا ریکارڈ میں محفوظ"
        : "ابھی باقی ہے";

    let correction = "";
    if (isQaza) {
      correction = `
        <button class="correction-link" data-action="show-correction" data-prayer="${prayer.key}">
          اسی دن ادا کی تھی؟ ریکارڈ درست کریں
        </button>
        <div class="correction-box" id="correction-${prayer.key}" hidden>
          <label for="correction-time-${prayer.key}">اصل ادائیگی کی تاریخ اور وقت</label>
          <input type="datetime-local" id="correction-time-${prayer.key}" value="${selectedDate}T12:00">
          <button data-action="correct" data-prayer="${prayer.key}">ریکارڈ درست محفوظ کریں</button>
        </div>`;
    }

    return `
      <article class="prayer-row ${isAda?"is-ada":isQaza?"is-qaza":""}">
        <div class="prayer-symbol">${isAda?"✓":prayer.icon}</div>
        <div class="prayer-info">
          <strong>${prayer.name}</strong>
          <small>${prayer.english}</small>
          <span class="prayer-time">${statusText}</span>
        </div>
        ${action}
        ${correction}
      </article>`;
  }

  function renderPrayers() {
    const day = records.getDay(selectedDate);
    $("prayer-list").innerHTML = prayers
      .map(prayer => renderPrayer(prayer,day))
      .join("");
  }

  function renderWeek() {
    const today = records.todayDate();
    const days = [];

    for (let i=6;i>=0;i--) {
      const date = records.shiftDate(today,-i);
      const summary = records.getDaySummary(date);
      const shortDay = new Intl.DateTimeFormat("ur-PK", {
        weekday:"short"
      }).format(new Date(date+"T12:00:00"));

      days.push({date,summary,shortDay});
    }

    $("week-bars").innerHTML = days.map(day => {
      const height = Math.max(4,(day.summary.ada/5)*59);
      const full = day.summary.complete ? "full" : "";
      return `
        <div class="week-day" title="${day.date}: ${day.summary.ada}/5">
          <div class="week-bar-wrap">
            <div class="week-bar ${full}" style="height:${height}px"></div>
          </div>
          <small>${day.shortDay}</small>
        </div>`;
    }).join("");
  }

  function render() {
    renderDate();
    const summary = records.getDaySummary(selectedDate);
    renderProgress(summary);
    renderPrayers();
    renderWeek();
  }

  function changeDate(amount) {
    const next = records.shiftDate(selectedDate,amount);
    if (!next || next > records.todayDate()) return;
    selectedDate = next;
    render();
  }

  $("previous-day").addEventListener("click",()=>changeDate(-1));
  $("next-day").addEventListener("click",()=>changeDate(1));

  $("prayer-list").addEventListener("click",event=>{
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const key = button.dataset.prayer;

    if (action === "show-correction") {
      const box = $(`correction-${key}`);
      if (box) box.hidden = !box.hidden;
      return;
    }

    if (action === "ada") {
      if (!confirm(`${prayerNames[key]} کی نماز ادا کرنے کی تصدیق کریں؟`)) return;
      records.markPrayerAda(selectedDate,key);
      render();
      return;
    }

    if (action === "qaza-paid") {
      if (!confirm(`${prayerNames[key]} کی قضا ادا ہو گئی؟`)) return;
      records.markQazaPaid(selectedDate,key);
      render();
      return;
    }

    if (action === "correct") {
      const input = $(`correction-time-${key}`);
      if (!input?.value) {
        alert("اصل تاریخ اور وقت منتخب کریں۔");
        return;
      }

      const performedAt = new Date(input.value);
      if (Number.isNaN(performedAt.getTime()) || performedAt > new Date()) {
        alert("درست ماضی کی تاریخ اور وقت منتخب کریں۔");
        return;
      }

      if (!confirm("کیا آپ تصدیق کرتے ہیں کہ یہ نماز اسی دن ادا ہوئی تھی؟")) return;
      records.markPrayerAda(selectedDate,key,performedAt);
      render();
    }
  });

  window.addEventListener("sukoon:prayer-records-updated",render);

  document.addEventListener("visibilitychange",()=>{
    if (!document.hidden) {
      records.reconcileExpiredPrayers();
      render();
    }
  });

  render();
})();
