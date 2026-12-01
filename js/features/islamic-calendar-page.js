
/* SUKOON — Islamic & Gregorian Calendar Page */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const HIJRI_MONTHS = [
    '', 'محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول',
    'جمادی الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'
  ];
  const GREGORIAN_MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const GREGORIAN_MONTHS_UR = [
    'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون',
    'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'
  ];
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const EVENTS = {
    '1-1': ['اسلامی نیا سال', 'نئے ہجری سال کا آغاز'],
    '1-10': ['یومِ عاشوراء', 'محرم کی دسویں تاریخ؛ روزے کی فضیلت صحیح احادیث میں وارد ہے'],
    '3-12': ['12 ربیع الاول', 'اس تاریخ کے تعین اور اس سے متعلق تقریبات کے بارے میں اہلِ علم میں اختلاف ہے'],
    '7-27': ['27 رجب', 'شبِ معراج کے طور پر معروف؛ اس تاریخ کے قطعی تعین پر اختلاف ہے'],
    '8-15': ['15 شعبان', 'شبِ براءت کے نام سے معروف؛ مخصوص اعمال کی روایات کی صحت الگ مسئلہ ہے'],
    '9-1': ['رمضان کا آغاز', 'روزے کا آغاز معتبر مقامی رویتِ ہلال اور سرکاری اعلان سے متعین ہوگا'],
    '9-27': ['27 رمضان', 'شبِ قدر آخری عشرے کی طاق راتوں میں تلاش کی جاتی ہے؛ 27ویں رات قطعی متعین نہیں'],
    '10-1': ['عیدالفطر', 'عید کی تاریخ مقامی سرکاری چاند کے اعلان سے متعین ہوگی'],
    '12-9': ['یومِ عرفہ', 'حج کا اہم دن؛ غیر حاجی کے روزے کی فضیلت صحیح مسلم میں وارد ہے'],
    '12-10': ['عیدالاضحیٰ', 'عید کی تاریخ مقامی سرکاری چاند کے اعلان سے متعین ہوگی']
  };

  // Every Gregorian month has its own title, palette and illustration symbol.
  const GREGORIAN_THEMES = [
    { title: 'جنوری', subtitle: 'سرد صبحیں، نئی امیدیں', key: 'g-jan', symbol: '❄' },
    { title: 'فروری', subtitle: 'محبت، نرمی اور بہار کی آہٹ', key: 'g-feb', symbol: '✿' },
    { title: 'مارچ', subtitle: 'بہار کی روشنی اور تازگی', key: 'g-mar', symbol: '❀' },
    { title: 'اپریل', subtitle: 'کھلتے پھول اور روشن دن', key: 'g-apr', symbol: '✾' },
    { title: 'مئی', subtitle: 'سنہری دھوپ اور سبزے کی رونق', key: 'g-may', symbol: '☀' },
    { title: 'جون', subtitle: 'گرمی، روشنی اور لمبے دن', key: 'g-jun', symbol: '◉' },
    { title: 'جولائی', subtitle: 'بارش، بادل اور ٹھنڈی ہوا', key: 'g-jul', symbol: '☁' },
    { title: 'اگست', subtitle: 'آزادی، عزم اور سبز رنگ', key: 'g-aug', symbol: '✦' },
    { title: 'ستمبر', subtitle: 'خزاں کی پہلی سنہری جھلک', key: 'g-sep', symbol: '❧' },
    { title: 'اکتوبر', subtitle: 'خزاں، سکون اور نرم دھوپ', key: 'g-oct', symbol: '🍂' },
    { title: 'نومبر', subtitle: 'خنکی، خاموشی اور وقار', key: 'g-nov', symbol: '✧' },
    { title: 'دسمبر', subtitle: 'اختتامِ سال، شکر اور دعا', key: 'g-dec', symbol: '❅' }
  ];

  // Hijri months use a separate set of Islamic editorial illustrations.
  const HIJRI_THEMES = [
    null,
    { title: 'محرم', subtitle: 'حرمت، صبر اور نئے ہجری سال کا آغاز', key: 'h-muharram', symbol: '۞' },
    { title: 'صفر', subtitle: 'توکل، امید اور اللہ پر بھروسا', key: 'h-safar', symbol: '✧' },
    { title: 'ربیع الاول', subtitle: 'سیرت، رحمت اور اچھے اخلاق', key: 'h-rabi1', symbol: 'ﷺ' },
    { title: 'ربیع الثانی', subtitle: 'علم، ذکر اور روحانی تازگی', key: 'h-rabi2', symbol: '❀' },
    { title: 'جمادی الاول', subtitle: 'ثابت قدمی اور خاموش عبادت', key: 'h-jumada1', symbol: '❄' },
    { title: 'جمادی الثانی', subtitle: 'شکر، استقامت اور نیکی', key: 'h-jumada2', symbol: '✿' },
    { title: 'رجب', subtitle: 'احترام، دعا اور عبادت کی تیاری', key: 'h-rajab', symbol: '☾' },
    { title: 'شعبان', subtitle: 'رمضان کی تیاری اور نیکی کی رغبت', key: 'h-shaban', symbol: '✦' },
    { title: 'رمضان', subtitle: 'رحمت، عبادت اور امید', key: 'h-ramadan', symbol: '☪' },
    { title: 'شوال', subtitle: 'شکر، خوشی اور عید', key: 'h-shawwal', symbol: '☼' },
    { title: 'ذوالقعدہ', subtitle: 'امن، وقار اور عبادت', key: 'h-dhulqadah', symbol: '◇' },
    { title: 'ذوالحجہ', subtitle: 'قربانی، اخلاص اور حج', key: 'h-dhulhijjah', symbol: '🕋' }
  ];

  let view = 'both';
  let current = new Date();
  let selected = new Date();
  let hijriMonth = null;
  current.setHours(12, 0, 0, 0);
  current.setDate(1);
  selected.setHours(12, 0, 0, 0);

  const HIJRI_FORMATTERS = ['islamic-umalqura', 'islamic-civil', 'islamic'].map(calendar => {
    try {
      return new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
        timeZone: 'Asia/Karachi', day: 'numeric', month: 'numeric', year: 'numeric'
      });
    } catch (_) {
      return null;
    }
  }).filter(Boolean);
  const HIJRI_CACHE = new Map();

  const pad = n => String(n).padStart(2, '0');
  const iso = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const latinDigits = value => String(value).replace(/[٠-٩۰-۹]/g, digit => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
  });
  const dayAdd = (date, amount) => {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    result.setHours(12, 0, 0, 0);
    return result;
  };

  function parseISO(value) {
    const normalized = latinDigits(value || '');
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(normalized);
    if (!match) return null;
    const date = new Date(+match[1], +match[2] - 1, +match[3], 12);
    return date.getFullYear() === +match[1] && date.getMonth() === +match[2] - 1 && date.getDate() === +match[3]
      ? date : null;
  }

  function adjustedDate(date) {
    const adjustment = window.SukoonHijriCalendar?.getAdjustment?.() ?? 0;
    return dayAdd(date, Number.isInteger(adjustment) ? adjustment : 0);
  }

  function hijriParts(date) {
    const key = iso(date);
    if (HIJRI_CACHE.has(key)) return HIJRI_CACHE.get(key);
    let result = null;
    for (const formatter of HIJRI_FORMATTERS) {
      try {
        const parts = {};
        formatter.formatToParts(date).forEach(part => {
          if (['day', 'month', 'year'].includes(part.type)) parts[part.type] = Number(part.value);
        });
        if (parts.day && parts.month && parts.year) {
          result = { ...parts, estimated: true };
          break;
        }
      } catch (_) {}
    }
    if (HIJRI_CACHE.size > 18000) HIJRI_CACHE.clear();
    HIJRI_CACHE.set(key, result);
    return result;
  }

  function hijriFor(date) {
    const effectiveDate = adjustedDate(date);
    const anchor = window.SukoonStorage?.get('hijri_official_anchor', null);
    if (anchor && /^\d{4}-\d{2}-\d{2}$/.test(anchor.gregorianDate || '') &&
        Number.isInteger(anchor.hijriDay) && Number.isInteger(anchor.hijriMonth) &&
        Number.isInteger(anchor.hijriYear)) {
      const anchorDate = parseISO(anchor.gregorianDate);
      if (anchorDate) {
        const diff = Math.round((new Date(effectiveDate.getFullYear(), effectiveDate.getMonth(), effectiveDate.getDate(), 12) - anchorDate) / 86400000);
        const monthLength = anchor.monthDays === 30 ? 30 : 29;
        const anchoredHijriDay = anchor.hijriDay + diff;
        if (anchoredHijriDay >= 1 && anchoredHijriDay <= monthLength) {
          return {
            day: anchoredHijriDay,
            month: anchor.hijriMonth,
            year: anchor.hijriYear,
            official: true,
            source: 'پاکستان کا سرکاری اعلان'
          };
        }
        // Do not let a conflicting calculated date invent a second start/end
        // for the very Hijri month that the Pakistan announcement has anchored.
        const nearbyEstimate = hijriParts(effectiveDate);
        if (nearbyEstimate && nearbyEstimate.month === anchor.hijriMonth &&
            nearbyEstimate.year === anchor.hijriYear && Math.abs(diff) <= 40) {
          return null;
        }
      }
    }
    const calculated = hijriParts(effectiveDate);
    return calculated ? { ...calculated, official: false, source: 'حسابی تخمینہ' } : null;
  }

  function eventFor(hijri) {
    return hijri ? EVENTS[`${hijri.month}-${hijri.day}`] || null : null;
  }

  function formatGregorian(date) {
    const formatted = new Intl.DateTimeFormat('ur-PK', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi', numberingSystem: 'latn'
    }).format(date);
    return latinDigits(formatted);
  }

  function formatHijri(hijri) {
    return hijri
      ? `${hijri.day} ${HIJRI_MONTHS[hijri.month] || ''} ${hijri.year}ھ`
      : 'ہجری تاریخ دستیاب نہیں';
  }

  function monthTitle(year, month) {
    return `${HIJRI_MONTHS[month] || ''} ${year}ھ`;
  }

  // A Hijri month is at most 30 days away from the selected date's first day.
  function findHijriDate(year, month, day, reference) {
    const base = reference || selected;
    for (let offset = -40; offset <= 40; offset++) {
      const date = dayAdd(base, offset);
      const hijri = hijriFor(date);
      if (hijri && hijri.year === year && hijri.month === month && hijri.day === day) return date;
    }
    return null;
  }

  function initHijriMonth() {
    const hijri = hijriFor(selected);
    hijriMonth = hijri ? { year: hijri.year, month: hijri.month } : null;
  }

  function shiftHijriMonth(delta) {
    if (!hijriMonth) initHijriMonth();
    if (!hijriMonth) return;
    let year = hijriMonth.year;
    let month = hijriMonth.month + delta;
    while (month < 1) { month = 12; year--; }
    while (month > 12) { month = 1; year++; }
    const firstDate = findHijriDate(year, month, 1, selected);
    if (!firstDate) return;
    hijriMonth = { year, month };
    selected = new Date(firstDate);
    current = new Date(selected.getFullYear(), selected.getMonth(), 1, 12);
    render();
  }

  function createDayButton(date, primary, secondary, classes, title) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `ic-day ${classes || ''}`.trim();
    button.dataset.date = iso(date);
    if (title) button.title = title;

    const main = document.createElement('span');
    main.className = 'gday';
    main.textContent = latinDigits(primary);
    button.appendChild(main);

    const sub = document.createElement('span');
    sub.className = 'hday';
    sub.textContent = latinDigits(secondary || '');
    button.appendChild(sub);

    button.addEventListener('click', () => {
      selected = new Date(date);
      selected.setHours(12, 0, 0, 0);
      current = new Date(selected.getFullYear(), selected.getMonth(), 1, 12);
      if (view === 'hijri') initHijriMonth();
      render();
    });
    return button;
  }

  function addBlank(grid) {
    const blank = document.createElement('div');
    blank.className = 'ic-day empty';
    grid.appendChild(blank);
  }

  function renderGrid() {
    const grid = $('ic-calendar-grid');
    grid.innerHTML = '';
    WEEKDAYS.forEach(day => {
      const heading = document.createElement('div');
      heading.className = 'ic-weekday';
      heading.lang = 'en';
      heading.textContent = day;
      grid.appendChild(heading);
    });

    const today = iso(new Date());
    if (view === 'hijri') {
      if (!hijriMonth) initHijriMonth();
      if (!hijriMonth) {
        const message = document.createElement('p');
        message.className = 'ic-no-results';
        message.textContent = 'اس ہجری مہینے کی تاریخ دستیاب نہیں۔';
        grid.appendChild(message);
        return;
      }

      const firstDate = findHijriDate(hijriMonth.year, hijriMonth.month, 1, selected);
      if (!firstDate) {
        const message = document.createElement('p');
        message.className = 'ic-no-results';
        message.textContent = 'اس ہجری مہینے کی تاریخ دستیاب نہیں۔';
        grid.appendChild(message);
        return;
      }
      const offset = firstDate.getDay();
      for (let i = 0; i < offset; i++) addBlank(grid);

      const thirtieth = hijriFor(dayAdd(firstDate, 29));
      const length = thirtieth && thirtieth.year === hijriMonth.year &&
        thirtieth.month === hijriMonth.month && thirtieth.day === 30 ? 30 : 29;

      for (let day = 1; day <= length; day++) {
        const date = dayAdd(firstDate, day - 1);
        const hijri = hijriFor(date);
        const event = eventFor(hijri);
        const key = iso(date);
        const classes = [
          key === today ? 'today' : '',
          key === iso(selected) ? 'selected' : '',
          event ? 'event' : ''
        ].filter(Boolean).join(' ');
        const button = createDayButton(
          date,
          String(day),
          `${date.getDate()} ${GREGORIAN_MONTHS[date.getMonth()].slice(0, 3)}`,
          classes,
          event?.[0]
        );
        if (event) {
          const dot = document.createElement('i');
          dot.className = 'event-dot';
          button.appendChild(dot);
        }
        grid.appendChild(button);
      }

      const remainder = (7 - ((offset + length) % 7)) % 7;
      for (let i = 0; i < remainder; i++) addBlank(grid);
      $('ic-month-heading').textContent = monthTitle(hijriMonth.year, hijriMonth.month);
      $('ic-month-number').textContent = String(hijriMonth.month).padStart(2, '0');
      $('ic-month-name').textContent = HIJRI_MONTHS[hijriMonth.month];
      $('ic-month-year').textContent = String(hijriMonth.year);
      $('ic-hijri-heading').textContent = monthTitle(hijriMonth.year, hijriMonth.month);
      return;
    }

    const year = current.getFullYear();
    const month = current.getMonth();
    const firstDate = new Date(year, month, 1, 12);
    const offset = firstDate.getDay();
    const length = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < offset; i++) addBlank(grid);

    for (let day = 1; day <= length; day++) {
      const date = new Date(year, month, day, 12);
      const hijri = hijriFor(date);
      const event = eventFor(hijri);
      const key = iso(date);
      const classes = [
        key === today ? 'today' : '',
        key === iso(selected) ? 'selected' : '',
        event ? 'event' : ''
      ].filter(Boolean).join(' ');
      const secondary = view === 'gregorian' ? String(day) :
        (hijri ? `${hijri.day} ${HIJRI_MONTHS[hijri.month]}` : '');
      const button = createDayButton(date, String(day), secondary, classes, event?.[0]);
      if (event) {
        const dot = document.createElement('i');
        dot.className = 'event-dot';
        button.appendChild(dot);
      }
      grid.appendChild(button);
    }

    const remainder = (7 - ((offset + length) % 7)) % 7;
    for (let i = 0; i < remainder; i++) addBlank(grid);
    $('ic-month-heading').textContent = `${GREGORIAN_MONTHS[month]} ${year}`;
    $('ic-month-number').textContent = String(month + 1).padStart(2, '0');
    $('ic-month-name').textContent = GREGORIAN_MONTHS[month];
    $('ic-month-year').textContent = String(year);
    const hijri = hijriFor(firstDate);
    $('ic-hijri-heading').textContent = hijri ? monthTitle(hijri.year, hijri.month) : '--';
  }

  function applyEditorialTheme() {
    let theme;
    if (view === 'hijri') {
      theme = HIJRI_THEMES[hijriMonth?.month] || HIJRI_THEMES[1];
    } else {
      theme = GREGORIAN_THEMES[current.getMonth()];
    }
    const editorial = $('ic-editorial');
    editorial.dataset.theme = theme.key;
    $('ic-art-title').textContent = theme.title;
    $('ic-art-subtitle').textContent = theme.subtitle;
    $('ic-art-overline').textContent = view === 'hijri' ? 'SUKOON • HIJRI MONTH' : 'SUKOON • MONTHLY MOMENTS';
    const art = editorial.querySelector('.ic-art-panel');
    if (art) art.dataset.symbol = theme.symbol;
  }

  function showSelected() {
    const hijri = hijriFor(selected);
    const event = eventFor(hijri);
    $('ic-selected-gregorian').textContent = formatGregorian(selected);
    $('ic-selected-hijri').textContent = formatHijri(hijri);
    $('ic-date-source').textContent = hijri?.source || 'تاریخ دستیاب نہیں';
    const detail = $('ic-event-detail');
    detail.hidden = !event;
    detail.innerHTML = '';
    if (event) {
      const title = document.createElement('strong');
      title.textContent = event[0];
      const description = document.createElement('span');
      description.textContent = `${event[1]} — ${hijri?.official ? 'یہ ہجری تاریخ پاکستان کے سرکاری اعلان کے اینکر کے مطابق ہے۔' : 'یہ موقع حسابی ہجری تاریخ کے مطابق شناخت کیا گیا ہے، سرکاری اعلان نہیں۔'}`;
      detail.append(title, description);
    }
  }

  function render() {
    if (view === 'hijri' && !hijriMonth) initHijriMonth();
    applyEditorialTheme();
    renderGrid();
    document.querySelectorAll('[data-view]').forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    showSelected();
  }

  function goTo(date) {
    if (!date) return;
    selected = new Date(date);
    selected.setHours(12, 0, 0, 0);
    current = new Date(selected.getFullYear(), selected.getMonth(), 1, 12);
    const hijri = hijriFor(selected);
    hijriMonth = hijri ? { year: hijri.year, month: hijri.month } : null;
    render();
  }

  function changeMonth(delta) {
    if (view === 'hijri') {
      shiftHijriMonth(delta);
      return;
    }
    current = new Date(current.getFullYear(), current.getMonth() + delta, 1, 12);
    const lastDay = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
    selected = new Date(current.getFullYear(), current.getMonth(), Math.min(selected.getDate(), lastDay), 12);
    render();
  }

  function normalizeSearch(query) {
    return latinDigits(query)
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[،,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function addResult(results, date, label) {
    if (date && !Number.isNaN(date.getTime())) results.push({ date, label });
  }

  function search(query) {
    const q = normalizeSearch(query);
    const box = $('ic-search-results');
    box.innerHTML = '';
    if (q.length < 2) {
      box.hidden = true;
      return;
    }

    const results = [];
    const exact = parseISO(q);
    if (exact) addResult(results, exact, `${formatGregorian(exact)} — ${iso(exact)}`);

    const numeric = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(q);
    if (numeric) {
      const date = parseISO(`${numeric[3]}-${pad(+numeric[2])}-${pad(+numeric[1])}`);
      if (date) addResult(results, date, formatGregorian(date));
    }

    const monthIndex = GREGORIAN_MONTHS.findIndex((month, index) =>
      q.includes(month.toLowerCase()) || q.includes(GREGORIAN_MONTHS_UR[index])
    );
    const yearMatch = q.match(/(?:19\d{2}|20\d{2}|21\d{2})/);
    const year = yearMatch ? Number(yearMatch[0]) : null;
    const dayMatch = q.match(/\b(\d{1,2})\b/);
    if (monthIndex >= 0 && year && dayMatch) {
      const date = parseISO(`${year}-${pad(monthIndex + 1)}-${pad(+dayMatch[1])}`);
      if (date) addResult(results, date, formatGregorian(date));
    } else if (monthIndex >= 0 && year) {
      addResult(results, new Date(year, monthIndex, 1, 12), `${GREGORIAN_MONTHS[monthIndex]} ${year}`);
    }

    const aliases = [
      ['محرم', 'muharram'], ['صفر', 'safar'],
      ['ربیع الاول', 'rabi al-awwal', 'rabi ul awwal'],
      ['ربیع الثانی', 'rabi al-thani', 'rabi ul thani'],
      ['جمادی الاول', 'jumada al-awwal'], ['جمادی الثانی', 'jumada al-thani'],
      ['رجب', 'rajab'], ['شعبان', 'shaban', 'shaaban'], ['رمضان', 'ramadan'],
      ['شوال', 'shawwal'], ['ذوالقعدہ', 'ذو القعدہ', 'dhul qadah', 'dhul-qadah'],
      ['ذوالحجہ', 'ذو الحجہ', 'dhul hijjah', 'dhul-hijjah']
    ];
    const hijriMonthIndex = aliases.findIndex(group => group.some(name => q.includes(name)));
    const numbers = q.match(/\d+/g)?.map(Number) || [];
    if (hijriMonthIndex >= 0 && numbers.length) {
      const hijriDay = numbers.find(number => number >= 1 && number <= 30);
      const hijriYear = numbers.find(number => number >= 1300 && number <= 1600) || null;
      if (hijriDay) {
        const approximateGregorianYear = hijriYear ? hijriYear + 579 : new Date().getFullYear();
        const from = new Date(hijriYear ? approximateGregorianYear - 2 : approximateGregorianYear - 8, 0, 1, 12);
        const to = new Date(hijriYear ? approximateGregorianYear + 2 : approximateGregorianYear + 8, 11, 31, 12);
        for (let date = new Date(from); date <= to; date = dayAdd(date, 1)) {
          const hijri = hijriFor(date);
          if (hijri && hijri.month === hijriMonthIndex + 1 && hijri.day === hijriDay &&
              (!hijriYear || hijri.year === hijriYear)) {
            addResult(results, new Date(date), `${formatHijri(hijri)} — ${formatGregorian(date)} (${hijri.source})`);
          }
        }
      }
    }

    const eventGroups = [
      { names: ['عیدالفطر', 'عید الفطر', 'eid al-fitr', 'eid fitr'], test: h => h.month === 10 && h.day === 1 },
      { names: ['عیدالاضحیٰ', 'عیدالاضحی', 'عید الاضحی', 'eid al-adha'], test: h => h.month === 12 && h.day === 10 },
      { names: ['عید', 'eid'], test: h => (h.month === 10 && h.day === 1) || (h.month === 12 && h.day === 10) },
      { names: ['رمضان', 'ramadan'], test: h => h.month === 9 && (h.day === 1 || h.day === 27) },
      { names: ['عاشوراء', 'عاشورا', 'ashura'], test: h => h.month === 1 && h.day === 10 },
      { names: ['شب قدر', 'شبِ قدر', 'laylat al-qadr', 'laylatul qadr'], test: h => h.month === 9 && h.day === 27 }
    ];
    const matchedGroup = eventGroups.find(group => group.names.some(name => q.includes(name)));
    const hasSpecificHijriDay = numbers.some(number => number >= 1 && number <= 30);
    if (matchedGroup && !(hijriMonthIndex >= 0 && hasSpecificHijriDay)) {
      const fromYear = year || (new Date().getFullYear() - 8);
      const toYear = year || (new Date().getFullYear() + 5);
      const from = new Date(fromYear, 0, 1, 12);
      const to = new Date(toYear, 11, 31, 12);
      for (let date = new Date(from); date <= to; date = dayAdd(date, 1)) {
        const hijri = hijriFor(date);
        if (hijri && matchedGroup.test(hijri)) {
          const event = eventFor(hijri);
          addResult(results, new Date(date), `${event?.[0] || 'اسلامی موقع'} — ${formatGregorian(date)} (${formatHijri(hijri)}، ${hijri.official ? hijri.source : 'حسابی تخمینہ'})`);
        }
      }
    }

    const seen = new Set();
    const unique = results
      .sort((a, b) => a.date - b.date)
      .filter(result => {
        const key = iso(result.date);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    box.hidden = false;
    if (!unique.length) {
      const message = document.createElement('p');
      message.className = 'ic-no-results';
      message.textContent = 'اس تلاش سے کوئی تاریخ نہیں ملی۔';
      box.appendChild(message);
      return;
    }
    unique.slice(0, 20).forEach(result => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = result.label;
      button.addEventListener('click', () => {
        goTo(result.date);
        box.hidden = true;
        $('ic-search').value = result.label;
      });
      box.appendChild(button);
    });
  }

  function showFeature(type) {
    const panel = $('ic-feature-panel');
    const title = $('ic-feature-title');
    const content = $('ic-feature-content');
    content.innerHTML = '';
    panel.hidden = false;
    const paragraph = text => {
      const element = document.createElement('p');
      element.textContent = text;
      content.appendChild(element);
    };

    if (type === 'moon') {
      title.textContent = 'چاند کی معلومات';
      const hijri = hijriFor(selected);
      paragraph(`منتخب تاریخ: ${formatGregorian(selected)}۔ ہجری تاریخ: ${formatHijri(hijri)}۔`);
      paragraph(hijri?.official
        ? 'یہ تاریخ محفوظ سرکاری اعلان کے اینکر کے اندر آتی ہے۔'
        : 'یہ ہجری تاریخ حسابی کیلنڈر کا تخمینہ ہے؛ حقیقی قمری مرحلے یا مقامی رویت کی تصدیق اس صفحے سے نہیں ہوتی۔');
    } else if (type === 'history') {
      title.textContent = 'تاریخی ریکارڈ';
      paragraph('ماضی کی تاریخ تلاش کرنے کے لیے اوپر سرچ استعمال کریں۔ عیسوی تاریخیں کیلنڈر سے ملتی ہیں؛ اسلامی مواقع کی پرانی تاریخیں حسابی تخمینہ ہو سکتی ہیں، انہیں سرکاری تاریخی ریکارڈ نہ سمجھیں۔');
    } else if (type === 'reminder') {
      title.textContent = 'تاریخ محفوظ کریں';
      paragraph(`منتخب تاریخ: ${formatGregorian(selected)} — ${formatHijri(hijriFor(selected))}`);
      const button = document.createElement('button');
      button.className = 'ic-save-current';
      button.textContent = 'اس تاریخ کو محفوظ کریں';
      button.addEventListener('click', () => saveDate(selected));
      content.appendChild(button);
    } else if (type === 'saved') {
      title.textContent = 'محفوظ تاریخیں';
      const stored = window.SukoonStorage?.get('calendar_saved_dates', []) || [];
      const list = Array.isArray(stored) ? stored : [];
      if (!list.length) paragraph('ابھی کوئی تاریخ محفوظ نہیں۔');
      list.forEach(item => {
        if (!item || !item.date) return;
        const row = document.createElement('div');
        row.className = 'ic-saved-item';
        row.textContent = `${latinDigits(item.date)} — ${item.hijri || ''}`;
        content.appendChild(row);
      });
    }
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function saveDate(date) {
    const key = iso(date);
    const stored = window.SukoonStorage?.get('calendar_saved_dates', []) || [];
    const list = Array.isArray(stored) ? stored : [];
    if (!list.some(item => item && item.date === key)) {
      list.push({ date: key, hijri: formatHijri(hijriFor(date)) });
      window.SukoonStorage?.set('calendar_saved_dates', list);
    }
    const content = $('ic-feature-content');
    content.innerHTML = '';
    const message = document.createElement('p');
    message.textContent = 'یہ تاریخ اس ڈیوائس میں محفوظ ہو گئی ہے۔';
    content.appendChild(message);
  }

  function init() {
    const required = [
      'ic-month-heading', 'ic-month-number', 'ic-month-name', 'ic-month-year',
      'ic-hijri-heading', 'ic-editorial', 'ic-art-title', 'ic-art-subtitle',
      'ic-art-overline', 'ic-calendar-grid', 'ic-selected-gregorian', 'ic-selected-hijri',
      'ic-date-source', 'ic-event-detail', 'ic-prev', 'ic-next', 'ic-today',
      'ic-go-date', 'ic-search', 'ic-search-results', 'ic-clear-search',
      'ic-feature-panel', 'ic-feature-title', 'ic-feature-content', 'ic-feature-close'
    ];
    if (required.some(id => !$(id))) {
      console.error('SUKOON calendar: required HTML element missing');
      return;
    }

    initHijriMonth();
    $('ic-prev').addEventListener('click', () => changeMonth(-1));
    $('ic-next').addEventListener('click', () => changeMonth(1));
    $('ic-today').addEventListener('click', () => goTo(new Date()));
    $('ic-go-date').value = iso(new Date());
    $('ic-go-date').addEventListener('change', event => goTo(parseISO(event.target.value)));

    document.querySelectorAll('[data-view]').forEach(button => {
      button.addEventListener('click', () => {
        view = button.dataset.view;
        if (view === 'hijri') initHijriMonth();
        render();
      });
    });

    $('ic-search').addEventListener('input', event => search(event.target.value));
    $('ic-clear-search').addEventListener('click', () => {
      $('ic-search').value = '';
      $('ic-search-results').hidden = true;
    });
    $('ic-feature-close').addEventListener('click', () => { $('ic-feature-panel').hidden = true; });
    document.querySelectorAll('[data-feature]').forEach(button => {
      button.addEventListener('click', () => showFeature(button.dataset.feature));
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.ic-tools')) $('ic-search-results').hidden = true;
    });
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
