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

  // Fixed Hijri-date occasions. Each note deliberately distinguishes
  // established Sunnah from commonly observed or historically disputed dates.
  // Array shape: [title, short note, evidence / date-status note].
  const EVENTS = {
    '1-1': ['اسلامی نیا سال', 'نئے ہجری سال اور محرم کے آغاز کی تاریخ', 'کیلنڈر کی علامتی تاریخ؛ اس دن کیلئے کوئی مخصوص عبادت یہاں مقرر نہیں کی گئی۔'],
    '1-9': ['تاسوعاء — 9 محرم', 'عاشوراء کے ساتھ 9 محرم کا روزہ رکھنے کی نیت', 'صحیح مسلم 1134a میں اگلے سال 9 محرم کا روزہ رکھنے کی خواہش منقول ہے۔'],
    '1-10': ['یومِ عاشوراء — 10 محرم', 'محرم کی دسویں تاریخ؛ روزہ رکھنے کی فضیلت صحیح احادیث میں وارد ہے', 'صحیح مسلم 1162a اور صحیح بخاری 2004۔'],
    '3-12': ['12 ربیع الاول — مشہور تاریخی تاریخ', 'سیرتِ نبوی ﷺ سے وابستہ معروف یادگاری تاریخ', 'تاریخِ ولادت کے قطعی تعین میں اہلِ سیرت کے ہاں اختلاف ہے؛ اسے متفقہ یا شرعی عید نہ سمجھا جائے۔'],
    '7-27': ['27 رجب — شبِ معراج سے منسوب', 'اسراء و معراج کے واقعے کی یاد دلانے والی مشہور تاریخ', 'واقعے کی یہی مخصوص تاریخ قطعی صحیح دلیل سے ثابت نہیں؛ اس رات کیلئے مخصوص عبادت بھی یہاں مقرر نہیں۔'],
    '8-15': ['15 شعبان — نصفِ شعبان', 'نصفِ شعبان کے نام سے معروف رات', 'اس رات کے بارے میں روایات اور مخصوص اعمال کی صحت و حیثیت میں اہلِ علم کا اختلاف ہے؛ ہر مشہور عمل کو سنت نہ سمجھا جائے۔'],
    '9-1': ['رمضان کا آغاز', 'رمضان کے روزوں کا آغاز', 'آغاز پاکستان میں معتبر مقامی رویتِ ہلال اور مرکزی رویتِ ہلال کمیٹی کے اعلان سے متعین ہوگا۔'],
    '9-17': ['غزوۂ بدر — 17 رمضان', 'سیرت کی کتابوں میں غزوۂ بدر کی مشہور تاریخی تاریخ', 'یہ تاریخی یادداشت ہے، کوئی سالانہ شرعی تہوار یا مخصوص عبادت کا دن نہیں۔'],
    '9-21': ['آخری عشرہ — طاق راتوں میں شبِ قدر تلاش کریں', 'رمضان کی 21ویں رات', 'صحیح بخاری 2017: شبِ قدر کو آخری عشرے کی طاق راتوں میں تلاش کرنے کی ہدایت ہے؛ یہ قطعی اعلان نہیں۔'],
    '9-23': ['آخری عشرہ — طاق راتوں میں شبِ قدر تلاش کریں', 'رمضان کی 23ویں رات', 'صحیح بخاری 2017: شبِ قدر کو آخری عشرے کی طاق راتوں میں تلاش کرنے کی ہدایت ہے؛ یہ قطعی اعلان نہیں۔'],
    '9-25': ['آخری عشرہ — طاق راتوں میں شبِ قدر تلاش کریں', 'رمضان کی 25ویں رات', 'صحیح بخاری 2017: شبِ قدر کو آخری عشرے کی طاق راتوں میں تلاش کرنے کی ہدایت ہے؛ یہ قطعی اعلان نہیں۔'],
    '9-27': ['آخری عشرہ — طاق راتوں میں شبِ قدر تلاش کریں', 'رمضان کی 27ویں رات', 'صحیح بخاری 2017: شبِ قدر کو آخری عشرے کی طاق راتوں میں تلاش کرنے کی ہدایت ہے؛ 27ویں رات کو قطعی شبِ قدر قرار نہیں دیا گیا۔'],
    '9-29': ['آخری عشرہ — طاق راتوں میں شبِ قدر تلاش کریں', 'رمضان کی 29ویں رات', 'صحیح بخاری 2017: شبِ قدر کو آخری عشرے کی طاق راتوں میں تلاش کرنے کی ہدایت ہے؛ یہ قطعی اعلان نہیں۔'],
    '10-1': ['عیدالفطر', 'رمضان کے اختتام پر عیدالفطر', 'عید کی تاریخ پاکستان میں معتبر مقامی رویتِ ہلال اور سرکاری اعلان سے متعین ہوگی۔'],
    '12-1': ['ذوالحجہ کے پہلے دس دن', 'ذوالحجہ کے ابتدائی دس دن نیک اعمال کیلئے فضیلت والے ایام ہیں', 'صحیح بخاری 969 میں ان دنوں کے نیک اعمال کی فضیلت بیان ہوئی ہے؛ تاریخِ آغاز چاند کے اعلان سے متعین ہوگی۔'],
    '12-9': ['یومِ عرفہ — 9 ذوالحجہ', 'حج کا اہم دن؛ غیر حاجی کیلئے اس دن کے روزے کی فضیلت وارد ہے', 'صحیح مسلم 1162a۔ حاجی کے احکام الگ ہیں۔'],
    '12-10': ['عیدالاضحیٰ — 10 ذوالحجہ', 'قربانی اور عید کا دن', 'عید کی تاریخ پاکستان میں معتبر مقامی رویتِ ہلال اور سرکاری اعلان سے متعین ہوگی۔'],
    '12-11': ['ایامِ تشریق — 11 ذوالحجہ', 'کھانے، پینے اور اللہ کے ذکر کے دن', 'صحیح مسلم 1141a؛ ان دنوں کو عام نفلی روزے کے دن نہ سمجھیں۔'],
    '12-12': ['ایامِ تشریق — 12 ذوالحجہ', 'کھانے، پینے اور اللہ کے ذکر کے دن', 'صحیح مسلم 1141a؛ ان دنوں کو عام نفلی روزے کے دن نہ سمجھیں۔'],
    '12-13': ['ایامِ تشریق — 13 ذوالحجہ', 'کھانے، پینے اور اللہ کے ذکر کے دن', 'صحیح مسلم 1141a؛ ان دنوں کو عام نفلی روزے کے دن نہ سمجھیں۔']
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
    const gregorianDate = iso(effectiveDate);

    // Use the shared Hijri service so the home page and calendar always apply
    // the same stored Pakistan official-announcement anchors.
    if (window.SukoonHijriCalendar?.getForGregorian) {
      const shared = window.SukoonHijriCalendar.getForGregorian(gregorianDate);
      if (shared) {
        return {
          day: shared.day,
          month: shared.month,
          year: shared.year,
          official: shared.official === true,
          source: shared.official ? 'پاکستان کا سرکاری اعلان' : 'حسابی تخمینہ'
        };
      }
      return null;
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

  function artworkFor(key) {
    const scenes = {
      'g-jan': `<path d="M35 265 155 95l78 110 65-82 145 142" fill="#d8e8f2" stroke="#fff" stroke-width="5"/><path d="m35 265 120-170 42 60-50 38 58 72z" fill="#6f8da8"/><path d="m155 95 78 110-49-26-32 17-26-42z" fill="#fff"/><path d="M90 265v-70l40-38 40 38v70" fill="#29465e" stroke="#f4d58b" stroke-width="4"/><path d="M112 265v-42q18-30 36 0v42" fill="#d6ad61"/><circle cx="385" cy="72" r="34" fill="#f7df9a"/>`,
      'g-feb': `<path d="M240 275c-60-45-130-89-130-151 0-49 67-67 130 4 63-71 130-53 130-4 0 62-70 106-130 151z" fill="#d95f82" stroke="#f8c8d5" stroke-width="7"/><path d="M240 275q-10-88-75-144m75 144q5-95 78-143" fill="none" stroke="#4d8a67" stroke-width="10"/><circle cx="240" cy="150" r="29" fill="#f6c66f"/><path d="M80 270q55-75 110-30m210 30q-55-75-110-30" fill="none" stroke="#79a77a" stroke-width="9"/>`,
      'g-mar': `<path d="M240 270V145m0 65-75-62m75 92 85-72" stroke="#4f8b65" stroke-width="12" fill="none" stroke-linecap="round"/><g fill="#f4c86f" stroke="#fff2cf" stroke-width="4"><circle cx="165" cy="145" r="25"/><circle cx="325" cy="166" r="25"/><circle cx="240" cy="120" r="29"/></g><g fill="#d76f83"><circle cx="165" cy="145" r="9"/><circle cx="325" cy="166" r="9"/><circle cx="240" cy="120" r="10"/></g><path d="M75 275q35-48 70 0m190 0q35-48 70 0" stroke="#4f8b65" stroke-width="8" fill="none"/>`,
      'g-apr': `<path d="M95 165q145-155 290 0" fill="none" stroke="#f7d27e" stroke-width="14" stroke-linecap="round"/><path d="M95 165q145 165 290 0" fill="#d9e9f2" stroke="#fff" stroke-width="6"/><path d="M240 165v110" stroke="#a77b54" stroke-width="10"/><path d="M70 85 55 110m100-70-12 27m220 0-12 27m75 10-15 25" stroke="#9cc7dc" stroke-width="7" stroke-linecap="round"/><circle cx="240" cy="82" r="28" fill="#f6d27c"/>`,
      'g-may': `<circle cx="240" cy="112" r="62" fill="#f6c65e"/><path d="M240 32v-20m0 200v-20m-80-80h-22m204 0h-22m-136-57-16-16m144 144-16-16m0-112 16-16m-144 144 16-16" stroke="#f6c65e" stroke-width="9" stroke-linecap="round"/><path d="M70 270q80-90 160 0 80-90 180 0" fill="#4e8b60" stroke="#a8c78b" stroke-width="8"/><path d="M135 268v-95m0 45-28-25m28 43 30-30m80 62v-95m0 45-28-25m28 43 30-30" stroke="#d9c17a" stroke-width="8" fill="none"/>`,
      'g-jun': `<circle cx="240" cy="105" r="65" fill="#f5b95d"/><path d="M240 170v95m0-55q-75-70-120-25 55 5 120 45m0-25q75-70 120-25-55 5-120 45" fill="#397d68" stroke="#b7d28b" stroke-width="6"/><path d="M70 270q80-45 170 0 90-45 170 0" fill="none" stroke="#d6b46a" stroke-width="10"/><path d="M85 270q-5-45 28-65m282 65q5-45-28-65" fill="none" stroke="#397d68" stroke-width="8"/>`,
      'g-jul': `<path d="M105 125q-25-55 45-65 40-75 105-20 80-20 90 55 75 10 45 75H110q-55-5-5-45z" fill="#d9e9f2" stroke="#fff" stroke-width="7"/><path d="m155 190-20 65m80-65-20 65m80-65-20 65m80-65-20 65" stroke="#78b7d3" stroke-width="9" stroke-linecap="round"/><path d="M75 278q80-40 165 0 85-40 165 0" fill="none" stroke="#4d927d" stroke-width="10"/>`,
      'g-aug': `<path d="M100 265V75h280v190z" fill="#1c6a50" stroke="#e7c66e" stroke-width="8"/><path d="M100 75h280v95H100z" fill="#f2eee0"/><path d="M100 170h280v95H100z" fill="#287e57"/><circle cx="250" cy="170" r="48" fill="none" stroke="#d9c16e" stroke-width="5"/><path d="M270 130a48 48 0 1 0 0 80 39 39 0 1 1 0-80" fill="#d9c16e"/><g fill="#d9c16e"><path d="m320 120 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z"/></g>`,
      'g-sep': `<path d="M240 270V100" stroke="#74583c" stroke-width="13"/><path d="M240 155q-110-95-135-25 45 70 135 25m0 30q100-100 140-25-50 65-140 25" fill="#b97b42" stroke="#e6bd79" stroke-width="6"/><path d="M90 275q150-40 300 0" fill="none" stroke="#b78b4f" stroke-width="9"/><g fill="#d7a65f"><circle cx="145" cy="240" r="12"/><circle cx="335" cy="240" r="12"/><circle cx="240" cy="260" r="12"/></g>`,
      'g-oct': `<path d="M240 275V105" stroke="#72533d" stroke-width="12"/><path d="M240 105q-130-65-145 35 55 50 145-5 90 55 145 5-15-100-145-35" fill="#c87543" stroke="#f1c17d" stroke-width="6"/><path d="M240 150q-100-20-120 55 70 35 120-20 50 55 120 20-20-75-120-55" fill="#dba75e"/><path d="M70 278q170-35 340 0" fill="none" stroke="#8c6747" stroke-width="9"/>`,
      'g-nov': `<path d="M120 265V145q0-90 120-90t120 90v120" fill="#34526b" stroke="#e6c57c" stroke-width="8"/><path d="M160 265v-100q0-60 80-60t80 60v100" fill="#1e354c" stroke="#d5ae65" stroke-width="6"/><path d="M210 265v-55q30-55 60 0v55" fill="#e5b95e"/><circle cx="240" cy="35" r="20" fill="#f4d991"/>`,
      'g-dec': `<path d="M240 35 105 270h270z" fill="#2e685f" stroke="#d8c17c" stroke-width="7"/><path d="M240 82 145 255h190z" fill="#3f8a76"/><path d="M240 140 180 255h120z" fill="#24594f"/><g fill="#f1d68e"><circle cx="240" cy="112" r="8"/><circle cx="195" cy="190" r="7"/><circle cx="285" cy="210" r="7"/><circle cx="240" cy="250" r="8"/></g><path d="M220 270h40v-30h-40z" fill="#8b6042"/>`,
      'h-muharram': `<path d="M85 270V150q0-145 155-145t155 145v120" fill="#263044" stroke="#d6b66d" stroke-width="9"/><path d="M130 270V155q0-105 110-105t110 105v115" fill="#111c2c" stroke="#f0d48b" stroke-width="4"/><path d="M170 160h140v72H170z" fill="#8c243b"/><path d="M190 182h100" stroke="#e6c982" stroke-width="5"/><path d="M240 70v65" stroke="#e6c982" stroke-width="5"/><circle cx="240" cy="45" r="17" fill="#e6c982"/>`,
      'h-safar': `<path d="M65 255q80-80 160-5 80-75 190 5" fill="#b58c5b" stroke="#f0d7a2" stroke-width="7"/><path d="M105 230 145 130l42 100m70 0 42-100 42 100" fill="#d5b27a" stroke="#f4e2bd" stroke-width="5"/><path d="M160 135q25-65 50 0m80 0q25-65 50 0" fill="none" stroke="#704c38" stroke-width="8"/><path d="M195 160h90v60h-90z" fill="#315e60"/><path d="M205 160q35-45 70 0" fill="#d4b16d"/>`,
      'h-rabi1': `<path d="M240 270V130" stroke="#4d8066" stroke-width="11"/><g fill="#d78b9b" stroke="#f5d2d6" stroke-width="4"><circle cx="240" cy="95" r="32"/><circle cx="205" cy="120" r="26"/><circle cx="275" cy="120" r="26"/><circle cx="220" cy="65" r="24"/><circle cx="260" cy="65" r="24"/></g><circle cx="240" cy="98" r="13" fill="#e9c36f"/><path d="M240 190q-70-50-90 5 45 30 90-5m0 35q70-50 90 5-45 30-90-5" fill="#5b9a73"/>`,
      'h-rabi2': `<path d="M95 250h290" stroke="#d9bb78" stroke-width="9"/><path d="M125 245V115q0-85 115-85t115 85v130" fill="#324d6a" stroke="#e5c77c" stroke-width="7"/><path d="M170 245V125q0-55 70-55t70 55v120" fill="#1e334d"/><path d="M205 245v-75q35-65 70 0v75" fill="#d6b36d"/><path d="M240 75v-30" stroke="#f4d995" stroke-width="5"/>`,
      'h-jumada1': `<path d="M60 260 150 100l70 110 65-90 135 140" fill="#dcebf1" stroke="#fff" stroke-width="6"/><path d="m150 100 70 110-52-24-28 22-28-37z" fill="#7396a7"/><path d="M240 265V170" stroke="#70533f" stroke-width="10"/><path d="M240 190q-60-55-85-15 30 40 85 15m0 35q60-55 85-15-30 40-85 15" fill="#7d9c7d"/>`,
      'h-jumada2': `<path d="M240 270V105" stroke="#6d543d" stroke-width="13"/><path d="M240 155q-115-105-150-25 55 70 150 25m0 25q115-105 150-25-55 70-150 25" fill="#79a77b" stroke="#c4d7a1" stroke-width="6"/><g fill="#e6c779"><circle cx="130" cy="225" r="12"/><circle cx="350" cy="225" r="12"/><circle cx="240" cy="250" r="13"/></g>`,
      'h-rajab': `<path d="M95 270V155q0-120 145-120t145 120v115" fill="#25345d" stroke="#d8bd79" stroke-width="8"/><path d="M145 270V160q0-75 95-75t95 75v110" fill="#334779"/><path d="M240 270v-75q28-45 56 0v75" fill="#e4c37a"/><path d="M330 75a44 44 0 1 0 0 78 36 36 0 1 1 0-78" fill="#f6df9c"/>`,
      'h-shaban': `<path d="M240 45 300 125 240 205 180 125z" fill="#d9a85f" stroke="#ffe6ac" stroke-width="6"/><path d="M240 205v60" stroke="#e8c77f" stroke-width="8"/><path d="M210 265h60" stroke="#e8c77f" stroke-width="8"/><path d="M180 125h120" stroke="#fff0c9" stroke-width="4"/><circle cx="240" cy="125" r="28" fill="#fff0c9"/><path d="M240 100q-22 25 0 50 22-25 0-50" fill="#bd7c43"/>`,
      'h-ramadan': `<path d="M65 270V150q0-135 175-135t175 135v120" fill="#173e43" stroke="#e8c779" stroke-width="8"/><path d="M115 270V160q0-90 125-90t125 90v110" fill="#22665d"/><path d="M195 270v-85q45-65 90 0v85" fill="#f0d28a"/><path d="M335 55a42 42 0 1 0 0 74 34 34 0 1 1 0-74" fill="#ffe7a5"/><g fill="#f8e2a1"><circle cx="135" cy="65" r="5"/><circle cx="365" cy="105" r="5"/><circle cx="240" cy="35" r="5"/></g>`,
      'h-shawwal': `<path d="M240 65a88 88 0 1 0 0 176 72 72 0 1 1 0-176" fill="#f1ce78"/><path d="M80 270q70-60 140 0 70-60 140 0" fill="none" stroke="#5b9a79" stroke-width="10"/><g fill="#d88a9b"><circle cx="130" cy="225" r="10"/><circle cx="350" cy="225" r="10"/><circle cx="240" cy="245" r="10"/></g><path d="M190 120h100" stroke="#f8e6b4" stroke-width="5"/>`,
      'h-dhulqadah': `<path d="M90 270V150q0-110 150-110t150 110v120" fill="#315d57" stroke="#e5c77c" stroke-width="8"/><path d="M140 270V160q0-70 100-70t100 70v110" fill="#477b6b"/><path d="M205 270v-70q35-45 70 0v70" fill="#e4c37b"/><path d="M70 280h340" stroke="#e6ca88" stroke-width="7"/>`,
      'h-dhulhijjah': `<path d="M120 105h240v155H120z" fill="#171b24" stroke="#d8bd79" stroke-width="8"/><path d="M120 135h240v22H120z" fill="#d7b46b"/><path d="M145 180h190v80H145z" fill="#202735"/><path d="M240 180v80" stroke="#d8bd79" stroke-width="5"/><path d="M85 270h310" stroke="#e5c77c" stroke-width="9"/><path d="M240 55v45" stroke="#d8bd79" stroke-width="5"/><path d="M215 70q25-35 50 0" fill="none" stroke="#d8bd79" stroke-width="5"/>`
    };
    const scene = scenes[key] || scenes['h-ramadan'];
    return `<svg class="ic-month-art" viewBox="0 0 480 320" role="img" aria-label="مہینے کی خصوصی تصویر" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="icArtBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--art-a)"/><stop offset="1" stop-color="var(--art-b)"/></linearGradient>
        <radialGradient id="icArtGlow"><stop offset="0" stop-color="#fff5c9" stop-opacity=".8"/><stop offset="1" stop-color="#fff5c9" stop-opacity="0"/></radialGradient>
        <filter id="icArtShadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      <rect width="480" height="320" fill="url(#icArtBg)"/>
      <circle cx="365" cy="75" r="110" fill="url(#icArtGlow)"/>
      <g fill="none" stroke="#f6e2a7" stroke-opacity=".35"><circle cx="240" cy="160" r="142"/><circle cx="240" cy="160" r="158"/><path d="M0 35H480M0 285H480"/></g>
      <path d="M0 290Q120 255 240 290T480 290V320H0Z" fill="#152d35" opacity=".22"/>
      <g transform="translate(0 0)" stroke-linejoin="round" stroke-linecap="round">${scene}</g>
      <g fill="#fff0c2"><circle cx="55" cy="55" r="3"/><circle cx="420" cy="40" r="3"/><circle cx="405" cy="190" r="2"/><circle cx="72" cy="190" r="2"/></g>
      <path d="M18 18h444v284H18z" fill="none" stroke="#f5d990" stroke-opacity=".55" stroke-width="2"/>
    </svg>`;
  }

  function applyEditorialTheme() {
    const theme = view === 'hijri'
      ? (HIJRI_THEMES[hijriMonth?.month] || HIJRI_THEMES[1])
      : GREGORIAN_THEMES[current.getMonth()];
    const editorial = $('ic-editorial');
    editorial.dataset.theme = theme.key;
    $('ic-art-title').textContent = theme.title;
    $('ic-art-subtitle').textContent = theme.subtitle;
    $('ic-art-overline').textContent = view === 'hijri' ? 'SUKOON • HIJRI MONTH' : 'SUKOON • MONTHLY MOMENTS';
    const art = $('ic-artwork');
    if (art) art.innerHTML = artworkFor(theme.key);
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
      description.textContent = `${event[1]}۔ ${event[2] || ''} ${hijri?.official ? 'یہ ہجری تاریخ پاکستان کے سرکاری اعلان کے اینکر کے مطابق ہے۔' : 'یہ موقع حسابی ہجری تاریخ کے مطابق شناخت کیا گیا ہے، سرکاری اعلان نہیں۔'}`;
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
      { names: ['محرم', 'muharram', 'اسلامی نیا سال', 'hijri new year'], test: h => h.month === 1 && [1, 9, 10].includes(h.day) },
      { names: ['ذوالحجہ', 'ذوالحجة', 'dhul hijjah', 'dhul-hijjah', 'dhulhijjah'], test: h => h.month === 12 && [1, 9, 10, 11, 12, 13].includes(h.day) },
      { names: ['رمضان', 'ramadan'], test: h => h.month === 9 && (h.day === 1 || h.day === 17 || [21, 23, 25, 27, 29].includes(h.day)) },
      { names: ['عاشوراء', 'عاشورا', 'ashura'], test: h => h.month === 1 && h.day === 10 },
      { names: ['تاسوعاء', 'tasua', 'tasu’a'], test: h => h.month === 1 && h.day === 9 },
      { names: ['شب قدر', 'شبِ قدر', 'laylat al-qadr', 'laylatul qadr', 'qadr'], test: h => h.month === 9 && [21, 23, 25, 27, 29].includes(h.day) },
      { names: ['عرفہ', 'عرفات', 'arafah', 'arafat'], test: h => h.month === 12 && h.day === 9 },
      { names: ['ایام تشریق', 'ایامِ تشریق', 'tashreeq', 'tashriq'], test: h => h.month === 12 && [11, 12, 13].includes(h.day) },
      { names: ['بدر', 'غزوہ بدر', 'battle of badr'], test: h => h.month === 9 && h.day === 17 },
      { names: ['معراج', 'اسراء', 'isra', 'miraj', 'mi’raj'], test: h => h.month === 7 && h.day === 27 },
      { names: ['میلاد', 'مولد', 'mawlid', 'milad'], test: h => h.month === 3 && h.day === 12 },
      { names: ['شب براءت', 'شبِ براءت', 'shab e barat', 'mid shaban'], test: h => h.month === 8 && h.day === 15 }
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

  function closeFeature() {
    const modal = $('ic-feature-modal');
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove('ic-modal-open');
  }

  function addFeatureText(parent, text, className = 'ic-feature-copy') {
    const p = document.createElement('p');
    p.className = className;
    p.textContent = text;
    parent.appendChild(p);
    return p;
  }

  function addFeatureButton(parent, text, action, className = 'ic-modal-action') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    button.addEventListener('click', action);
    parent.appendChild(button);
    return button;
  }

  function getSavedDates() {
    const value = window.SukoonStorage?.get('calendar_saved_dates', []);
    return Array.isArray(value) ? value.filter(item => item && item.date) : [];
  }

  function getReminders() {
    const value = window.SukoonStorage?.get('calendar_reminders', []);
    return Array.isArray(value) ? value.filter(item => item && item.date) : [];
  }

  function renderSavedFeature(content) {
    content.innerHTML = '';
    const saved = getSavedDates().sort((a, b) => a.date.localeCompare(b.date));
    if (!saved.length) {
      addFeatureText(content, 'ابھی کوئی تاریخ محفوظ نہیں۔ کیلنڈر میں کوئی دن منتخب کریں اور اسے یہاں محفوظ کریں۔');
      return;
    }
    const list = document.createElement('div');
    list.className = 'ic-record-list';
    saved.forEach(item => {
      const row = document.createElement('article');
      row.className = 'ic-record-item';
      const info = document.createElement('div');
      info.className = 'ic-record-info';
      const title = document.createElement('strong');
      title.textContent = item.title || item.date;
      const detail = document.createElement('small');
      detail.textContent = `${item.date} • ${item.hijri || 'ہجری تاریخ محفوظ نہیں'}`;
      info.append(title, detail);
      const actions = document.createElement('div');
      actions.className = 'ic-record-actions';
      addFeatureButton(actions, 'کھولیں', () => {
        const date = parseISO(item.date);
        if (date) goTo(date);
        closeFeature();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 'ic-record-open');
      addFeatureButton(actions, 'حذف', () => {
        const next = getSavedDates().filter(entry => entry.date !== item.date);
        window.SukoonStorage?.set('calendar_saved_dates', next);
        renderSavedFeature(content);
      }, 'ic-record-delete');
      row.append(info, actions);
      list.appendChild(row);
    });
    content.appendChild(list);
  }

  function renderReminderFeature(content) {
    content.innerHTML = '';
    addFeatureButton(content, 'صرف منتخب تاریخ محفوظ کریں', () => {
      const dateKey = iso(selected);
      const saved = getSavedDates();
      if (!saved.some(item => item.date === dateKey)) {
        saved.push({ date: dateKey, title: 'محفوظ تاریخ', hijri: formatHijri(hijriFor(selected)) });
        window.SukoonStorage?.set('calendar_saved_dates', saved);
      }
      const note = document.createElement('p');
      note.className = 'ic-success-note';
      note.textContent = 'منتخب تاریخ محفوظ تاریخوں میں شامل ہو گئی ہے۔';
      content.prepend(note);
    });
    const form = document.createElement('form');
    form.className = 'ic-reminder-form';
    form.innerHTML = `
      <label>یاددہانی کا عنوان<input name="title" maxlength="70" required placeholder="مثلاً والدین سے ملاقات"></label>
      <label>تاریخ<input name="date" type="date" required value="${iso(selected)}"></label>
      <label>تفصیل<textarea name="note" rows="3" maxlength="300" placeholder="اختیاری تفصیل لکھیں"></textarea></label>
      <button class="ic-modal-action" type="submit">یاددہانی محفوظ کریں</button>
    `;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: String(data.get('title') || '').trim(),
        date: String(data.get('date') || ''),
        note: String(data.get('note') || '').trim(),
        createdAt: new Date().toISOString()
      };
      if (!item.title || !parseISO(item.date)) return;
      const reminders = getReminders();
      reminders.push(item);
      window.SukoonStorage?.set('calendar_reminders', reminders);
      renderReminderFeature(content);
      const confirmation = document.createElement('p');
      confirmation.className = 'ic-success-note';
      confirmation.textContent = 'یاددہانی اس ڈیوائس میں محفوظ ہو گئی ہے۔ فی الحال یہ ایپ کے اندر محفوظ ریکارڈ ہے، فون کی خودکار نوٹیفکیشن نہیں۔';
      content.prepend(confirmation);
    });
    content.appendChild(form);

    const reminders = getReminders().sort((a, b) => a.date.localeCompare(b.date));
    const heading = document.createElement('h4');
    heading.className = 'ic-subheading';
    heading.textContent = 'آپ کی محفوظ یاددہانیاں';
    content.appendChild(heading);
    if (!reminders.length) {
      addFeatureText(content, 'ابھی کوئی یاددہانی محفوظ نہیں۔');
      return;
    }
    const list = document.createElement('div');
    list.className = 'ic-record-list';
    reminders.forEach(item => {
      const row = document.createElement('article');
      row.className = 'ic-record-item';
      const info = document.createElement('div');
      info.className = 'ic-record-info';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const detail = document.createElement('small');
      detail.textContent = `${item.date}${item.note ? ' • ' + item.note : ''}`;
      info.append(title, detail);
      addFeatureButton(row, 'حذف', () => {
        window.SukoonStorage?.set('calendar_reminders', getReminders().filter(entry => entry.id !== item.id));
        renderReminderFeature(content);
      }, 'ic-record-delete');
      row.appendChild(info);
      list.appendChild(row);
    });
    content.appendChild(list);
  }

  function renderHistoryFeature(content) {
    addFeatureText(content, 'یہاں معروف اسلامی مواقع کی فہرست ہے۔ ان کی عیسوی تاریخ ہر سال حسابی ہجری کیلنڈر سے تلاش کی جا سکتی ہے؛ پاکستان کی سرکاری رویت کے اعلان کے بغیر کسی تاریخ کو سرکاری قرار نہیں دیا جائے گا۔');
    const list = document.createElement('div');
    list.className = 'ic-history-list';
    Object.entries(EVENTS).forEach(([key, value]) => {
      const [month, day] = key.split('-').map(Number);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ic-history-item';
      const title = document.createElement('strong');
      title.textContent = value[0];
      const date = document.createElement('small');
      date.textContent = `${day} ${HIJRI_MONTHS[month]}`;
      const desc = document.createElement('span');
      desc.textContent = `${value[1]}۔ ${value[2] || ''}`;
      row.append(title, date, desc);
      row.addEventListener('click', () => {
        $('ic-search').value = `${day} ${HIJRI_MONTHS[month]}`;
        closeFeature();
        search($('ic-search').value);
        $('ic-search-results').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      list.appendChild(row);
    });
    content.appendChild(list);
  }

  function renderMoonFeature(content) {
    const hijri = hijriFor(selected);
    const card = document.createElement('div');
    card.className = 'ic-moon-detail';
    const date = document.createElement('strong');
    date.textContent = formatHijri(hijri);
    const greg = document.createElement('span');
    greg.textContent = formatGregorian(selected);
    const source = document.createElement('small');
    source.textContent = hijri?.official
      ? 'پاکستان کے محفوظ سرکاری اعلان کے مطابق'
      : 'حسابی قمری کیلنڈر کا تخمینہ — سرکاری رویت نہیں';
    card.append(date, greg, source);
    content.appendChild(card);
    addFeatureText(content, 'اس حصے میں منتخب تاریخ، ہجری مہینے اور تاریخ کے ماخذ کی معلومات دکھائی جاتی ہیں۔ حقیقی چاند کی عمر، روشنی کا فیصد یا مقامی رویت کی تصدیق کے لیے مستند فلکیاتی ڈیٹا درکار ہوگا۔');
    addFeatureButton(content, 'منتخب تاریخ کیلنڈر میں دکھائیں', () => {
      closeFeature();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function showFeature(type) {
    const modal = $('ic-feature-modal');
    const title = $('ic-feature-title');
    const subtitle = $('ic-feature-subtitle');
    const content = $('ic-feature-content');
    const icon = $('ic-feature-modal-icon');
    const definitions = {
      moon: ['چاند کی معلومات', 'قمری مہینہ اور تاریخ کا ماخذ', '☾'],
      history: ['اسلامی تاریخی ریکارڈ', 'معروف مواقع اور ان کی تاریخیں', '✧'],
      reminder: ['یاددہانی اور تاریخ محفوظ کریں', 'اپنی اہم تاریخوں کا ذاتی ریکارڈ', '♧'],
      saved: ['آپ کی محفوظ تاریخیں', 'آپ کے منتخب کردہ دن اور نوٹس', '◇']
    };
    const info = definitions[type];
    if (!info) return;
    title.textContent = info[0];
    subtitle.textContent = info[1];
    icon.textContent = info[2];
    content.innerHTML = '';
    modal.hidden = false;
    document.body.classList.add('ic-modal-open');

    if (type === 'moon') renderMoonFeature(content);
    if (type === 'history') renderHistoryFeature(content);
    if (type === 'reminder') renderReminderFeature(content);
    if (type === 'saved') renderSavedFeature(content);

    $('ic-feature-dialog').scrollTop = 0;
  }

  function init() {
    const required = [
      'ic-month-heading', 'ic-month-number', 'ic-month-name', 'ic-month-year',
      'ic-hijri-heading', 'ic-editorial', 'ic-art-title', 'ic-art-subtitle',
      'ic-art-overline', 'ic-calendar-grid', 'ic-selected-gregorian', 'ic-selected-hijri',
      'ic-date-source', 'ic-event-detail', 'ic-prev', 'ic-next', 'ic-today',
      'ic-go-date', 'ic-search', 'ic-search-results', 'ic-clear-search',
      'ic-feature-modal', 'ic-feature-dialog', 'ic-feature-title', 'ic-feature-subtitle',
      'ic-feature-modal-icon', 'ic-feature-content', 'ic-feature-close'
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
    $('ic-feature-close').addEventListener('click', closeFeature);
    $('ic-feature-modal').addEventListener('click', event => {
      if (event.target === $('ic-feature-modal')) closeFeature();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !$('ic-feature-modal').hidden) closeFeature();
    });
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
