
(() => {
  "use strict";

  const storage = window.SukoonStorage;
  const STORAGE_KEY = "azkar_progress_v1";

  const azkarData = {
    morning: {
      title: "صبح کے اذکار",
      items: [
        {
          id: "morning-1",
          arabic: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
          translation: "ہم نے صبح کی اور تمام بادشاہی اللہ ہی کے لیے ہے۔ تمام تعریف اللہ کے لیے ہے۔ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔",
          count: 1,
          reference: "صحیح مسلم: 2723"
        },
        {
          id: "morning-2",
          arabic: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
          translation: "اے اللہ! تیری ہی مدد سے ہم نے صبح کی، تیری ہی مدد سے شام کرتے ہیں، تیرے ہی حکم سے جیتے اور مرتے ہیں، اور تیری ہی طرف دوبارہ اٹھنا ہے۔",
          count: 1,
          reference: "سنن ابی داؤد: 5068"
        },
        {
          id: "morning-3",
          arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
          translation: "اللہ پاک ہے اور اسی کی تعریف ہے۔",
          count: 100,
          reference: "صحیح مسلم: 2692"
        }
      ]
    },

    evening: {
      title: "شام کے اذکار",
      items: [
        {
          id: "evening-1",
          arabic: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
          translation: "ہم نے شام کی اور تمام بادشاہی اللہ ہی کے لیے ہے۔ تمام تعریف اللہ کے لیے ہے۔ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں۔",
          count: 1,
          reference: "صحیح مسلم: 2723"
        },
        {
          id: "evening-2",
          arabic: "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ",
          translation: "اے اللہ! تیری ہی مدد سے ہم نے شام کی، تیری ہی مدد سے صبح کرتے ہیں، تیرے ہی حکم سے جیتے اور مرتے ہیں، اور تیری ہی طرف لوٹ کر جانا ہے۔",
          count: 1,
          reference: "سنن ابی داؤد: 5068"
        },
        {
          id: "evening-3",
          arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
          translation: "اللہ پاک ہے اور اسی کی تعریف ہے۔",
          count: 100,
          reference: "صحیح مسلم: 2692"
        }
      ]
    },

    "after-prayer": {
      title: "نماز کے بعد کے اذکار",
      items: [
        {
          id: "prayer-1",
          arabic: "أَسْتَغْفِرُ اللَّهَ",
          translation: "میں اللہ سے بخشش مانگتا ہوں۔",
          count: 3,
          reference: "صحیح مسلم: 591"
        },
        {
          id: "prayer-2",
          arabic: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
          translation: "اے اللہ! تو ہی سلامتی والا ہے اور تجھ ہی سے سلامتی ہے۔ اے جلال اور عزت والے! تو بہت بابرکت ہے۔",
          count: 1,
          reference: "صحیح مسلم: 591"
        },
        {
          id: "prayer-3",
          arabic: "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَاللَّهُ أَكْبَرُ",
          translation: "اللہ پاک ہے، تمام تعریف اللہ کے لیے ہے اور اللہ سب سے بڑا ہے۔",
          count: 33,
          reference: "صحیح مسلم: 597"
        }
      ]
    },

    sleep: {
      title: "سونے کے اذکار",
      items: [
        {
          id: "sleep-1",
          arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
          translation: "اے اللہ! تیرے نام کے ساتھ میں مرتا اور جیتا ہوں۔",
          count: 1,
          reference: "صحیح بخاری: 6324"
        },
        {
          id: "sleep-2",
          arabic: "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ",
          translation: "اے اللہ! جس دن تو اپنے بندوں کو اٹھائے گا، مجھے اپنے عذاب سے بچانا۔",
          count: 3,
          reference: "سنن ابی داؤد: 5045"
        }
      ]
    },

    wakeup: {
      title: "جاگنے کے اذکار",
      items: [
        {
          id: "wakeup-1",
          arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
          translation: "تمام تعریف اللہ کے لیے ہے جس نے ہمیں موت جیسی نیند کے بعد زندگی عطا فرمائی، اور اسی کی طرف دوبارہ اٹھنا ہے۔",
          count: 1,
          reference: "صحیح بخاری: 6312"
        }
      ]
    },

    daily: {
      title: "روزمرہ کی دعائیں",
      items: [
        {
          id: "daily-1",
          arabic: "بِسْمِ اللَّهِ",
          translation: "اللہ کے نام سے شروع کرتا ہوں۔",
          count: 1,
          reference: "سنن ابی داؤد: 3767 — کھانے سے پہلے"
        },
        {
          id: "daily-2",
          arabic: "رَبِّ زِدْنِي عِلْمًا",
          translation: "اے میرے رب! میرے علم میں اضافہ فرما۔",
          count: 1,
          reference: "سورۃ طٰہٰ: 114"
        }
      ]
    }
  };

  const today = () => {
    const date = new Date();
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  };

  function loadProgress() {
    const saved = storage?.get(STORAGE_KEY, null);

    if (!saved || saved.date !== today()) {
      return { date: today(), counts: {} };
    }

    return saved;
  }

  let progress = loadProgress();
  let activeCategory = "morning";

  const $ = (selector) => document.querySelector(selector);

  function saveProgress() {
    progress.date = today();

    if (storage) {
      storage.set(STORAGE_KEY, progress);
    }
  }

  function getCount(id) {
    return Number(progress.counts[id]) || 0;
  }

  function getTotalCompleted() {
    return Object.values(progress.counts).reduce(
      (total, value) => total + (Number(value) || 0),
      0
    );
  }

  function getTotalTarget() {
    return Object.values(azkarData).reduce(
      (total, category) =>
        total + category.items.reduce((sum, item) => sum + item.count, 0),
      0
    );
  }

  function updateProgress() {
    const completed = Object.values(azkarData).reduce(
      (total, category) =>
        total + category.items.reduce(
          (sum, item) => sum + Math.min(getCount(item.id), item.count),
          0
        ),
      0
    );

    const target = getTotalTarget();
    const percent = target ? Math.round((completed / target) * 100) : 0;

    $("#daily-progress-text").textContent =
      `${completed} / ${target} اذکار مکمل`;

    $("#daily-progress-percent").textContent = `${percent}%`;
    $("#daily-progress-bar").style.width = `${percent}%`;

    $("#daily-progress-ring").style.background =
      `conic-gradient(#c5a36a ${percent * 3.6}deg, rgba(197,163,106,.13) 0deg)`;
  }

  function renderCategory(categoryKey) {
    const category = azkarData[categoryKey];
    if (!category) return;

    activeCategory = categoryKey;

    $("#selected-category-title").textContent = category.title;
    $("#category-count").textContent =
      `${category.items.length} اذکار`;

    document.querySelectorAll(".azkar-category").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.category === categoryKey
      );
    });

    const list = $("#azkar-list");
    list.innerHTML = "";

    category.items.forEach(item => {
      const current = getCount(item.id);
      const complete = current >= item.count;

      const card = document.createElement("article");
      card.className = `azkar-item${complete ? " completed" : ""}`;

      card.innerHTML = `
        <div class="azkar-item-top">
          <span class="azkar-item-number">ذکر</span>
          <span class="azkar-item-status">${complete ? "مکمل ✓" : "جاری ہے"}</span>
        </div>

        <p class="azkar-arabic"></p>
        <p class="azkar-translation"></p>

        <div class="azkar-item-reference"></div>

        <div class="azkar-item-bottom">
          <span class="azkar-target">مطلوبہ تعداد: ${item.count}</span>
          <div class="azkar-counter">
            <button class="azkar-count-button" type="button"
              aria-label="ذکر کی گنتی بڑھائیں"
              ${complete ? "disabled" : ""}>+</button>
            <span class="azkar-current-count">${Math.min(current, item.count)}</span>
            <button class="azkar-undo-button" type="button"
              aria-label="گنتی واپس کریں"
              ${current <= 0 ? "disabled" : ""}>−</button>
          </div>
        </div>

        <div class="azkar-item-track">
          <div class="azkar-item-fill"
            style="width:${Math.min(100, (current / item.count) * 100)}%"></div>
        </div>
      `;

      card.querySelector(".azkar-arabic").textContent = item.arabic;
      card.querySelector(".azkar-translation").textContent = item.translation;
      card.querySelector(".azkar-item-reference").textContent =
        `حوالہ: ${item.reference}`;

      card.querySelector(".azkar-count-button").addEventListener("click", () => {
        const value = getCount(item.id);

        if (value < item.count) {
          progress.counts[item.id] = value + 1;
          saveProgress();
          renderCategory(activeCategory);
          updateProgress();
        }
      });

      card.querySelector(".azkar-undo-button").addEventListener("click", () => {
        const value = getCount(item.id);

        if (value > 0) {
          progress.counts[item.id] = value - 1;
          saveProgress();
          renderCategory(activeCategory);
          updateProgress();
        }
      });

      list.appendChild(card);
    });

    updateProgress();
  }

  function init() {
    document.querySelectorAll(".azkar-category").forEach(button => {
      button.addEventListener("click", () => {
        renderCategory(button.dataset.category);
      });
    });

    renderCategory("morning");
    updateProgress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
