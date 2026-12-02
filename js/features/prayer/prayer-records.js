
/* =====================================================
   SUKOON — PRAYER RECORDS ENGINE
   Backward-compatible storage + reversible Ada marking
===================================================== */
(() => {
  "use strict";

  const STORAGE_KEY = "prayer_records_v1";
  const PRAYERS = [
    {key:"fajr",name:"فجر"},
    {key:"dhuhr",name:"ظہر"},
    {key:"asr",name:"عصر"},
    {key:"maghrib",name:"مغرب"},
    {key:"isha",name:"عشاء"}
  ];
  const KEYS = PRAYERS.map(p => p.key);

  function readDatabase() {
    try {
      const data = window.SukoonStorage
        ? window.SukoonStorage.get(STORAGE_KEY,null)
        : JSON.parse(localStorage.getItem("sukoon_"+STORAGE_KEY));

      if (data && typeof data === "object") {
        return {
          ...data,
          version:2,
          days:data.days || {},
          qaza:Array.isArray(data.qaza) ? data.qaza : []
        };
      }
    } catch(e) {
      console.error("SUKOON records read error:",e);
    }
    return {version:2,days:{},qaza:[],updatedAt:null};
  }

  let database = readDatabase();

  function save() {
    database.updatedAt = new Date().toISOString();
    try {
      return window.SukoonStorage
        ? window.SukoonStorage.set(STORAGE_KEY,database)
        : (localStorage.setItem("sukoon_"+STORAGE_KEY,JSON.stringify(database)),true);
    } catch(e) {
      console.error("SUKOON records save error:",e);
      return false;
    }
  }

  function notify() {
    save();
    window.dispatchEvent(new CustomEvent("sukoon:prayer-records-updated",{
      detail:{updatedAt:database.updatedAt}
    }));
  }

  function timezone() {
    return window.SukoonStorage?.get("location",null)?.timezone || "Asia/Karachi";
  }

  function todayDate() {
    const p = new Intl.DateTimeFormat("en-CA",{
      timeZone:timezone(),year:"numeric",month:"2-digit",day:"2-digit"
    }).formatToParts(new Date());
    const o={};
    p.forEach(x=>{if(x.type!=="literal")o[x.type]=x.value;});
    return `${o.year}-${o.month}-${o.day}`;
  }

  function shiftDate(value,amount) {
    if(!validDate(value)) return null;
    const [y,m,d]=value.split("-").map(Number);
    const date=new Date(Date.UTC(y,m-1,d+amount));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,"0")}-${String(date.getUTCDate()).padStart(2,"0")}`;
  }

  function validDate(value) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||""))) return false;
    const [y,m,d]=value.split("-").map(Number);
    const x=new Date(Date.UTC(y,m-1,d));
    return x.getUTCFullYear()===y && x.getUTCMonth()===m-1 && x.getUTCDate()===d;
  }

  function cleanTime(value) {
    return String(value||"").replace(/\s*\([^)]*\)/g,"").trim().slice(0,5);
  }

  function zonedDateTime(dateText,timeText) {
    if(!validDate(dateText)||!timeText) return null;
    const [y,m,d]=dateText.split("-").map(Number);
    const [h,min]=cleanTime(timeText).split(":").map(Number);
    if(!Number.isInteger(h)||!Number.isInteger(min)||h>23||min>59) return null;

    const zone=timezone();
    const target=Date.UTC(y,m-1,d,h,min,0);
    let guess=target;

    for(let i=0;i<4;i++) {
      const parts=new Intl.DateTimeFormat("en-GB",{
        timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",
        hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"
      }).formatToParts(new Date(guess));
      const o={};
      parts.forEach(x=>{if(x.type!=="literal")o[x.type]=Number(x.value);});
      guess += target-Date.UTC(o.year,o.month-1,o.day,o.hour,o.minute,o.second);
    }
    return new Date(guess);
  }

  function createDay(date) {
    const prayers={};
    PRAYERS.forEach(p=>prayers[p.key]={
      status:"pending",performedAt:null,missedAt:null
    });
    return {date,prayers,timings:null,createdAt:new Date().toISOString()};
  }

  function ensureDay(date) {
    if(!database.days[date]) database.days[date]=createDay(date);
    const day=database.days[date];
    if(!day.prayers) day.prayers={};
    PRAYERS.forEach(p=>{
      if(!day.prayers[p.key]) day.prayers[p.key]={status:"pending",performedAt:null,missedAt:null};
    });
    return day;
  }

  function findQazaAny(date,key) {
    return database.qaza.find(x=>x.originalDate===date&&x.prayer===key);
  }

  function findOutstanding(date,key) {
    return database.qaza.find(x=>x.originalDate===date&&x.prayer===key&&x.status==="outstanding");
  }

  function addQaza(date,key,reason="automatic",missedAt=null) {
    const existing=findQazaAny(date,key);
    if(existing) return existing;
    const p=PRAYERS.find(x=>x.key===key);
    if(!p) return null;
    const item={
      id:`${date}_${key}`,prayer:key,prayerName:p.name,
      originalDate:date,status:"outstanding",reason,
      missedAt:missedAt||new Date().toISOString(),
      paidAt:null,correctedAt:null
    };
    database.qaza.push(item);
    return item;
  }

  function registerDayTimings(date,timings,nextDayTimings=null) {
    if(!validDate(date)||!timings) return false;
    const expiryTimes={
      fajr:timings.Sunrise,
      dhuhr:timings.Asr,
      asr:timings.Maghrib,
      maghrib:timings.Isha,
      isha:nextDayTimings?.Fajr||null
    };
    const expiryAt={};
    Object.entries(expiryTimes).forEach(([key,time])=>{
      if(!time) return;
      const expiryDate=key==="isha"?shiftDate(date,1):date;
      const parsed=zonedDateTime(expiryDate,time);
      if(parsed&&!Number.isNaN(parsed.getTime())) expiryAt[key]=parsed.toISOString();
    });

    ensureDay(date).timings={
      savedAt:new Date().toISOString(),
      prayerTimes:{
        Fajr:timings.Fajr||null,Sunrise:timings.Sunrise||null,
        Dhuhr:timings.Dhuhr||null,Asr:timings.Asr||null,
        Maghrib:timings.Maghrib||null,Isha:timings.Isha||null
      },
      expiryAt
    };
    notify();
    return true;
  }

  function reconcileExpiredPrayers(now=new Date()) {
    let changed=false;
    Object.entries(database.days).forEach(([date,day])=>{
      if(!day.timings?.expiryAt) return;
      PRAYERS.forEach(p=>{
        const record=day.prayers?.[p.key];
        if(!record||record.status!=="pending") return;
        const expiry=day.timings.expiryAt[p.key];
        if(!expiry) return;
        const time=new Date(expiry);
        if(!Number.isNaN(time.getTime())&&now>=time) {
          record.status="qaza";
          record.missedAt=time.toISOString();
          addQaza(date,p.key,"automatic",time.toISOString());
          changed=true;
        }
      });
    });
    if(changed) notify();
    return changed;
  }

  function markPrayerAda(date,key,performedAt=new Date()) {
    if(!validDate(date)||!KEYS.includes(key)) return false;
    const when=new Date(performedAt);
    if(Number.isNaN(when.getTime())||when>new Date()) return false;

    const day=ensureDay(date);
    const record=day.prayers[key];
    const qaza=findQazaAny(date,key);

    // A qaza already paid cannot be relabelled as Ada on its original date.
    if(qaza?.status==="paid") return false;

    if(qaza?.status==="outstanding") {
      qaza.status="corrected_to_ada";
      qaza.correctedAt=when.toISOString();
    }

    record.status="ada";
    record.performedAt=when.toISOString();
    record.missedAt=null;
    notify();
    return true;
  }

  function unmarkPrayerAda(date,key) {
    if(!validDate(date)||!KEYS.includes(key)) return false;
    const day=ensureDay(date);
    const record=day.prayers[key];
    if(record.status!=="ada") return false;

    const qaza=findQazaAny(date,key);
    const expiry=day.timings?.expiryAt?.[key];
    const expired=expiry && Date.now()>=new Date(expiry).getTime();

    if(qaza?.status==="corrected_to_ada") {
      qaza.status="outstanding";
      qaza.correctedAt=null;
      record.status="qaza";
      record.missedAt=qaza.missedAt||expiry||null;
    } else if(qaza?.status==="paid") {
      record.status="qaza";
      record.missedAt=qaza.missedAt||null;
    } else if(expired) {
      const item=addQaza(date,key,"automatic",expiry);
      record.status="qaza";
      record.missedAt=item?.missedAt||expiry;
    } else {
      record.status="pending";
      record.missedAt=null;
    }

    record.performedAt=null;
    notify();
    return true;
  }

  function togglePrayerAda(date,key,performedAt=new Date()) {
    const day=ensureDay(date);
    return day.prayers[key]?.status==="ada"
      ? unmarkPrayerAda(date,key)
      : markPrayerAda(date,key,performedAt);
  }

  function markQazaPaid(date,key,paidAt=new Date()) {
    if(!validDate(date)||!KEYS.includes(key)) return false;
    const item=findOutstanding(date,key);
    if(!item) return false;
    const when=new Date(paidAt);
    if(Number.isNaN(when.getTime())||when>new Date()) return false;
    item.status="paid";
    item.paidAt=when.toISOString();
    ensureDay(date).prayers[key].status="qaza";
    notify();
    return true;
  }

  function addManualQaza(date,key) {
    if(!validDate(date)||!KEYS.includes(key)||date>todayDate()) return false;
    if(findQazaAny(date,key)) return false;
    const day=ensureDay(date);
    if(day.prayers[key].status==="ada") return false;
    const item=addQaza(date,key,"manual");
    if(!item) return false;
    day.prayers[key].status="qaza";
    day.prayers[key].missedAt=item.missedAt;
    notify();
    return true;
  }

  function getDay(date=todayDate()) {
    const day=database.days[date]||createDay(date);
    return JSON.parse(JSON.stringify(day));
  }

  function getDaySummary(date=todayDate()) {
    const day=getDay(date);
    const result={date,ada:0,qaza:0,pending:0,complete:false,prayers:day.prayers};
    PRAYERS.forEach(p=>{
      const status=day.prayers[p.key]?.status;
      if(status==="ada") result.ada++;
      else if(status==="qaza") result.qaza++;
      else result.pending++;
    });
    result.complete=result.ada===5;
    return result;
  }

  function getQazaHistory(filter="all") {
    return database.qaza
      .filter(x=>filter==="all"||x.status===filter)
      .sort((a,b)=>b.originalDate.localeCompare(a.originalDate))
      .map(x=>({...x}));
  }

  function getQazaSummary() {
    return {
      total:database.qaza.length,
      outstanding:database.qaza.filter(x=>x.status==="outstanding").length,
      paid:database.qaza.filter(x=>x.status==="paid").length,
      corrected:database.qaza.filter(x=>x.status==="corrected_to_ada").length
    };
  }

  function getCompletedDates() {
    return Object.keys(database.days).filter(date=>
      PRAYERS.every(p=>database.days[date].prayers?.[p.key]?.status==="ada")
    ).sort();
  }

  function getStreak() {
    const completed=getCompletedDates(),today=todayDate(),set=new Set(completed);
    let longest=0,run=0;
    completed.forEach((date,i)=>{
      if(i&&shiftDate(completed[i-1],1)!==date) run=0;
      run++;longest=Math.max(longest,run);
    });
    let cursor=set.has(today)?today:shiftDate(today,-1),current=0;
    while(set.has(cursor)){current++;cursor=shiftDate(cursor,-1);}
    return {current,longest,totalCompletedDays:completed.length,completedDates:completed};
  }

  function getMonthSummary(year,month) {
    const prefix=`${year}-${String(month).padStart(2,"0")}`;
    const dates=Object.keys(database.days).filter(d=>d.startsWith(prefix));
    const result={year,month,recordedDays:dates.length,completeDays:0,ada:0,qaza:0,pending:0};
    dates.forEach(date=>{
      const s=getDaySummary(date);
      result.ada+=s.ada;result.qaza+=s.qaza;result.pending+=s.pending;
      if(s.complete) result.completeDays++;
    });
    return result;
  }

  window.SukoonPrayerRecords={
    prayers:PRAYERS,todayDate,shiftDate,registerDayTimings,
    reconcileExpiredPrayers,markPrayerAda,unmarkPrayerAda,togglePrayerAda,
    markQazaPaid,addManualQaza,getDay,getDaySummary,getQazaHistory,
    getQazaSummary,getStreak,getCompletedDates,getMonthSummary,
    getLastTimingDate(){
      const dates=Object.keys(database.days).filter(d=>database.days[d]?.timings?.prayerTimes).sort();
      return dates.at(-1)||null;
    },
    getRecordedDates(){return Object.keys(database.days).sort();},
    refresh(){database=readDatabase();return true;},
    exportData(){return JSON.parse(JSON.stringify(database));}
  };

  reconcileExpiredPrayers();
  window.setInterval(()=>reconcileExpiredPrayers(),60000);
})();
