
/* ==================================================
   SUKOON — QAZA PRAYER HISTORY
================================================== */

(() => {
  "use strict";

  const records = window.SukoonPrayerRecords;

  if (!records) {
    console.error("SUKOON Prayer Records not loaded.");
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

  function formatDate(value) {
    if (!value) return "درج نہیں";

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(value + "T12:00:00")
      : new Date(value);

    if (Number.isNaN(date.getTime())) return "درج نہیں";

    return new Intl.DateTimeFormat("ur-PK", {
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(date);
  }

  function formatDateTime(value) {
    if (!value) return "ابھی ادا نہیں ہوئی";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "درج نہیں";

    return new Intl.DateTimeFormat("ur-PK", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  }

  function statusDetails(status) {
    if (status === "paid") {
      return {
        label: "قضا ادا کر دی",
        className: "status-ada"
      };
    }

    if (status === "corrected_to_ada") {
      return {
        label: "اصل ریکارڈ درست کیا گیا",
        className: "status-ada"
      };
    }

    return {
      label: "قضا باقی ہے",
      className: "status-qaza"
    };
  }

  function renderSummary() {
    const summary = records.getQazaSummary();

    $("outstanding-count").textContent = summary.outstanding;
    $("paid-count").textContent = summary.paid;
    $("total-count").textContent = summary.total;
  }

  function renderRecord(item) {
    const status = statusDetails(item.status);
    const name = prayerNames[item.prayer] || item.prayerName || "نماز";

    let paidInformation = "";

    if (item.status === "paid") {
      paidInformation = `
        <p class="prayer-record-time">
          <strong>قضا ادا کرنے کی تاریخ:</strong>
          ${formatDateTime(item.paidAt)}
        </p>
      `;
    }

    if (item.status === "corrected_to_ada") {
      paidInformation = `
        <p class="prayer-record-time">
          <strong>اصل ادائیگی کا وقت:</strong>
          ${formatDateTime(
            item.correctedAt || item.paidAt
          )}
        </p>
      `;
    }

    const action = item.status === "outstanding"
      ? `
        <button class="action-button action-qaza-paid"
          data-action="pay"
          data-id="${item.id}">
          ✓ قضا نماز ادا کر دی
        </button>
      `
      : `<span class="saved-label">✓ ریکارڈ محفوظ ہے</span>`;

    return `
      <article class="prayer-card ${status.className}">
        <div class="prayer-card-top">
          <div class="prayer-name">
            <span class="prayer-card-symbol">۞</span>
            <div>
              <h3>${name}</h3>
              <small>QAZA PRAYER</small>
            </div>
          </div>

          <span class="status-pill">${status.label}</span>
        </div>

        <p class="prayer-record-time">
          <strong>قضا ہونے کی تاریخ:</strong>
          ${formatDate(item.originalDate)}
        </p>

        ${paidInformation}

        <div class="prayer-card-actions">
          ${action}
        </div>
      </article>
    `;
  }

  function renderList() {
    const items = records.getQazaHistory(activeFilter);

    if (!items.length) {
      $("qaza-list").innerHTML = `
        <div class="completion-panel">
          <div class="completion-symbol">✧</div>
          <h2>کوئی ریکارڈ موجود نہیں</h2>
          <p>اس زمرے میں ابھی کوئی قضا نماز درج نہیں ہے۔</p>
        </div>
      `;
      return;
    }

    $("qaza-list").innerHTML = items
      .map(renderRecord)
      .join("");
  }

  function render() {
    renderSummary();
    renderList();
  }

  function setFilter(filter) {
    activeFilter = filter;

    document.querySelectorAll(".qaza-filter").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.filter === filter
      );
    });

    renderList();
  }

  function handleRecordAction(event) {
    const button = event.target.closest("[data-action='pay']");

    if (!button) return;

    const item = records.getQazaHistory("outstanding")
      .find(record => record.id === button.dataset.id);

    if (!item) return;

    const confirmed = confirm(
      `${prayerNames[item.prayer]} کی قضا نماز ادا کرنے کی تصدیق کریں؟`
    );

    if (!confirmed) return;

    const success = records.markQazaPaid(
      item.originalDate,
      item.prayer,
      new Date()
    );

    if (!success) {
      alert("قضا نماز کا ریکارڈ اپ ڈیٹ نہیں ہو سکا۔");
      return;
    }

    render();
  }

  function addManualRecord(event) {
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
      alert("یہ قضا ریکارڈ شامل نہیں ہو سکا۔");
      return;
    }

    $("manual-qaza-form").reset();

    setFilter("all");
    render();

    alert("قضا نماز کا ریکارڈ محفوظ ہو گیا ہے۔");
  }

  document.querySelectorAll(".qaza-filter").forEach(button => {
    button.addEventListener("click", () => {
      setFilter(button.dataset.filter);
    });
  });

  $("qaza-list").addEventListener("click", handleRecordAction);

  $("manual-qaza-form").addEventListener("submit", addManualRecord);

  window.addEventListener(
    "sukoon:prayer-records-updated",
    render
  );

  render();

})();
