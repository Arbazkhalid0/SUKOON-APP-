
/* =========================================
   SUKOON — TASBEEH ENGINE
   Counter, Goals, Dhikr & Daily History
========================================= */

(() => {
  "use strict";

  const STORAGE_KEY = "tasbeeh_v1";

  const DHIKR = {
    subhanallah: {
      name: "SubhanAllah",
      arabic: "سُبْحَانَ اللّٰهِ",
      meaning: "Glory be to Allah"
    },
    alhamdulillah: {
      name: "Alhamdulillah",
      arabic: "الْحَمْدُ لِلّٰهِ",
      meaning: "All praise belongs to Allah"
    },
    allahuakbar: {
      name: "Allahu Akbar",
      arabic: "اللّٰهُ أَكْبَرُ",
      meaning: "Allah is the Greatest"
    },
    astaghfirullah: {
      name: "Astaghfirullah",
      arabic: "أَسْتَغْفِرُ اللّٰهَ",
      meaning: "I seek forgiveness from Allah"
    },
    salawat: {
      name: "Salawat",
      arabic: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ",
      meaning: "Sending blessings upon the Prophet ﷺ"
    }
  };

  const today = () => {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  };

  const freshData = () => ({
    selected: "subhanallah",
    goal: 33,
    customDhikr: [],
    days: {},
    lastAction: null
  });

  function loadData() {
    try {
      const saved = window.SukoonStorage?.get(STORAGE_KEY, null);
      return saved && typeof saved === "object"
        ? { ...freshData(), ...saved }
        : freshData();
    } catch (error) {
      console.error("Tasbeeh storage error:", error);
      return freshData();
    }
  }

  let data = loadData();
  let toastTimer = null;

  function saveData() {
    try {
      window.SukoonStorage?.set(STORAGE_KEY, data);
    } catch (error) {
      console.error("Tasbeeh save error:", error);
    }
  }

  function getDay(date = today()) {
    if (!data.days[date]) {
      data.days[date] = {
        total: 0,
        counts: {},
        sessions: [],
        history: []
      };
    }

    const day = data.days[date];

    day.total = Number(day.total) || 0;
    day.counts ||= {};
    day.sessions ||= [];
    day.history ||= [];

    return day;
  }

  function getCurrentCount() {
    return Number(getDay().counts[data.selected]) || 0;
  }

  function getDhikr(id) {
    return DHIKR[id] ||
      data.customDhikr.find(item => item.id === id) ||
      {
        name: "Personal Dhikr",
        arabic: id,
        meaning: "Your personal remembrance"
      };
  }

  function getAllDhikr() {
    return [
      ...Object.entries(DHIKR).map(([id, item]) => ({
        id,
        ...item
      })),
      ...data.customDhikr
    ];
  }

  function showToast(message) {
    let toast = document.querySelector("#tas-toast, .tas-toast");

    if (!toast) {
      toast = document.createElement("div");
      toast.className = "tas-toast";
      toast.id = "tas-toast";
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  function updateDhikrDisplay() {
    const item = getDhikr(data.selected);

    const arabic = document.querySelector(
      "#dhikr-arabic, #tas-arabic, .tas-arabic"
    );

    const meaning = document.querySelector(
      "#dhikr-meaning, #tas-meaning, .tas-meaning"
    );

    const name = document.querySelector(
      "#selected-dhikr-name, #current-dhikr-name"
    );

    if (arabic) arabic.textContent = item.arabic;
    if (meaning) meaning.textContent = item.meaning;
    if (name) name.textContent = item.name;

    document.querySelectorAll(".tas-dhikr-option").forEach(button => {
      const id =
        button.dataset.dhikr ||
        button.dataset.id ||
        button.getAttribute("data-value");

      button.classList.toggle("active", id === data.selected);
      button.setAttribute(
        "aria-pressed",
        id === data.selected ? "true" : "false"
      );
    });
  }

  function updateGoalDisplay() {
    const count = getCurrentCount();
    const goal = Math.max(1, Number(data.goal) || 33);
    const percentage = Math.min(100, Math.round((count / goal) * 100));
    const remaining = Math.max(0, goal - count);

    const label = document.querySelector("#goal-label");
    const progress = document.querySelector("#goal-progress");
    const remainingEl = document.querySelector("#remaining-count");
    const percentEl = document.querySelector("#progress-percent");

    if (label) label.textContent = `Goal: ${goal}`;
    if (remainingEl) remainingEl.textContent = remaining;
    if (percentEl) percentEl.textContent = `${percentage}%`;

    if (progress) {
      progress.style.width = `${percentage}%`;
      progress.setAttribute("aria-valuenow", percentage);
    }

    document.querySelectorAll(".tas-goal-btn").forEach(button => {
      const value = Number(
        button.dataset.goal ||
        button.dataset.value ||
        button.textContent.match(/\d+/)?.[0]
      );

      button.classList.toggle("active", value === goal);
    });
  }

  function updateSummary() {
    const day = getDay();
    const activeDhikr = Object.values(day.counts)
      .filter(value => Number(value) > 0).length;

    const total = document.querySelector("#today-total");
    const sessions = document.querySelector("#today-sessions");
    const active = document.querySelector("#active-dhikr-count");

    if (total) total.textContent = day.total.toLocaleString();
    if (sessions) sessions.textContent = day.sessions.length;
    if (active) active.textContent = activeDhikr;
  }

  function updateHistory() {
    const container = document.querySelector(
      "#history-list, #tas-history-list, #history-content"
    );

    if (!container) return;

    const dates = Object.keys(data.days)
      .filter(date => data.days[date]?.total > 0)
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 7);

    container.replaceChildren();

    if (!dates.length) {
      const empty = document.createElement("div");
      empty.className = "tas-empty-history";
      empty.textContent = "Your Dhikr journey will appear here.";
      container.appendChild(empty);
      return;
    }

    dates.forEach(date => {
      const day = data.days[date];

      const row = document.createElement("div");
      row.className = "tas-history-row";

      const dateLabel = document.createElement("span");
      dateLabel.textContent = date;

      const totalLabel = document.createElement("strong");
      totalLabel.textContent =
        `${Number(day.total).toLocaleString()} Dhikr`;

      row.append(dateLabel, totalLabel);
      container.appendChild(row);
    });
  }

  function render() {
    const countElement = document.querySelector("#count-value");

    if (countElement) {
      countElement.textContent = getCurrentCount().toLocaleString();
    }

    updateDhikrDisplay();
    updateGoalDisplay();
    updateSummary();
    updateHistory();
  }

  function increment() {
    const day = getDay();
    const previous = Number(day.counts[data.selected]) || 0;

    day.counts[data.selected] = previous + 1;
    day.total += 1;

    if (previous === 0 && !day.sessions.includes(data.selected)) {
      day.sessions.push(data.selected);
    }

    data.lastAction = {
      date: today(),
      dhikr: data.selected
    };

    saveData();
    render();

    if (previous < data.goal && previous + 1 >= data.goal) {
      showToast("Alhamdulillah! Your target is complete.");
    }
  }

  function undo() {
    const action = data.lastAction;

    if (!action) {
      showToast("Nothing to undo.");
      return;
    }

    const day = data.days[action.date];

    if (!day || !day.counts[action.dhikr]) {
      showToast("Nothing to undo.");
      return;
    }

    day.counts[action.dhikr] -= 1;
    day.total = Math.max(0, day.total - 1);

    if (day.counts[action.dhikr] <= 0) {
      delete day.counts[action.dhikr];
      day.sessions = day.sessions.filter(
        id => id !== action.dhikr
      );
    }

    data.lastAction = null;

    saveData();
    render();
    showToast("Last count undone.");
  }

  function resetCounter() {
    if (getCurrentCount() === 0) {
      showToast("Counter is already at zero.");
      return;
    }

    const confirmed = window.confirm(
      "Reset this Dhikr counter to zero? Your daily total will remain saved."
    );

    if (!confirmed) return;

    const day = getDay();
    delete day.counts[data.selected];

    day.sessions = day.sessions.filter(
      id => id !== data.selected
    );

    data.lastAction = null;

    saveData();
    render();
    showToast("Counter reset.");
  }

  function selectDhikr(id) {
    if (!id) return;

    const exists = getAllDhikr().some(item => item.id === id);
    if (!exists) return;

    data.selected = id;
    data.lastAction = null;

    saveData();
    render();
  }

  function selectGoal(value) {
    const goal = Number(value);

    if (!Number.isInteger(goal) || goal < 1 || goal > 1000000) {
      showToast("Enter a valid target.");
      return;
    }

    data.goal = goal;
    saveData();
    render();
    showToast(`Target set to ${goal}.`);
  }

  function addCustomDhikr(arabic, meaning) {
    const phrase = String(arabic || "").trim();

    if (!phrase) {
      showToast("Please enter your Dhikr.");
      return;
    }

    const id = `custom_${Date.now()}`;

    data.customDhikr.push({
      id,
      name: "Personal Dhikr",
      arabic: phrase,
      meaning: String(meaning || "Personal remembrance").trim()
    });

    data.selected = id;

    saveData();
    render();
    showToast("Your Dhikr has been added.");
  }

  function bindEvents() {
    const countButton = document.querySelector("#count-button");
    const undoButton = document.querySelector("#undo-button, #undo-btn");
    const resetButton = document.querySelector("#reset-button, #reset-btn");

    countButton?.addEventListener("click", increment);
    undoButton?.addEventListener("click", undo);
    resetButton?.addEventListener("click", resetCounter);

    document.querySelectorAll(".tas-goal-btn").forEach(button => {
      button.addEventListener("click", () => {
        const value =
          button.dataset.goal ||
          button.dataset.value ||
          button.textContent.match(/\d+/)?.[0];

        selectGoal(value);
      });
    });

    document.querySelectorAll(".tas-dhikr-option").forEach(button => {
      button.addEventListener("click", () => {
        const id =
          button.dataset.dhikr ||
          button.dataset.id ||
          button.getAttribute("data-value");

        selectDhikr(id);
      });
    });

    const goalInput = document.querySelector(
      "#custom-goal, #custom-goal-input"
    );

    const goalButton = document.querySelector(
      "#set-custom-goal, #custom-goal-button"
    );

    goalButton?.addEventListener("click", () => {
      selectGoal(goalInput?.value);
      if (goalInput) goalInput.value = "";
    });

    goalInput?.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        selectGoal(goalInput.value);
        goalInput.value = "";
      }
    });

    const customForm = document.querySelector(
      "#custom-dhikr-form, #add-custom-dhikr-form"
    );

    customForm?.addEventListener("submit", event => {
      event.preventDefault();

      const phraseInput = customForm.querySelector(
        "#custom-dhikr-input, input[name='dhikr'], input[type='text']"
      );

      const meaningInput = customForm.querySelector(
        "#custom-dhikr-meaning, input[name='meaning']"
      );

      addCustomDhikr(
        phraseInput?.value,
        meaningInput?.value
      );

      customForm.reset();
    });
  }

  function init() {
    if (!document.querySelector("#count-button")) {
      console.warn("Tasbeeh: counter button not found.");
      return;
    }

    getDay();
    bindEvents();
    render();

    console.log("SUKOON Tasbeeh initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
