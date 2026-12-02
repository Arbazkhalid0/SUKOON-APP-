
/* =====================================================
   SUKOON — PRAYER ORBIT INTERACTION
   Reversible prayer marks • Live progress • Weekly view
===================================================== */
(() => {
  "use strict";

  const records=window.SukoonPrayerRecords;
  if(!records){
    console.error("SUKOON Prayer Records engine missing.");
    return;
  }

  const $=id=>document.getElementById(id);
  let selectedDate=records.todayDate();

  const prayers=[
    {key:"fajr",name:"فجر",en:"FAJR",icon:"☀"},
    {key:"dhuhr",name:"ظہر",en:"DHUHR",icon:"◉"},
    {key:"asr",name:"عصر",en:"ASR",icon:"◒"},
    {key:"maghrib",name:"مغرب",en:"MAGHRIB",icon:"◉"},
    {key:"isha",name:"عشاء",en:"ISHA",icon:"☾"}
  ];

  const names=Object.fromEntries(prayers.map(p=>[p.key,p.name]));

  function localDateObject(dateText){
    const [y,m,d]=dateText.split("-").map(Number);
    return new Date(y,m-1,d,12,0,0);
  }

  function formatDate(dateText){
    return new Intl.DateTimeFormat("ur-PK",{
      weekday:"long",day:"numeric",month:"long",year:"numeric"
    }).format(localDateObject(dateText));
  }

  function formatTime(value){
    if(!value) return "";
    const date=new Date(value);
    if(Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("ur-PK",{
      hour:"numeric",minute:"2-digit"
    }).format(date);
  }

  function renderDate(){
    const today=records.todayDate();
    $("selected-date").textContent=selectedDate===today?"آج":formatDate(selectedDate);
    $("date-full").textContent=formatDate(selectedDate);
    $("hero-date").textContent=selectedDate===today?"آج کا ریکارڈ":formatDate(selectedDate);
    $("top-date").textContent=selectedDate===today?"TODAY":"PRAYER RECORD";
    $("next-day").disabled=selectedDate>=today;
  }

  function renderProgress(summary){
    const percent=Math.round(summary.ada/5*100);
    $("progress-count").textContent=`${summary.ada}/5`;
    $("progress-percent").textContent=`${percent}% COMPLETE`;
    $("hero-ring").style.setProperty("--progress",`${percent}%`);
    $("progress-caption").textContent=`پانچ میں سے ${summary.ada} مکمل`;
    $("pending-count").textContent=summary.pending;
    $("current-streak").textContent=records.getStreak().current;
  }

  function renderPrayer(prayer,day){
    const item=day.prayers[prayer.key]||{status:"pending"};
    const ada=item.status==="ada";
    const qaza=item.status==="qaza";

    const status=ada
      ? `ادا ہوگئی · ${formatTime(item.performedAt)}`
      : qaza
        ? "قضا ریکارڈ میں محفوظ"
        : "ابھی باقی ہے";

    const action=ada
      ? `<button type="button" class="orbit-check checked" data-action="toggle" data-prayer="${prayer.key}" aria-label="${prayer.name} کا نشان ہٹائیں" title="دوبارہ دبائیں تو نشان ہٹ جائے گا">✓</button>`
      : qaza
        ? `<button type="button" class="orbit-check qaza" data-action="qaza-paid" data-prayer="${prayer.key}">قضا ادا</button>`
        : `<button type="button" class="orbit-check" data-action="toggle" data-prayer="${prayer.key}" aria-label="${prayer.name} ادا کریں">○</button>`;

    let correction="";
    if(qaza){
      correction=`
        <button type="button" class="orbit-correction" data-action="show-correction" data-prayer="${prayer.key}">
          یہ نماز اصل میں ادا کی تھی؟ ریکارڈ درست کریں
        </button>
        <div class="orbit-correction-box" id="correction-${prayer.key}" hidden>
          <label for="correction-time-${prayer.key}">اصل ادائیگی کی تاریخ اور وقت</label>
          <input type="datetime-local" id="correction-time-${prayer.key}">
          <button type="button" data-action="correct" data-prayer="${prayer.key}">درست ریکارڈ محفوظ کریں</button>
        </div>`;
    }

    return `
      <article class="prayer-orbit-row ${ada?"is-ada":qaza?"is-qaza":""}">
        <div class="orbit-symbol">${ada?"✓":prayer.icon}</div>
        <div class="orbit-prayer-name">
          <strong>${prayer.name}</strong>
          <small>${prayer.en}</small>
          <em>${status}</em>
        </div>
        ${action}
        ${correction}
      </article>`;
  }

  function renderPrayers(){
    const day=records.getDay(selectedDate);
    $("prayer-list").innerHTML=prayers.map(p=>renderPrayer(p,day)).join("");
  }

  function renderWeek(){
    const today=records.todayDate();
    const days=[];

    for(let i=6;i>=0;i--){
      const date=records.shiftDate(today,-i);
      const summary=records.getDaySummary(date);
      const weekday=new Intl.DateTimeFormat("ur-PK",{
        weekday:"short"
      }).format(localDateObject(date));
      days.push({date,summary,weekday});
    }

    $("week-bars").innerHTML=days.map(day=>{
      const height=Math.max(4,Math.round(day.summary.ada/5*61));
      return `
        <div class="orbit-week-day" title="${day.date}: ${day.summary.ada}/5">
          <div class="orbit-week-column">
            <div class="orbit-week-bar ${day.summary.complete?"complete":""}" style="height:${height}px"></div>
          </div>
          <small>${day.weekday}</small>
        </div>`;
    }).join("");
  }

  function render(){
    renderDate();
    const summary=records.getDaySummary(selectedDate);
    renderProgress(summary);
    renderPrayers();
    renderWeek();
  }

  function changeDate(amount){
    const next=records.shiftDate(selectedDate,amount);
    if(!next||next>records.todayDate()) return;
    selectedDate=next;
    render();
  }

  $("previous-day").addEventListener("click",()=>changeDate(-1));
  $("next-day").addEventListener("click",()=>changeDate(1));

  $("prayer-list").addEventListener("click",event=>{
    const button=event.target.closest("[data-action]");
    if(!button) return;

    const action=button.dataset.action;
    const key=button.dataset.prayer;
    if(!names[key]) return;

    if(action==="show-correction"){
      const box=$(`correction-${key}`);
      if(box) box.hidden=!box.hidden;
      return;
    }

    if(action==="toggle"){
      const current=records.getDay(selectedDate).prayers[key];

      if(current.status==="ada"){
        if(!confirm(`${names[key]} کا ادا ہونے والا نشان ہٹا دیں؟`)) return;
        const ok=records.unmarkPrayerAda(selectedDate,key);
        if(!ok) alert("ریکارڈ تبدیل نہیں ہو سکا۔");
      }else{
        if(!confirm(`${names[key]} کی نماز ادا ہونے کی تصدیق کریں؟`)) return;
        const ok=records.markPrayerAda(selectedDate,key);
        if(!ok) alert("یہ ریکارڈ تبدیل نہیں ہو سکا۔ ممکن ہے اس قضا کی ادائیگی پہلے ہی درج ہو۔");
      }
      render();
      return;
    }

    if(action==="qaza-paid"){
      if(!confirm(`${names[key]} کی قضا نماز ادا ہو گئی؟`)) return;
      const ok=records.markQazaPaid(selectedDate,key);
      if(!ok) alert("قضا ریکارڈ اپڈیٹ نہیں ہو سکا۔");
      render();
      return;
    }

    if(action==="correct"){
      const input=$(`correction-time-${key}`);
      if(!input?.value){
        alert("اصل تاریخ اور وقت منتخب کریں۔");
        return;
      }

      const actual=new Date(input.value);
      if(Number.isNaN(actual.getTime())||actual>new Date()){
        alert("ماضی کی درست تاریخ اور وقت منتخب کریں۔");
        return;
      }

      if(!confirm("کیا آپ تصدیق کرتے ہیں کہ یہ نماز اسی وقت ادا ہوئی تھی؟")) return;
      const ok=records.markPrayerAda(selectedDate,key,actual);
      if(!ok) alert("ریکارڈ درست نہیں ہو سکا۔");
      render();
    }
  });

  window.addEventListener("sukoon:prayer-records-updated",()=>{
    render();
  });

  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden){
      records.reconcileExpiredPrayers();
      render();
    }
  });

  render();
})();
