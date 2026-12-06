(() => {
  "use strict";

  const STORAGE_KEY = "daily_reflection_v1";
  const storage = window.SukoonStorage;

  const prompts = [
    "آج کون سی بات آپ کے دل کو سکون دے گئی؟",
    "آج آپ نے اپنے بارے میں کون سی نئی بات سیکھی؟",
    "آج آپ کس ایک نعمت پر دل سے شکر ادا کرنا چاہتے ہیں؟",
    "آج آپ نے کس کے ساتھ نرمی یا بھلائی کا معاملہ کیا؟",
    "آج کا کون سا لمحہ آپ دوبارہ جینا چاہیں گے؟",
    "آج کس مشکل نے آپ کو کچھ نیا سکھایا؟",
    "آج آپ نے اپنے دل اور ذہن کو آرام دینے کے لیے کیا کیا؟",
    "کیا آج کوئی ایسی بات ہوئی جس پر آپ کو معافی مانگنی یا معاف کرنا چاہیے؟",
    "آج آپ نے اللہ سے کس بات کی دعا کی؟",
    "آج آپ کس شخص کے لیے دل سے دعا کرنا چاہتے ہیں؟",
    "آج آپ نے اپنی صحت یا آرام کا خیال کیسے رکھا؟",
    "آج آپ کی کون سی چھوٹی کوشش قابلِ قدر تھی؟",
    "آج آپ نے کس فکر کو اللہ کے سپرد کرنے کی کوشش کی؟",
    "آج آپ نے کسی کی بات غور سے کب سنی؟",
    "آج آپ کے دن میں امید کی کرن کہاں نظر آئی؟",
    "آج آپ کس بات پر خود کو معاف کر سکتے ہیں؟",
    "کل آپ کون سا ایک کام پہلے سے بہتر کرنا چاہیں گے؟",
    "آج آپ نے کون سا اچھا ارادہ کیا؟",
    "آج کس چیز نے آپ کو مسکرانے پر مجبور کیا؟",
    "آج آپ نے اپنے وقت کا بہترین استعمال کب کیا؟",
    "آج آپ کس نعمت کو معمولی سمجھ رہے تھے؟",
    "آج آپ نے غصے یا پریشانی کے وقت خود کو کیسے سنبھالا؟",
    "آج آپ کس رشتے کو مزید وقت اور توجہ دینا چاہتے ہیں؟",
    "آج آپ کے دل میں کون سی دعا بار بار آئی؟",
    "آج آپ نے کون سا ایسا کام کیا جس سے کسی کو آسانی ہوئی؟",
    "آج آپ کس بات کو چھوڑ کر آگے بڑھنا چاہتے ہیں؟",
    "آج آپ کے لیے صبر کا مطلب کیا رہا؟",
    "آج آپ نے اپنے مقصد کی طرف کون سا چھوٹا قدم اٹھایا؟",
    "آج آپ کس اچھی عادت کو جاری رکھنا چاہتے ہیں؟",
    "آج کے دن کو ایک جملے میں بیان کریں۔"
  ];

  const $ = (selector) => document.querySelector(selector);
  const dateKey = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const todayKey = dateKey();
  const promptIndex = Math.floor(
    (new Date(new Date().getFullYear(), 0, 0) < new Date()
      ? (new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
      : 1) - 1
  ) % prompts.length;

  let selectedMood = "";
  let journal = loadJournal();

  function loadJournal() {
    let saved = null;
    try {
      saved = storage ? storage.get(STORAGE_KEY, null) : null;
    } catch (error) {
      console.warn("SUKOON reflection: storage read failed", error);
    }
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
      return { entries: {} };
    }
    if (!saved.entries || typeof saved.entries !== "object") {
      saved.entries = {};
    }
    return saved;
  }

  function saveJournal() {
    if (!storage) {
      $("#reflection-save-status").textContent =
        "محفوظ کرنے کا نظام دستیاب نہیں۔ براہِ کرم صفحہ دوبارہ کھولیں۔";
      return false;
    }
    const ok = storage.set(STORAGE_KEY, journal);
    if (!ok) {
      $("#reflection-save-status").textContent =
        "محفوظ نہیں ہو سکا۔ ڈیوائس کی اسٹوریج چیک کریں۔";
    }
    return ok;
  }

  function currentPrompt() {
    return prompts[promptIndex] || prompts[0];
  }

  function formatDate(key, options = {}) {
    const [year, month, day] = key.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat("ur-PK", {
      day: "numeric",
      month: "long",
      year: "numeric",
      ...options
    }).format(date);
  }

  function getTodayEntry() {
    return journal.entries[todayKey] || null;
  }

  function updateCounts() {
    const total = Object.keys(journal.entries).length;
    $("#reflection-entry-count").textContent =
      total ? `${total} محفوظ اندراجات` : "آپ کی پہلی عکاسی";
    $("#reflection-history-count").textContent = `${total} اندراجات`;
  }

  function updateCharacterCount() {
    $("#reflection-char-count").textContent =
      `${$("#reflection-answer").value.length} / 5000`;
  }

  function selectMood(mood) {
    selectedMood = mood;
    document.querySelectorAll(".reflection-mood").forEach((button) => {
      const active = button.dataset.mood === mood;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function fillTodayEntry() {
    const entry = getTodayEntry();
    $("#reflection-answer").value = entry?.answer || "";
    selectMood(entry?.mood || "");
    const gratitude = Array.isArray(entry?.gratitude) ? entry.gratitude : [];
    for (let i = 0; i < 3; i += 1) {
      $(`#reflection-gratitude-${i + 1}`).value = gratitude[i] || "";
    }
    updateCharacterCount();
    $("#reflection-save-status").textContent = entry
      ? "آج کی عکاسی پہلے سے محفوظ ہے؛ آپ اسے تبدیل بھی کر سکتے ہیں۔"
      : "آپ کی تحریر اسی ڈیوائس میں محفوظ رہے گی۔";
  }

  function renderHistory() {
    const list = $("#reflection-history-list");
    const entries = Object.entries(journal.entries)
      .filter(([key]) => key !== todayKey)
      .sort(([a], [b]) => b.localeCompare(a));

    list.innerHTML = "";

    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "reflection-empty-state";
      empty.innerHTML = '<span aria-hidden="true">✧</span><p>پچھلے دنوں کی عکاسی یہاں نظر آئے گی۔</p>';
      list.appendChild(empty);
      updateCounts();
      return;
    }

    entries.slice(0, 30).forEach(([key, entry]) => {
      const details = document.createElement("details");
      details.className = "reflection-history-entry";

      const summary = document.createElement("summary");
      const meta = document.createElement("span");
      const date = document.createElement("span");
      date.className = "reflection-history-date";
      date.textContent = formatDate(key);

      const mood = document.createElement("span");
      mood.className = "reflection-history-mood";
      mood.textContent = entry.mood ? `آج کا احساس: ${entry.mood}` : "احساس منتخب نہیں کیا گیا";

      meta.append(date, mood);
      const arrow = document.createElement("span");
      arrow.className = "reflection-history-chevron";
      arrow.textContent = "＋";
      summary.append(meta, arrow);

      const content = document.createElement("div");
      content.className = "reflection-history-content";

      const prompt = document.createElement("p");
      prompt.className = "reflection-history-prompt";
      prompt.textContent = entry.prompt || "";

      const answer = document.createElement("p");
      answer.className = "reflection-history-answer";
      answer.textContent = entry.answer || "کوئی تحریری جواب محفوظ نہیں کیا گیا۔";

      content.append(prompt, answer);

      const gratitude = Array.isArray(entry.gratitude)
        ? entry.gratitude.filter(Boolean)
        : [];
      if (gratitude.length) {
        const ul = document.createElement("ul");
        ul.className = "reflection-history-gratitude";
        gratitude.forEach((item) => {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        });
        content.appendChild(ul);
      }

      details.append(summary, content);
      list.appendChild(details);
    });

    updateCounts();
  }

  function saveToday() {
    const answer = $("#reflection-answer").value.trim();
    const gratitude = [1, 2, 3].map((i) =>
      $(`#reflection-gratitude-${i}`).value.trim()
    );

    if (!answer && !selectedMood && !gratitude.some(Boolean)) {
      $("#reflection-save-status").textContent =
        "پہلے اپنے خیالات، احساس یا کم از کم ایک نعمت درج کریں۔";
      $("#reflection-answer").focus();
      return;
    }

    journal.entries[todayKey] = {
      date: todayKey,
      prompt: currentPrompt(),
      answer,
      mood: selectedMood,
      gratitude,
      updatedAt: new Date().toISOString()
    };

    if (saveJournal()) {
      $("#reflection-save-status").textContent =
        "✓ آج کی عکاسی محفوظ ہو گئی۔ جب چاہیں واپس آ کر پڑھ سکتے ہیں۔";
      renderHistory();
    }
  }

  function init() {
    $("#reflection-today-date").textContent = formatDate(todayKey);
    $("#reflection-prompt-title").textContent = currentPrompt();
    $("#reflection-prompt-number").textContent =
      `${String(promptIndex + 1).padStart(2, "0")} / ${prompts.length}`;

    document.querySelectorAll(".reflection-mood").forEach((button) => {
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => selectMood(button.dataset.mood));
    });

    $("#reflection-answer").addEventListener("input", updateCharacterCount);
    $("#reflection-save-button").addEventListener("click", saveToday);

    fillTodayEntry();
    renderHistory();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
