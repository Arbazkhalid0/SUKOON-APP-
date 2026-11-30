

/* SUKOON Islamic Calendar Page Engine */
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const MONTHS_EN = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];

  const MONTHS_UR = [
    'محرم','صفر','ربیع الاول','ربیع الثانی',
    'جمادی الاول','جمادی الثانی','رجب','شعبان',
    'رمضان','شوال','ذوالقعدہ','ذوالحجہ'
  ];

  const WEEKDAYS = [
    'اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'
  ];

  const UR_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  const EVENT_MAP = {
    '1-1': ['اسلامی نیا سال','نئے ہجری سال کا آغاز'],
    '1-10': ['یومِ عاشوراء','محرم کی دسویں تاریخ؛ اس دن کے روزے کی فضیلت احادیث میں آئی ہے'],
    '3-12': ['12 ربیع الاول','اس تاریخ کو بعض علاقوں میں میلاد کی تقریبات ہوتی ہیں؛ تاریخِ ولادت کے تعین میں اہلِ علم کا اختلاف ہے'],
    '7-27': ['27 رجب','شبِ معراج کے طور پر معروف؛ اس تاریخ کے قطعی تعین پر اختلاف ہے'],
    '8-15': ['15 شعبان','شبِ براءت کے نام سے معروف؛ مخصوص اعمال کے بارے میں روایات کی صحت الگ مسئلہ ہے'],
    '9-1': ['رمضان کا آغاز','روزے کے آغاز کی اصل بنیاد معتبر مقامی رویتِ ہلال/سرکاری اعلان ہے'],
    '9-27': ['27 رمضان','شبِ قدر کی تلاش آخری عشرے کی طاق راتوں میں کی جاتی ہے؛ 27ویں رات قطعی متعین نہیں'],
    '10-1': ['عیدالفطر','عید کی اصل تاریخ مقامی سرکاری چاند کے اعلان سے متعین ہوگی'],
    '12-9': ['یومِ عرفہ','حج کا اہم دن؛ غیر حاجی کے روزے کی فضیلت صحیح مسلم میں وارد ہے'],
    '12-10': ['عیدالاضحیٰ','عید کی تاریخ مقامی سرکاری چاند کے اعلان سے متعین ہوگی']
  };

  const THEMES = {
    9: ['رمضان','رحمت، عبادت اور امید','ramadan'],
    10: ['شوال','شکر، خوشی اور عید','shawwal'],
    12: ['ذوالحجہ','قربانی، اخلاص اور حج','dhulhijjah'],
    1: ['محرم','نئے سال کا آغاز','muharram']
  };

  let view = 'both';

  let current = new Date();
  current = new Date(
    current.getFullYear(),
    current.getMonth(),
    1
  );

  let selected = new Date();
  selected.setHours(12,0,0,0);

  let searchResults = [];

  const pad = n => String(n).padStart(2,'0');

  const iso = d =>
    `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

  const ur = value =>
    String(value).replace(/\d/g, d => UR_DIGITS[Number(d)]);

  function parseISO(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;

    const [y,m,d] = value.split('-').map(Number);
    const date = new Date(y,m-1,d,12);

    return date.getFullYear() === y &&
      date.getMonth() === m-1 &&
      date.getDate() === d ? date : null;
  }

  function hijriParts(date) {
    const formatters = [
      'islamic-umalqura',
      'islamic-civil',
      'islamic'
    ];

    for (const cal of formatters) {
      try {
        const f = new Intl.DateTimeFormat(
          `en-u-ca-${cal}-nu-latn`,
          {
            timeZone:'Asia/Karachi',
            day:'numeric',
            month:'numeric',
            year:'numeric'
          }
        );

        const p = {};

        f.formatToParts(date).forEach(x => {
          if (['day','month','year'].includes(x.type)) {
            p[x.type] = Number(x.value);
          }
        });

        if (p.day && p.month && p.year) {
          return {
            ...p,
            calendar:cal,
            estimated:true
          };
        }
      } catch(e) {}
    }

    return null;
  }

  function hijriFor(date) {
    const anchor = window.SukoonStorage?.get(
      'hijri_official_anchor',
      null
    );

    if (
      anchor &&
      /^\d{4}-\d{2}-\d{2}$/.test(anchor.gregorianDate) &&
      Number.isInteger(anchor.hijriDay) &&
      Number.isInteger(anchor.hijriMonth) &&
      Number.isInteger(anchor.hijriYear)
    ) {
      const a = parseISO(anchor.gregorianDate);

      if (a) {
        const diff = Math.round(
          (
            new Date(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              12
            ) - a
          ) / 86400000
        );

        const max = anchor.monthDays || 29;

        if (
          diff >= 0 &&
          diff < max &&
          anchor.hijriDay + diff <= 30
        ) {
          return {
            day:anchor.hijriDay + diff,
            month:anchor.hijriMonth,
            year:anchor.hijriYear,
            official:true,
            source:'پاکستان کا سرکاری اعلان'
          };
        }
      }
    }

    const result = hijriParts(date);

    return result
      ? {
          ...result,
          official:false,
          source:'حسابی تخمینہ'
        }
      : null;
  }

  function eventFor(h) {
    return h
      ? EVENT_MAP[`${h.month}-${h.day}`] || null
      : null;
  }

  function formatGregorian(date) {
    return new Intl.DateTimeFormat('ur-PK', {
      day:'numeric',
      month:'long',
      year:'numeric',
      timeZone:'Asia/Karachi'
    }).format(date);
  }

  function formatHijri(h) {
    return h
      ? `${ur(h.day)} ${MONTHS_UR[h.month-1] || ''} ${ur(h.year)}ھ`
      : 'ہجری تاریخ دستیاب نہیں';
  }

  function render() {
    const y = current.getFullYear();
    const m = current.getMonth();

    $('ic-month-heading').textContent =
      `${MONTHS_EN[m]} ${y}`;

    $('ic-month-number').textContent = pad(m+1);
    $('ic-month-name').textContent = MONTHS_EN[m];
    $('ic-month-year').textContent = y;

    const first = new Date(y,m,1,12);
    const firstH = hijriFor(first);

    $('ic-hijri-heading').textContent =
      firstH
        ? `${MONTHS_UR[firstH.month-1]} ${ur(firstH.year)}ھ`
        : '--';

    const theme = THEMES[firstH?.month] ||
      ['سکون','ہر مہینہ ایک نئی شروعات','default'];

    $('ic-editorial').dataset.theme = theme[2];
    $('ic-art-title').textContent = theme[0];
    $('ic-art-subtitle').textContent = theme[1];

    const grid = $('ic-calendar-grid');
    grid.innerHTML = '';

    WEEKDAYS.forEach(day => {
      const el = document.createElement('div');
      el.className = 'ic-weekday';
      el.textContent = day.slice(0,2);
      grid.appendChild(el);
    });

    const offset = first.getDay();
    const count = new Date(y,m+1,0).getDate();

    for (let i=0; i<offset; i++) {
      const blank = document.createElement('button');
      blank.className = 'ic-day';
      blank.disabled = true;
      blank.tabIndex = -1;
      grid.appendChild(blank);
    }

    const today = iso(new Date());

    for (let day=1; day<=count; day++) {
      const date = new Date(y,m,day,12);
      const key = iso(date);
      const h = hijriFor(date);
      const ev = eventFor(h);

      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'ic-day';
      el.dataset.date = key;

      if (key === today) el.classList.add('today');
      if (key === iso(selected)) el.classList.add('selected');
      if (ev) el.classList.add('event');

      const g = document.createElement('span');
      g.className = 'gday';
      g.textContent = view === 'hijri'
        ? (h ? ur(h.day) : '—')
        : ur(day);

      el.appendChild(g);

      if (view !== 'gregorian') {
        const hd = document.createElement('span');
        hd.className = 'hday';
        hd.textContent = h
          ? `${ur(h.day)} ${MONTHS_UR[h.month-1]}`
          : '';
        el.appendChild(hd);
      } else {
        const hd = document.createElement('span');
        hd.className = 'hday';
        hd.textContent = ur(day);
        el.appendChild(hd);
      }

      if (ev) {
        const dot = document.createElement('i');
        dot.className = 'event-dot';
        el.appendChild(dot);
        el.title = ev[0];
      }

      el.addEventListener('click', () => {
        selected = date;
        render();
        showSelected();
      });

      grid.appendChild(el);
    }

    const remainder = (7-((offset+count)%7))%7;

    for (let i=0; i<remainder; i++) {
      const blank = document.createElement('button');
      blank.className = 'ic-day';
      blank.disabled = true;
      blank.tabIndex = -1;
      grid.appendChild(blank);
    }

    document.querySelectorAll('[data-view]').forEach(btn => {
      const active = btn.dataset.view === view;
      btn.classList.toggle('active',active);
      btn.setAttribute('aria-selected',String(active));
    });

    showSelected();
  }

  function showSelected() {
    const h = hijriFor(selected);
    const ev = eventFor(h);

    $('ic-selected-gregorian').textContent =
      formatGregorian(selected);

    $('ic-selected-hijri').textContent =
      formatHijri(h);

    $('ic-date-source').textContent =
      h?.source || 'تاریخ دستیاب نہیں';

    const detail = $('ic-event-detail');
    detail.hidden = !ev;

    if (ev) {
      detail.innerHTML = '';

      const strong = document.createElement('strong');
      strong.textContent = ev[0];

      const p = document.createElement('span');
      p.textContent =
        ev[1] +
        ' — یہ موقع حسابی ہجری تاریخ کے مطابق شناخت کیا گیا ہے، سرکاری اعلان نہیں۔';

      detail.append(strong,p);
    }
  }

  function goTo(date) {
    if (!date) return;

    selected = date;
    current = new Date(
      date.getFullYear(),
      date.getMonth(),
      1
    );

    render();
  }

  function changeMonth(delta) {
    current = new Date(
      current.getFullYear(),
      current.getMonth()+delta,
      1
    );

    selected = new Date(
      current.getFullYear(),
      current.getMonth(),
      Math.min(
        selected.getDate(),
        new Date(
          current.getFullYear(),
          current.getMonth()+1,
          0
        ).getDate()
      ),
      12
    );

    render();
  }

  function search(query) {
    const q = (query || '').trim().toLowerCase();
    const box = $('ic-search-results');

    box.innerHTML = '';

    if (q.length < 2) {
      box.hidden = true;
      return;
    }

    const results = [];

    const exact = parseISO(q);

    if (exact) {
      results.push({
        date:exact,
        label:`${formatGregorian(exact)} — عیسوی تاریخ`
      });
    }

    const months = MONTHS_EN.map((x,i) => ({
      x:x.toLowerCase(),
      i
    }));

    const monthHit = months.find(x => q.includes(x.x));
    const yearHit = q.match(/(?:19|20|21)\d{2}/);

    if (yearHit) {
      const yr = Number(yearHit[0]);

      if (monthHit) {
        for (let d=1; d<=31; d++) {
          const dt = new Date(yr,monthHit.i,d,12);

          if (
            dt.getMonth() === monthHit.i &&
            String(d).includes(
              q.match(/\d{1,2}/)?.[0] || '!'
            )
          ) {
            results.push({
              date:dt,
              label:formatGregorian(dt)
            });
          }
        }
      } else {
        for (let mo=0; mo<12; mo++) {
          results.push({
            date:new Date(yr,mo,1,12),
            label:`${MONTHS_EN[mo]} ${yr}`
          });
        }
      }
    }

    const eventTerms = [
      ['عیدالفطر','عید الفطر','eid al-fitr','eid fitr'],
      ['عیدالاضحی','عید الاضحی','eid al-adha'],
      ['رمضان','ramadan'],
      ['عاشوراء','عاشورا','ashura'],
      ['شب قدر','laylat al-qadr']
    ];

    const matching = eventTerms.find(group =>
      group.some(t => q.includes(t) || t.includes(q))
    );

    if (matching) {
      const now = new Date();

      for (
        let yr=now.getFullYear()-5;
        yr<=now.getFullYear()+3;
        yr++
      ) {
        for (let mo=0; mo<12; mo++) {
          const days = new Date(yr,mo+1,0).getDate();

          for (let d=1; d<=days; d++) {
            const dt = new Date(yr,mo,d,12);
            const h = hijriFor(dt);
            const ev = eventFor(h);

            if (
              ev &&
              matching.some(t =>
                ev[0].toLowerCase().includes(t) ||
                t.includes(ev[0].toLowerCase())
              )
            ) {
              results.push({
                date:dt,
                label:`${ev[0]} — ${formatGregorian(dt)} (${formatHijri(h)}، حسابی)`
              });
            }
          }
        }
      }
    }

    const hijriMonthIndex = MONTHS_UR.findIndex(
      n => q.includes(n)
    );

    const nums = q.match(/\d+/g) || [];

    if (hijriMonthIndex >= 0 && nums.length) {
      const day = Number(nums[0]);
      const yr = nums.length > 1 ? Number(nums[1]) : null;

      const start = new Date(
        yr ? 2020 : new Date().getFullYear()-2,
        0,1,12
      );

      const end = new Date(
        yr ? 2035 : new Date().getFullYear()+3,
        11,31,12
      );

      for (
        let dt=new Date(start);
        dt<=end;
        dt.setDate(dt.getDate()+1)
      ) {
        const h = hijriFor(dt);

        if (
          h &&
          h.month === hijriMonthIndex+1 &&
          h.day === day &&
          (!yr || h.year === yr)
        ) {
          results.push({
            date:new Date(dt),
            label:`${formatHijri(h)} — ${formatGregorian(dt)} (${h.official?'سرکاری اینکر کے اندر':'حسابی'})`
          });
        }
      }
    }

    const unique = [];
    const seen = new Set();

    for (const r of results) {
      const k = iso(r.date);

      if (!seen.has(k)) {
        seen.add(k);
        unique.push(r);
      }
    }

    searchResults = unique.slice(0,18);

    if (!searchResults.length) {
      const p = document.createElement('p');
      p.className = 'ic-no-results';
      p.textContent = 'اس تلاش سے کوئی تاریخ نہیں ملی۔';
      box.appendChild(p);
    } else {
      searchResults.forEach(r => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = r.label;

        b.addEventListener('click', () => {
          goTo(r.date);
          box.hidden = true;
          $('ic-search').value = r.label;
        });

        box.appendChild(b);
      });
    }

    box.hidden = false;
  }

  function showFeature(type) {
    const panel = $('ic-feature-panel');
    const title = $('ic-feature-title');
    const content = $('ic-feature-content');

    content.innerHTML = '';
    panel.hidden = false;

    const p = text => {
      const el = document.createElement('p');
      el.textContent = text;
      content.appendChild(el);
    };

    if (type === 'moon') {
      title.textContent = 'چاند کی معلومات';

      const h = hijriFor(selected);

      p(
        `منتخب تاریخ: ${formatGregorian(selected)}۔ ہجری تاریخ: ${formatHijri(h)}۔`
      );

      p(
        h?.official
          ? 'یہ تاریخ محفوظ سرکاری اعلان کے اینکر کے اندر آتی ہے۔'
          : 'یہ ہجری تاریخ حسابی کیلنڈر کا تخمینہ ہے۔ حقیقی قمری مرحلے یا مقامی رویت کی تصدیق اس صفحے سے نہیں ہوتی۔'
      );
    }

    if (type === 'history') {
      title.textContent = 'تاریخی ریکارڈ';

      p(
        'ماضی کی تاریخ تلاش کرنے کے لیے اوپر سرچ استعمال کریں۔ عیسوی تاریخیں براہِ راست کیلنڈر سے ملتی ہیں؛ اسلامی مواقع کی پرانی تاریخیں حسابی تخمینہ ہو سکتی ہیں، انہیں سرکاری تاریخی ریکارڈ نہ سمجھیں۔'
      );
    }

    if (type === 'reminder') {
      title.textContent = 'تاریخ محفوظ کریں';

      p(
        `منتخب تاریخ: ${formatGregorian(selected)} — ${formatHijri(hijriFor(selected))}`
      );

      const b = document.createElement('button');
      b.className = 'ic-save-current';
      b.textContent = 'اس تاریخ کو محفوظ کریں';

      b.addEventListener('click', () => saveDate(selected));

      content.appendChild(b);
    }

    if (type === 'saved') {
      title.textContent = 'محفوظ تاریخیں';

      const list =
        window.SukoonStorage?.get('calendar_saved_dates',[]) || [];

      if (!list.length) {
        p('ابھی کوئی تاریخ محفوظ نہیں۔');
      }

      list.forEach(item => {
        const row = document.createElement('div');
        row.className = 'ic-saved-item';
        row.textContent = `${item.date} — ${item.hijri || ''}`;
        content.appendChild(row);
      });
    }

    panel.scrollIntoView({
      behavior:'smooth',
      block:'nearest'
    });
  }

  function saveDate(date) {
    const key = iso(date);

    const list =
      window.SukoonStorage?.get('calendar_saved_dates',[]) || [];

    if (!list.some(x => x.date === key)) {
      list.push({
        date:key,
        hijri:formatHijri(hijriFor(date))
      });

      window.SukoonStorage?.set(
        'calendar_saved_dates',
        list
      );
    }

    $('ic-feature-content').innerHTML = '';

    const p = document.createElement('p');
    p.textContent = 'یہ تاریخ اس ڈیوائس میں محفوظ ہو گئی ہے۔';

    $('ic-feature-content').appendChild(p);
  }

  function init() {
    $('ic-prev').addEventListener(
      'click',
      () => changeMonth(-1)
    );

    $('ic-next').addEventListener(
      'click',
      () => changeMonth(1)
    );

    $('ic-today').addEventListener(
      'click',
      () => goTo(new Date())
    );

    $('ic-go-date').value = iso(new Date());

    $('ic-go-date').addEventListener('change', e => {
      goTo(parseISO(e.target.value));
    });

    document.querySelectorAll('[data-view]').forEach(b => {
      b.addEventListener('click', () => {
        view = b.dataset.view;
        render();
      });
    });

    $('ic-search').addEventListener('input', e => {
      search(e.target.value);
    });

    $('ic-clear-search').addEventListener('click', () => {
      $('ic-search').value = '';
      $('ic-search-results').hidden = true;
    });

    $('ic-feature-close').addEventListener('click', () => {
      $('ic-feature-panel').hidden = true;
    });

    document.querySelectorAll('[data-feature]').forEach(b => {
      b.addEventListener('click', () => {
        showFeature(b.dataset.feature);
      });
    });

    document.addEventListener('click', e => {
      if (!e.target.closest('.ic-tools')) {
        $('ic-search-results').hidden = true;
      }
    });

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded',init);
  } else {
    init();
  }

})();
