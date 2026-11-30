
/* SUKOON — Islamic & Gregorian Calendar Page */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const UR_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const MONTHS_UR = ['محرم','صفر','ربیع الاول','ربیع الثانی','جمادی الاول','جمادی الثانی','رجب','شعبان','رمضان','شوال','ذوالقعدہ','ذوالحجہ'];
  const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const WEEKDAYS = ['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'];
  const EVENT_MAP = {
    '1-1':['اسلامی نیا سال','نئے ہجری سال کا آغاز'],
    '1-10':['یومِ عاشوراء','محرم کی دسویں تاریخ؛ روزے کی فضیلت صحیح احادیث میں وارد ہے'],
    '3-12':['12 ربیع الاول','اس تاریخ کے تعین اور اس سے متعلق تقریبات کے بارے میں اہلِ علم میں اختلاف ہے'],
    '7-27':['27 رجب','شبِ معراج کے طور پر معروف؛ اس تاریخ کے قطعی تعین پر اختلاف ہے'],
    '8-15':['15 شعبان','شبِ براءت کے نام سے معروف؛ مخصوص اعمال کی روایات کی صحت الگ مسئلہ ہے'],
    '9-1':['رمضان کا آغاز','روزے کا آغاز معتبر مقامی رویتِ ہلال اور سرکاری اعلان سے متعین ہوگا'],
    '9-27':['27 رمضان','شبِ قدر آخری عشرے کی طاق راتوں میں تلاش کی جاتی ہے؛ 27ویں رات قطعی متعین نہیں'],
    '10-1':['عیدالفطر','عید کی تاریخ مقامی سرکاری چاند کے اعلان سے متعین ہوگی'],
    '12-9':['یومِ عرفہ','حج کا اہم دن؛ غیر حاجی کے روزے کی فضیلت صحیح مسلم میں وارد ہے'],
    '12-10':['عیدالاضحیٰ','عید کی تاریخ مقامی سرکاری چاند کے اعلان سے متعین ہوگی']
  };
  const THEMES = {
    1:['محرم','نئے سال کا آغاز','muharram'],
    9:['رمضان','رحمت، عبادت اور امید','ramadan'],
    10:['شوال','شکر، خوشی اور عید','shawwal'],
    12:['ذوالحجہ','قربانی، اخلاص اور حج','dhulhijjah']
  };

  let view='both', current=new Date(), selected=new Date(), hijriMonth=null;
  current.setHours(12,0,0,0);
  current.setDate(1);
  selected.setHours(12,0,0,0);

  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const ur=v=>String(v).replace(/\d/g,d=>UR_DIGITS[Number(d)]);
  const latinDigits=v=>String(v).replace(/[۰-۹]/g,d=>String(UR_DIGITS.indexOf(d)));
  const dayAdd=(date,n)=>{
    const d=new Date(date);
    d.setDate(d.getDate()+n);
    d.setHours(12,0,0,0);
    return d;
  };

  function parseISO(v){
    const m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v||'');
    if(!m)return null;
    const d=new Date(+m[1],+m[2]-1,+m[3],12);
    return d.getFullYear()===+m[1]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[3]?d:null;
  }

  function hijriParts(date){
    for(const cal of ['islamic-umalqura','islamic-civil','islamic']){
      try{
        const f=new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`,{
          timeZone:'Asia/Karachi',
          day:'numeric',
          month:'numeric',
          year:'numeric'
        });
        const p={};
        f.formatToParts(date).forEach(x=>{
          if(['day','month','year'].includes(x.type))p[x.type]=Number(x.value);
        });
        if(p.day&&p.month&&p.year)return {...p,calendar:cal,estimated:true};
      }catch(_){}
    }
    return null;
  }

  function hijriFor(date){
    const a=window.SukoonStorage?.get('hijri_official_anchor',null);
    if(a&&/^\d{4}-\d{2}-\d{2}$/.test(a.gregorianDate||'')&&
       Number.isInteger(a.hijriDay)&&Number.isInteger(a.hijriMonth)&&
       Number.isInteger(a.hijriYear)){
      const anchor=parseISO(a.gregorianDate);
      if(anchor){
        const diff=Math.round(
          (new Date(date.getFullYear(),date.getMonth(),date.getDate(),12)-anchor)/86400000
        );
        const max=a.monthDays||29;
        if(diff>=0&&diff<max&&a.hijriDay+diff<=30){
          return {
            day:a.hijriDay+diff,
            month:a.hijriMonth,
            year:a.hijriYear,
            official:true,
            source:'پاکستان کا سرکاری اعلان'
          };
        }
      }
    }
    const h=hijriParts(date);
    return h?{...h,official:false,source:'حسابی تخمینہ'}:null;
  }

  const eventFor=h=>h?EVENT_MAP[`${h.month}-${h.day}`]||null:null;
  const formatGregorian=d=>new Intl.DateTimeFormat('ur-PK',{
    day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Karachi'
  }).format(d);
  const formatHijri=h=>h?
    `${ur(h.day)} ${MONTHS_UR[h.month-1]||''} ${ur(h.year)}ھ`:
    'ہجری تاریخ دستیاب نہیں';
  const monthTitle=(y,m)=>`${MONTHS_UR[m-1]} ${ur(y)}ھ`;

  function findHijriDate(year,month,day,reference){
    const base=reference||selected;
    for(let offset=-420;offset<=420;offset++){
      const d=dayAdd(base,offset);
      const h=hijriFor(d);
      if(h&&h.year===year&&h.month===month&&h.day===day)return d;
    }
    return null;
  }

  function initHijriMonth(){
    const h=hijriFor(selected);
    if(h)hijriMonth={year:h.year,month:h.month};
  }

  function shiftHijriMonth(delta){
    if(!hijriMonth)initHijriMonth();
    if(!hijriMonth)return;
    let y=hijriMonth.year,m=hijriMonth.month+delta;
    while(m<1){m=12;y--;}
    while(m>12){m=1;y++;}
    const first=findHijriDate(y,m,1,selected);
    if(!first)return;
    hijriMonth={year:y,month:m};
    selected=first;
    render();
  }

  function makeButtonDay(date,primary,secondary,classes,title){
    const b=document.createElement('button');
    b.type='button';
    b.className=`ic-day ${classes||''}`.trim();
    b.dataset.date=iso(date);
    if(title)b.title=title;
    const a=document.createElement('span');
    a.className='gday';
    a.textContent=primary;
    b.appendChild(a);
    const s=document.createElement('span');
    s.className='hday';
    s.textContent=secondary||'';
    b.appendChild(s);
    b.addEventListener('click',()=>{
      selected=new Date(date);
      selected.setHours(12,0,0,0);
      render();
    });
    return b;
  }

  function renderGrid(){
    const grid=$('ic-calendar-grid');
    grid.innerHTML='';
    WEEKDAYS.forEach(day=>{
      const el=document.createElement('div');
      el.className='ic-weekday';
      el.textContent=day.slice(0,2);
      grid.appendChild(el);
    });
    const today=iso(new Date());

    if(view==='hijri'){
      if(!hijriMonth)initHijriMonth();
      if(!hijriMonth)return;
      const first=findHijriDate(hijriMonth.year,hijriMonth.month,1,selected);
      if(!first){
        const msg=document.createElement('p');
        msg.className='ic-no-results';
        msg.textContent='اس ہجری مہینے کی تاریخ دستیاب نہیں۔';
        grid.appendChild(msg);
        return;
      }
      const offset=first.getDay();
      for(let i=0;i<offset;i++){
        const blank=document.createElement('div');
        blank.className='ic-day empty';
        grid.appendChild(blank);
      }
      const length=findHijriDate(hijriMonth.year,hijriMonth.month,30,first)?30:29;
      for(let day=1;day<=length;day++){
        const date=findHijriDate(hijriMonth.year,hijriMonth.month,day,first)||dayAdd(first,day-1);
        const h=hijriFor(date);
        const ev=eventFor(h);
        const key=iso(date);
        const cls=[
          key===today?'today':'',
          key===iso(selected)?'selected':'',
          ev?'event':''
        ].filter(Boolean).join(' ');
        const b=makeButtonDay(
          date,
          ur(day),
          `${ur(date.getDate())} ${MONTHS_EN[date.getMonth()].slice(0,3)}`,
          cls,
          ev?.[0]
        );
        if(ev){
          const dot=document.createElement('i');
          dot.className='event-dot';
          b.appendChild(dot);
        }
        grid.appendChild(b);
      }
      const rem=(7-((offset+length)%7))%7;
      for(let i=0;i<rem;i++){
        const blank=document.createElement('div');
        blank.className='ic-day empty';
        grid.appendChild(blank);
      }
      $('ic-month-heading').textContent=monthTitle(hijriMonth.year,hijriMonth.month);
      $('ic-month-number').textContent=ur(hijriMonth.month);
      $('ic-month-name').textContent=MONTHS_UR[hijriMonth.month-1];
      $('ic-month-year').textContent=ur(hijriMonth.year);
      $('ic-hijri-heading').textContent=monthTitle(hijriMonth.year,hijriMonth.month);
      return;
    }

    const y=current.getFullYear();
    const m=current.getMonth();
    const first=new Date(y,m,1,12);
    const offset=first.getDay();
    const count=new Date(y,m+1,0).getDate();

    for(let i=0;i<offset;i++){
      const blank=document.createElement('div');
      blank.className='ic-day empty';
      grid.appendChild(blank);
    }

    for(let day=1;day<=count;day++){
      const date=new Date(y,m,day,12);
      const h=hijriFor(date);
      const ev=eventFor(h);
      const key=iso(date);
      const cls=[
        key===today?'today':'',
        key===iso(selected)?'selected':'',
        ev?'event':''
      ].filter(Boolean).join(' ');
      const secondary=view==='gregorian'?
        ur(day):(h?`${ur(h.day)} ${MONTHS_UR[h.month-1]}`:'');
      const b=makeButtonDay(date,ur(day),secondary,cls,ev?.[0]);
      if(ev){
        const dot=document.createElement('i');
        dot.className='event-dot';
        b.appendChild(dot);
      }
      grid.appendChild(b);
    }

    const rem=(7-((offset+count)%7))%7;
    for(let i=0;i<rem;i++){
      const blank=document.createElement('div');
      blank.className='ic-day empty';
      grid.appendChild(blank);
    }

    $('ic-month-heading').textContent=`${MONTHS_EN[m]} ${y}`;
    $('ic-month-number').textContent=pad(m+1);
    $('ic-month-name').textContent=MONTHS_EN[m];
    $('ic-month-year').textContent=y;
    const h=hijriFor(first);
    $('ic-hijri-heading').textContent=h?monthTitle(h.year,h.month):'--';
  }

  function showSelected(){
    const h=hijriFor(selected);
    const ev=eventFor(h);
    $('ic-selected-gregorian').textContent=formatGregorian(selected);
    $('ic-selected-hijri').textContent=formatHijri(h);
    $('ic-date-source').textContent=h?.source||'تاریخ دستیاب نہیں';
    const detail=$('ic-event-detail');
    detail.hidden=!ev;
    detail.innerHTML='';
    if(ev){
      const strong=document.createElement('strong');
      strong.textContent=ev[0];
      const p=document.createElement('span');
      p.textContent=ev[1]+' — یہ موقع حسابی ہجری تاریخ کے مطابق شناخت کیا گیا ہے، سرکاری اعلان نہیں۔';
      detail.append(strong,p);
    }
  }

  function render(){
    if(view==='hijri'){
      if(!hijriMonth)initHijriMonth();
      const t=THEMES[hijriMonth?.month]||['سکون','ہر مہینہ ایک نئی شروعات','default'];
      $('ic-editorial').dataset.theme=t[2];
      $('ic-art-title').textContent=t[0];
      $('ic-art-subtitle').textContent=t[1];
    }else{
      const h=hijriFor(new Date(current.getFullYear(),current.getMonth(),1,12));
      const t=THEMES[h?.month]||['سکون','ہر مہینہ ایک نئی شروعات','default'];
      $('ic-editorial').dataset.theme=t[2];
      $('ic-art-title').textContent=t[0];
      $('ic-art-subtitle').textContent=t[1];
    }
    renderGrid();
    document.querySelectorAll('[data-view]').forEach(b=>{
      const active=b.dataset.view===view;
      b.classList.toggle('active',active);
      b.setAttribute('aria-selected',String(active));
    });
    showSelected();
  }

  function goTo(date){
    if(!date)return;
    selected=new Date(date);
    selected.setHours(12,0,0,0);
    current=new Date(selected.getFullYear(),selected.getMonth(),1,12);
    const h=hijriFor(selected);
    hijriMonth=h?{year:h.year,month:h.month}:null;
    render();
  }

  function changeMonth(delta){
    if(view==='hijri'){
      shiftHijriMonth(delta);
      return;
    }
    current=new Date(current.getFullYear(),current.getMonth()+delta,1,12);
    selected=new Date(
      current.getFullYear(),
      current.getMonth(),
      Math.min(selected.getDate(),new Date(current.getFullYear(),current.getMonth()+1,0).getDate()),
      12
    );
    render();
  }

  function normalizeSearch(q){
    return latinDigits(q).toLowerCase().replace(/[،,]/g,' ').replace(/\s+/g,' ').trim();
  }

  function search(query){
    const q=normalizeSearch(query);
    const box=$('ic-search-results');
    box.innerHTML='';
    if(q.length<2){
      box.hidden=true;
      return;
    }
    const results=[];
    const exact=parseISO(q);
    if(exact)results.push({date:exact,label:`${formatGregorian(exact)} — ${iso(exact)}`});

    const numeric=/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(q);
    if(numeric){
      const d=parseISO(`${numeric[3]}-${pad(+numeric[2])}-${pad(+numeric[1])}`);
      if(d)results.push({date:d,label:formatGregorian(d)});
    }

    const en=MONTHS_EN.findIndex(m=>q.includes(m.toLowerCase()));
    const ym=q.match(/(?:14\d{2}|19\d{2}|20\d{2}|21\d{2})/);
    const year=ym?+ym[0]:null;
    const dm=q.match(/\d{1,2}/);
    if(en>=0&&year&&dm){
      const d=parseISO(`${year}-${pad(en+1)}-${pad(+dm[0])}`);
      if(d)results.push({date:d,label:formatGregorian(d)});
    }else if(en>=0&&year){
      results.push({date:new Date(year,en,1,12),label:`${MONTHS_EN[en]} ${year}`});
    }

    const aliases=[
      ['محرم','muharram'],
      ['صفر','safar'],
      ['ربیع الاول','rabi al-awwal','rabi ul awwal'],
      ['ربیع الثانی','rabi al-thani','rabi ul thani'],
      ['جمادی الاول','jumada al-awwal'],
      ['جمادی الثانی','jumada al-thani'],
      ['رجب','rajab'],
      ['شعبان','shaban','shaaban'],
      ['رمضان','ramadan'],
      ['شوال','shawwal'],
      ['ذوالقعدہ','ذو القعدہ','dhul qadah','dhul-qadah'],
      ['ذوالحجہ','ذو الحجہ','dhul hijjah','dhul-hijjah']
    ];
    const mi=aliases.findIndex(g=>g.some(n=>q.includes(n)));
    const nums=q.match(/\d+/g)||[];

    if(mi>=0&&nums.length){
      const day=+nums[0];
      const hy=nums.map(Number).find(n=>n>=1300&&n<=1600)||null;
      if(day>=1&&day<=30){
        const from=new Date(hy?2020:new Date().getFullYear()-8,0,1,12);
        const to=new Date(hy?2038:new Date().getFullYear()+8,11,31,12);
        for(let d=new Date(from);d<=to;d=dayAdd(d,1)){
          const h=hijriFor(d);
          if(h&&h.month===mi+1&&h.day===day&&(!hy||h.year===hy)){
            results.push({
              date:new Date(d),
              label:`${formatHijri(h)} — ${formatGregorian(d)} (${h.source})`
            });
          }
        }
      }
    }

    const groups=[
      ['عیدالفطر','عید الفطر','eid al-fitr','eid fitr'],
      ['عیدالاضحی','عید الاضحی','eid al-adha'],
      ['رمضان','ramadan'],
      ['عاشوراء','عاشورا','ashura'],
      ['شب قدر','laylat al-qadr']
    ];
    const group=groups.find(g=>g.some(t=>q.includes(t)||t.includes(q)));
    if(group){
      const from=new Date(new Date().getFullYear()-8,0,1,12);
      const to=new Date(new Date().getFullYear()+5,11,31,12);
      for(let d=new Date(from);d<=to;d=dayAdd(d,1)){
        const h=hijriFor(d);
        const ev=eventFor(h);
        if(ev&&group.some(t=>ev[0].toLowerCase().includes(t)||t.includes(ev[0].toLowerCase()))){
          results.push({
            date:new Date(d),
            label:`${ev[0]} — ${formatGregorian(d)} (${formatHijri(h)}، حسابی)`
          });
        }
      }
    }

    const seen=new Set();
    const unique=results.filter(r=>{
      const k=iso(r.date);
      if(seen.has(k))return false;
      seen.add(k);
      return true;
    });
    box.hidden=false;
    if(!unique.length){
      const p=document.createElement('p');
      p.className='ic-no-results';
      p.textContent='اس تلاش سے کوئی تاریخ نہیں ملی۔';
      box.appendChild(p);
      return;
    }
    unique.slice(0,20).forEach(r=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=r.label;
      b.addEventListener('click',()=>{
        goTo(r.date);
        box.hidden=true;
        $('ic-search').value=r.label;
      });
      box.appendChild(b);
    });
  }

  function showFeature(type){
    const panel=$('ic-feature-panel');
    const title=$('ic-feature-title');
    const content=$('ic-feature-content');
    content.innerHTML='';
    panel.hidden=false;
    const p=text=>{
      const el=document.createElement('p');
      el.textContent=text;
      content.appendChild(el);
    };

    if(type==='moon'){
      title.textContent='چاند کی معلومات';
      const h=hijriFor(selected);
      p(`منتخب تاریخ: ${formatGregorian(selected)}۔ ہجری تاریخ: ${formatHijri(h)}۔`);
      p(h?.official?
        'یہ تاریخ محفوظ سرکاری اعلان کے اینکر کے اندر آتی ہے۔':
        'یہ ہجری تاریخ حسابی کیلنڈر کا تخمینہ ہے؛ حقیقی قمری مرحلے یا مقامی رویت کی تصدیق اس صفحے سے نہیں ہوتی۔');
    }

    if(type==='history'){
      title.textContent='تاریخی ریکارڈ';
      p('ماضی کی تاریخ تلاش کرنے کے لیے اوپر سرچ استعمال کریں۔ عیسوی تاریخیں کیلنڈر سے ملتی ہیں؛ اسلامی مواقع کی پرانی تاریخیں حسابی تخمینہ ہو سکتی ہیں، انہیں سرکاری تاریخی ریکارڈ نہ سمجھیں۔');
    }

    if(type==='reminder'){
      title.textContent='تاریخ محفوظ کریں';
      p(`منتخب تاریخ: ${formatGregorian(selected)} — ${formatHijri(hijriFor(selected))}`);
      const b=document.createElement('button');
      b.className='ic-save-current';
      b.textContent='اس تاریخ کو محفوظ کریں';
      b.addEventListener('click',()=>saveDate(selected));
      content.appendChild(b);
    }

    if(type==='saved'){
      title.textContent='محفوظ تاریخیں';
      const list=window.SukoonStorage?.get('calendar_saved_dates',[])||[];
      if(!list.length)p('ابھی کوئی تاریخ محفوظ نہیں۔');
      list.forEach(item=>{
        const row=document.createElement('div');
        row.className='ic-saved-item';
        row.textContent=`${item.date} — ${item.hijri||''}`;
        content.appendChild(row);
      });
    }
    panel.scrollIntoView({behavior:'smooth',block:'nearest'});
  }

  function saveDate(date){
    const key=iso(date);
    const list=window.SukoonStorage?.get('calendar_saved_dates',[])||[];
    if(!list.some(x=>x.date===key)){
      list.push({date:key,hijri:formatHijri(hijriFor(date))});
      window.SukoonStorage?.set('calendar_saved_dates',list);
    }
    const c=$('ic-feature-content');
    c.innerHTML='';
    const p=document.createElement('p');
    p.textContent='یہ تاریخ اس ڈیوائس میں محفوظ ہو گئی ہے۔';
    c.appendChild(p);
  }

  function init(){
    const required=[
      'ic-month-heading','ic-month-number','ic-month-name','ic-month-year',
      'ic-hijri-heading','ic-editorial','ic-art-title','ic-art-subtitle',
      'ic-calendar-grid','ic-selected-gregorian','ic-selected-hijri',
      'ic-date-source','ic-event-detail','ic-prev','ic-next','ic-today',
      'ic-go-date','ic-search','ic-search-results','ic-clear-search',
      'ic-feature-panel','ic-feature-title','ic-feature-content','ic-feature-close'
    ];
    if(required.some(id=>!$(id))){
      console.error('SUKOON calendar: required HTML element missing');
      return;
    }

    initHijriMonth();
    $('ic-prev').addEventListener('click',()=>changeMonth(-1));
    $('ic-next').addEventListener('click',()=>changeMonth(1));
    $('ic-today').addEventListener('click',()=>goTo(new Date()));
    $('ic-go-date').value=iso(new Date());
    $('ic-go-date').addEventListener('change',e=>goTo(parseISO(e.target.value)));

    document.querySelectorAll('[data-view]').forEach(b=>
      b.addEventListener('click',()=>{
        view=b.dataset.view;
        if(view==='hijri')initHijriMonth();
        render();
      })
    );

    $('ic-search').addEventListener('input',e=>search(e.target.value));
    $('ic-clear-search').addEventListener('click',()=>{
      $('ic-search').value='';
      $('ic-search-results').hidden=true;
    });
    $('ic-feature-close').addEventListener('click',()=>$('ic-feature-panel').hidden=true);
    document.querySelectorAll('[data-feature]').forEach(b=>
      b.addEventListener('click',()=>showFeature(b.dataset.feature))
    );
    document.addEventListener('click',e=>{
      if(!e.target.closest('.ic-tools'))$('ic-search-results').hidden=true;
    });
    render();
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',init);
  }else{
    init();
  }
})();
