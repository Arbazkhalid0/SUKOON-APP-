
/* =========================================
   SUKOON — THE ART OF DHIKR
   Tasbeeh Counter & Daily Records
========================================= */

(() => {
  "use strict";

  const STORAGE_KEY = "tasbeeh_v1";

  const PRESET_DHIKR = {
    subhanallah: {
      name: "سُبْحَانَ اللّٰہ",
      arabic: "سُبْحَانَ اللّٰہ",
      translation: "اللہ پاک ہے"
    },
    alhamdulillah: {
      name: "اَلْحَمْدُ لِلّٰہ",
      arabic: "اَلْحَمْدُ لِلّٰہ",
      translation: "تمام تعریفیں اللہ کے لیے ہیں"
    },
    allahuakbar: {
      name: "اَللّٰہُ اَکْبَر",
      arabic: "اَللّٰہُ اَکْبَر",
      translation: "اللہ سب سے بڑا ہے"
    },
    astaghfirullah: {
      name: "اَسْتَغْفِرُ اللّٰہ",
      arabic: "اَسْتَغْفِرُ اللّٰہ",
      translation: "میں اللہ سے مغفرت طلب کرتا ہوں"
    },
    salawat: {
      name: "درود شریف",
      arabic: "اَللّٰہُمَّ صَلِّ عَلٰی مُحَمَّد",
      translation: "اے اللہ! محمد ﷺ پر رحمت نازل فرما"
    }
  };

  const $ = (id) => document.getElementById(id);

  function getToday() {
    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }

  function createFreshData() {
    return {
      selected: "subhanallah",
      goal: 33,
      customDhikr: [],
      days: {},
      lastAction: null
    };
  }

  function loadData() {
    try {
      const saved = window.SukoonStorage
        ? window.SukoonStorage.get(STORAGE_KEY, null)
        : null;

      if (!saved || typeof saved !== "object") {
        return createFreshData();
      }

      return {
        ...createFreshData(),
        ...saved,
        customDhikr: Array.isArray(saved.customDhikr)
          ? saved.customDhikr
          : [],
        days: saved.days && typeof saved.days === "object"
          ? saved.days
          : {}
      };
    } catch (error) {
      console.error("Tasbeeh load error:", error);
      return createFreshData();
    }
  }

  let data = loadData();
  let toastTimer = null;

  function saveData() {
    if (!window.SukoonStorage) {
      console.error("SUKOON storage.js is not available.");
      return false;
    }

    return window.SukoonStorage.set(STORAGE_KEY, data);
  }

  function getDay(date = getToday()) {
    if (!data.days[date]) {
      data.days[date] = {
        total: 0,
        counts: {},
        completedGoals: 0
      };
    }

    const day = data.days[date];

    day.total = Number(day.total) || 0;
    day.counts ||= {};
    day.completedGoals = Number(day.completedGoals) || 0;

    return day;
  }

  function getCurrentCount() {
    const day = getDay();
    return Number(day.counts[data.selected]) || 0;
  }

  function getDhikr(id) {
    if (PRESET_DHIKR[id]) {
      return PRESET_DHIKR[id];
    }

    return data.customDhikr.find(item => item.id === id) || {
      name: "ذاتی ذکر",
      arabic: id,
      translation: "آپ کا ذاتی ذکر"
    };
  }

  function showToast(message) {
    const toast = $("toast-message");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  function updateCounter() {
    const count = $("count-value");

    if (count) {
      count.textContent = getCurrentCount().toLocaleString("en-US");
    }
  }

  function updateSelectedDhikr() {
    const item = getDhikr(data.selected);

    if ($("selected-dhikr-name")) {
      $("selected-dhikr-name").textContent = item.name;
    }

    if ($("dhikr-arabic")) {
      $("dhikr-arabic").textContent = item.arabic;
    }

    if ($("dhikr-translation")) {
      $("dhikr-translation").textContent = item.translation;
    }

    document.querySelectorAll(".dhikr-choice").forEach(button => {
      const selected = button.dataset.id === data.selected;

      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function updateGoal() {
    const count = getCurrentCount();
    const goal = Math.max(1, Number(data.goal) || 33);

    const percentage = Math.min(
      100,
      Math.round((count / goal) * 100)
    );

    const remaining = Math.max(0, goal - count);

    if ($("goal-label")) {
      $("goal-label").textContent = `${goal} مرتبہ`;
    }

    if ($("goal-progress")) {
      $("goal-progress").style.width = `${percentage}%`;
      $("goal-progress").setAttribute("aria-valuenow", percentage);
    }

    if ($("remaining-count")) {
      $("remaining-count").textContent =
        remaining === 0 ? "ہدف مکمل ہو گیا" : `${remaining} باقی`;
    }

    if ($("progress-percent")) {
      $("progress-percent").textContent = `${percentage}%`;
    }

    document.querySelectorAll(".goal-option[data-goal]").forEach(button => {
      const active = Number(button.dataset.goal) === goal;

      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function updateSummary() {
    const day = getDay();

    const activeCount = Object.values(day.counts)
      .filter(count => Number(count) > 0)
      .length;

    if ($("today-total")) {
      $("today-total").textContent = day.total.toLocaleString("en-US");
    }

    if ($("today-sessions")) {
      $("today-sessions").textContent =
        day.completedGoals.toLocaleString("en-US");
    }

    if ($("active-dhikr-count")) {
      $("active-dhikr-count").textContent = activeCount;
    }

    if ($("summary-date")) {
      $("summary-date").textContent = new Date().toLocaleDateString(
        "ur-PK",
        { day: "numeric", month: "short" }
      );
    }
  }

  function updateHistory() {
    const container = $("history-content");
    if (!container) return;

    container.replaceChildren();

    const dates = Object.keys(data.days)
      .filter(date => Number(data.days[date]?.total) > 0)
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 30);

    if (!dates.length) {
      const empty = document.createElement("p");
      empty.textContent = "ابھی کوئی ریکارڈ موجود نہیں۔";
      empty.className = "history-empty";
      container.appendChild(empty);
      return;
    }

    dates.forEach(date => {
      const day = data.days[date];

      const row = document.createElement("div");
      row.className = "history-row";

      const dateText = document.createElement("span");
      dateText.textContent = date;

      const totalText = document.createElement("strong");
      totalText.textContent =
        `${Number(day.total).toLocaleString("en-US")} اذکار`;

      row.append(dateText, totalText);
      container.appendChild(row);
    });
  }

  function render() {
    updateCounter();
    updateSelectedDhikr();
    updateGoal();
    updateSummary();
    updateHistory();
  }

  function incrementCounter() {
    const day = getDay();
    const previousCount = Number(day.counts[data.selected]) || 0;
    const nextCount = previousCount + 1;
    const goalCompleted =
      previousCount < data.goal && nextCount >= data.goal;

    day.counts[data.selected] = nextCount;
    day.total += 1;

    if (goalCompleted) {
      day.completedGoals += 1;
    }

    data.lastAction = {
      date: getToday(),
      dhikr: data.selected,
      goalCompleted
    };

    saveData();
    render();

    if (goalCompleted) {
      showToast("الحمدللہ! آپ کا ہدف مکمل ہو گیا۔");
    }
  }

  function undoCounter() {
    const action = data.lastAction;

    if (!action) {
      showToast("واپس کرنے کے لیے کوئی عمل موجود نہیں۔");
      return;
    }

    const day = data.days[action.date];

    if (!day || !Number(day.counts[action.dhikr])) {
      showToast("واپس کرنے کے لیے کوئی عمل موجود نہیں۔");
      return;
    }

    day.counts[action.dhikr] -= 1;
    day.total = Math.max(0, day.total - 1);

    if (action.goalCompleted) {
      day.completedGoals = Math.max(0, day.completedGoals - 1);
    }

    if (day.counts[action.dhikr] <= 0) {
      delete day.counts[action.dhikr];
    }

    data.lastAction = null;

    saveData();
    render();
    showToast("آخری گنتی واپس ہو گئی۔");
  }

  function resetCounter() {
    const currentCount = getCurrentCount();

    if (currentCount === 0) {
      showToast("کاؤنٹر پہلے ہی صفر ہے۔");
      return;
    }

    if (!window.confirm(
      "کیا اس ذکر کا کاؤنٹر صفر کرنا چاہتے ہیں؟ آج کا مجموعی ریکارڈ محفوظ رہے گا۔"
    )) {
      return;
    }

    const day = getDay();

    day.total = Math.max(0, day.total - currentCount);
    delete day.counts[data.selected];

    data.lastAction = null;

    saveData();
    render();
    showToast("کاؤنٹر صفر کر دیا گیا۔");
  }

  function selectDhikr(id) {
    if (!id) return;

    const exists = PRESET_DHIKR[id] ||
      data.customDhikr.some(item => item.id === id);

    if (!exists) return;

    data.selected = id;
    data.lastAction = null;

    saveData();
    render();
  }

  function selectGoal(value) {
    const goal = Number(value);

    if (!Number.isInteger(goal) || goal < 1 || goal > 100000) {
      showToast("براہ کرم 1 سے 100000 تک درست ہدف لکھیں۔");
      return false;
    }

    data.goal = goal;

    saveData();
    render();
    showToast(`نیا ہدف ${goal} مقرر ہو گیا۔`);

    return true;
  }

  function addCustomDhikr() {
    const nameInput = $("custom-dhikr-name");
    const meaningInput = $("custom-dhikr-meaning");

    const phrase = nameInput?.value.trim();

    if (!phrase) {
      showToast("اپنا ذکر لکھیں۔");
      return;
    }

    const id = `custom_${Date.now()}`;

    data.customDhikr.push({
      id,
      name: phrase,
      arabic: phrase,
      translation: meaningInput?.value.trim() || "ذاتی ذکر"
    });

    data.selected = id;
    data.lastAction = null;

    saveData();
    render();
    renderCustomDhikr();

    if (nameInput) nameInput.value = "";
    if (meaningInput) meaningInput.value = "";

    $("custom-dhikr-panel").hidden = true;

    showToast("آپ کا ذاتی ذکر محفوظ ہو گیا۔");
  }

  function renderCustomDhikr() {
    const list = document.querySelector(".dhikr-list");
    if (!list) return;

    list.querySelectorAll("[data-custom='true']").forEach(item => {
      item.remove();
    });

    data.customDhikr.forEach(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dhikr-choice";
      button.dataset.id = item.id;
      button.dataset.custom = "true";

      const icon = document.createElement("span");
      icon.className = "choice-icon";
      icon.textContent = "✧";

      const info = document.createElement("span");
      info.className = "choice-info";

      const name = document.createElement("strong");
      name.textContent = item.name;

      const meaning = document.createElement("small");
      meaning.textContent = item.translation;

      info.append(name, meaning);

      const check = document.createElement("span");
      check.className = "choice-check";
      check.textContent = "✓";

      button.append(icon, info, check);

      button.addEventListener("click", () => {
        selectDhikr(item.id);
      });

      list.appendChild(button);
    });

    updateSelectedDhikr();
  }

  function openHistory() {
    $("history-overlay").hidden = false;
    updateHistory();
  }

  function closeHistory() {
    $("history-overlay").hidden = true;
  }

  function bindEvents() {
    $("count-button")?.addEventListener("click", incrementCounter);
    $("undo-count")?.addEventListener("click", undoCounter);
    $("reset-count")?.addEventListener("click", resetCounter);

    document.querySelectorAll(".goal-option[data-goal]").forEach(button => {
      button.addEventListener("click", () => {
        selectGoal(button.dataset.goal);
      });
    });

    $("custom-goal")?.addEventListener("click", () => {
      const panel = $("custom-goal-panel");
      panel.hidden = !panel.hidden;

      if (!panel.hidden) {
        $("custom-goal-value")?.focus();
      }
    });

    $("save-custom-goal")?.addEventListener("click", () => {
      const input = $("custom-goal-value");

      if (selectGoal(input?.value)) {
        input.value = "";
        $("custom-goal-panel").hidden = true;
      }
    });

    $("custom-goal-value")?.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        $("save-custom-goal")?.click();
      }
    });

    document.querySelectorAll(".dhikr-choice[data-id]").forEach(button => {
      button.addEventListener("click", () => {
        selectDhikr(button.dataset.id);
      });
    });

    $("change-dhikr")?.addEventListener("click", () => {
      document.querySelector(".dhikr-library")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });

    $("add-dhikr")?.addEventListener("click", () => {
      const panel = $("custom-dhikr-panel");
      panel.hidden = !panel.hidden;

      if (!panel.hidden) {
        $("custom-dhikr-name")?.focus();
      }
    });

    $("save-custom-dhikr")?.addEventListener("click", addCustomDhikr);

    $("custom-dhikr-name")?.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        addCustomDhikr();
      }
    });

    $("history-open")?.addEventListener("click", openHistory);
    $("history-close")?.addEventListener("click", closeHistory);

    $("history-overlay")?.addEventListener("click", event => {
      if (event.target === $("history-overlay")) {
        closeHistory();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !$("history-overlay").hidden) {
        closeHistory();
      }
    });
  }

  function init() {
    if (!$("count-button")) {
      console.error("Tasbeeh: Counter button was not found.");
      return;
    }

    getDay();
    bindEvents();
    renderCustomDhikr();
    render();
    saveData();

    console.log("SUKOON Tasbeeh ready.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
