
/* =====================================================
   SUKOON — PREMIUM QAZA LEDGER
   Existing prayer_records_v1 data is preserved.
===================================================== */
(() => {
  "use strict";

  const records = window.SukoonPrayerRecords;
  if (!records) {
    console.error("SUKOON: Prayer Records engine not loaded.");
    return;
  }

  const $ = id => document.getElementById(id);
  let activeFilter = "all";

  const prayerNames = {
    fajr: "فجر",
    dhuhr: "ظہر",
    asr: "عصر",
    maghrib: "مغرب",
    isha: "عشاء"
  };

  const prayerEnglish = {
    fajr: "FAJR",
    dhuhr: "DHUHR",
    asr: "ASR",
    maghrib: "MAGHRIB",
    isha: "ISHA"
  };

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[char]);
  }

  function formatDate(value) {
    if (!value) return "درج نہیں";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(value + "T12:00:00")
      : new Date(value);

    if (Number.isNaN(date.getTime())) return "درج نہیں";

    return new Intl.DateTimeFormat("ur-PK", {
      day:"numeric",month:"short",year:"numeric",
      timeZone:"Asia/Karachi"
    }).format(date);
  }

  function formatDateTime(value) {
    if (!value) return "ابھی ادا نہیں ہوئی";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "درج نہیں";

    return new Intl.DateTimeFormat("ur-PK", {
      day:"numeric",month:"short",year:"numeric",
      hour:"numeric",minute:"2-digit",
      timeZone:"Asia/Karachi"
    }).format(date);
  }

  function getStatus(item) {
    if (item.status === "paid") {
      return {
        className:"is-paid",
        label:"قضا ادا",
        icon:"✓",
        detail:`ادائیگی: ${formatDateTime(item.paidAt)}`
      };
    }

    if (item.status === "corrected_to_ada") {
      return {
        className:"is-corrected",
        label:"ریکارڈ درست",
        icon:"✦",
        detail:`اصل ادائیگی: ${formatDateTime(item.correctedAt || item.paidAt)}`
      };
    }

    return {
      className:"is-outstanding",
      label:"قضا باقی",
      icon:"↻",
      detail:"ابھی قضا ادا درج نہیں ہوئی"
    };
  }

  function renderSummary() {
    const summary = records.getQazaSummary();
    const completed = summary.paid + (summary.corrected || 0);
    const percent = summary.total
      ? Math.round(completed / summary.total * 100)
      : 0;

    $("outstanding-count").textContent = summary.outstanding;
    $("paid-count").textContent = summary.paid;
    $("total-count").textContent = summary.total;

    $("qaza-progress-percent").textContent = percent + "%";
    $("qaza-progress").style.setProperty("--done", percent + "%");
    $("qaza-progress-text").textContent =
      `${summary.total} میں سے ${completed} مکمل`;
  }

  function renderRecord(item) {
    const status = getStatus(item);
    const name = prayerNames[item.prayer] || item.prayerName || "نماز";
    const english = prayerEnglish[item.prayer] || "PRAYER";

    const action = item.status === "outstanding"
      ? `<button class="qaza-record-action"
          type="button"
          data-action="pay"
          data-date="${escapeHTML(item.originalDate)}"
          data-prayer="${escapeHTML(item.prayer)}">
          ✓ قضا ادا کریں
        </button>`
      : `<span class="qaza-record-action">✓ محفوظ</span>`;

    return `
      <article class="qaza-record ${status.className}">
        <div class="qaza-record-icon">${status.icon}</div>
        <div class="qaza-record-main">
          <div class="qaza-record-title">
            <strong>${escapeHTML(name)}</strong>
            <small>${english}</small>
            <span class="qaza-status">${status.label}</span>
          </div>
          <div class="qaza-record-meta">
            قضا کی تاریخ: <b>${formatDate(item.originalDate)}</b><br>
            ${status.detail}
          </div>
        </div>
        ${action}
      </article>
    `;
  }

  function renderList() {
    const items = records.getQazaHistory(activeFilter);

    if (!items.length) {
      $("qaza-list").innerHTML = `
        <div class="qaza-empty">
          <strong>✧ کوئی ریکارڈ نہیں</strong>
          اس فلٹر میں فی الحال کوئی قضا نماز موجود نہیں۔
        </div>`;
      return;
    }

    $("qaza-list").innerHTML = items.map(renderRecord).join("");
  }

  function render() {
    renderSummary();
    renderList();
  }

  function setFilter(filter) {
    activeFilter = filter;

    document.querySelectorAll(".qaza-filter").forEach(button => {
      button.classList.toggle("active", button.dataset.filter === filter);
    });

    renderList();
  }

  document.querySelectorAll(".qaza-filter").forEach(button => {
    button.addEventListener("click", () => {
      setFilter(button.dataset.filter);
    });
  });

  $("qaza-list").addEventListener("click", event => {
    const button = event.target.closest('[data-action="pay"]');
    if (!button) return;

    const date = button.dataset.date;
    const prayer = button.dataset.prayer;
    const name = prayerNames[prayer] || "نماز";

    if (!confirm(`${name} کی قضا ادا کرنے کی تصدیق کریں؟`)) return;

    const success = records.markQazaPaid(date, prayer, new Date());

    if (!success) {
      alert("قضا کا ریکارڈ اپڈیٹ نہیں ہو سکا۔ ممکن ہے یہ پہلے ہی ادا ہو چکی ہو۔");
      return;
    }

    render();
  });

  $("manual-qaza-form").addEventListener("submit", event => {
    event.preventDefault();

    const prayer = $("qaza-prayer").value;
    const date = $("qaza-date").value;

    if (!date) {
      alert("قضا نماز کی تاریخ منتخب کریں۔");
      return;
    }

    if (date > records.todayDate()) {
      alert("مستقبل کی تاریخ درج نہیں کی جا سکتی۔");
      return;
    }

    const success = records.addManualQaza(date, prayer);

    if (!success) {
      alert("یہ قضا ریکارڈ شامل نہیں ہو سکا۔ ممکن ہے اس تاریخ کی نماز پہلے سے ریکارڈ میں ہو۔");
      return;
    }

    $("manual-qaza-form").reset();
    $("manual-qaza-form").closest("details").open = false;
    setFilter("all");
    render();

    alert("قضا نماز کا ریکارڈ محفوظ ہو گیا ہے۔");
  });

  window.addEventListener("sukoon:prayer-records-updated", render);

  render();
})();
