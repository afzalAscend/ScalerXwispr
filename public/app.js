const $=id=>document.getElementById(id);
let lang="kn";
const T={
 brand:["ಅಂಗನವಾಡಿ ಧ್ವನಿ ನೋಂದಣಿ","Anganwadi Voice Register"],
 tag:["ಒತ್ತಿ, ಭೇಟಿಯ ಬಗ್ಗೆ ಹೇಳಿ","Tap and tell me about the visit"],
 nIntro:["ಪರಿಚಯ","Intro"],nReg:["ನೋಂದಣಿ","Register"],nPriv:["ಗೌಪ್ಯತೆ","Privacy"],
 cardH:["ಅಂಗನವಾಡಿ ಮತ್ತು ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗಾಗಿ.","Built for Anganwadi and ASHA workers."],
 cardB:["ಒಂದು ಭೇಟಿಯನ್ನು ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಎರಡರಲ್ಲೂ ಹೇಳಿ.","Tell one visit in Kannada, English or both."],
 hReg:["ನೋಂದಣಿ","Register"],heardL:["ಕೇಳಿದ್ದು","Heard"],
 regEyebrow:["ಭೇಟಿ ನಮೂದು","Visit entry"],privEyebrow:["ನಿಮ್ಮ ಧ್ವನಿ, ನಿಮ್ಮ ಹಕ್ಕು","Your voice, your right"],
 micHint:["ಮಾತನಾಡಲು ಒತ್ತಿ","Tap to speak"],
 chipIdle:["ಸಿದ್ಧ","Ready"],chipListening:["ಕೇಳುತ್ತಿದ್ದೇನೆ","Listening"],chipError:["ತೊಂದರೆ","Error"],
 f:{name:["ಹೆಸರು","Name"],age:["ವಯಸ್ಸು (ತಿಂಗಳು)","Age (months)"],weight:["ತೂಕ (ಕೆಜಿ)","Weight (kg)"],height:["ಎತ್ತರ (ಸೆಂ.ಮೀ)","Height (cm)"],vac:["ಲಸಿಕೆ","Vaccines"],notes:["ಟಿಪ್ಪಣಿ","Notes"]},
 idle:["ಒತ್ತಿ, ಭೇಟಿಯ ಬಗ್ಗೆ ಹೇಳಿ","Tap and tell me about the visit"],
 listen:["ಕೇಳುತ್ತಿದ್ದೇನೆ…","Listening…"],
 sending:["ಲಿಪ್ಯಂತರಕ್ಕೆ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…","Sending for transcription…"],
 noise:["ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಹತ್ತಿರ ಬಂದು ಮತ್ತೆ ಹೇಳಿ.","I could not hear clearly. Please try again, a little closer."],
 over:["ಈ ನೋಂದಣಿ ಆರು ವರ್ಷದವರೆಗಿನ ಮಕ್ಕಳಿಗೆ","This register is for children up to six years"],
 wq:["ಈ ತೂಕ ಸರಿಯೇ?","Is that weight correct?"],
 wbad:["ದಯವಿಟ್ಟು ತೂಕವನ್ನು ಮತ್ತೆ ಹೇಳಿ","Please say the weight again"],
 digits:["ತೂಕವನ್ನು ಅಂಕಿ ಅಂಕಿಯಾಗಿ ಹೇಳಿ","Please say the weight digit by digit"],
 which:["ಯಾವುದು: ತೂಕ ಅಥವಾ ವಯಸ್ಸು?","Which one: weight or age?"],
 nostt:["ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ — API key ಹೊಂದಿಸಿಲ್ಲ. Chrome ಬಳಸಿ. ಡೆಮೊ ಲಭ್ಯ.","Speech service not available here: key not set. Use Chrome, or set SARVAM_API_KEY. Demo works."],
 micDenied:["ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ಬೇಕು. ವಿಳಾಸ ಪಟ್ಟಿಯ ಮೈಕ್ ಐಕಾನ್ ಮೇಲೆ ಒತ್ತಿ, 'Allow' ಆಯ್ಕೆಮಾಡಿ.","Microphone access is blocked. Click the mic icon in the address bar and choose Allow."],
 netErr:["ಧ್ವನಿ ಸೇವೆಗೆ ಸಂಪರ್ಕಿಸಲಾಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ, ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.","Could not reach the speech service. Check your internet and try again."],
 saved:["ಉಳಿಸಲಾಗಿದೆ.","Saved."],
 yes:["ಹೌದು","Yes"],chg:["ತಿದ್ದಿ","Change"],
 del:["ಈ ನಮೂದನ್ನು ಅಳಿಸಿ","Delete this entry"],delQ:["ಈ ನಮೂದನ್ನು ಅಳಿಸಬೇಕೇ?","Delete this entry?"],delY:["ಅಳಿಸಿ","Delete"],delN:["ಬೇಡ","Cancel"],
 deleted:["ನಮೂದನ್ನು ಅಳಿಸಲಾಗಿದೆ.","Entry deleted."],
 eW:["ತೂಕ (ಕೆಜಿ)","Weight (kg)"],eA:["ವಯಸ್ಸು (ತಿಂಗಳು)","Age (months)"],esave:["ಅನ್ವಯಿಸಿ","Apply"],
 demo:["ಡೆಮೊ","Demo"],
 hPriv:["ಗೌಪ್ಯತೆ","Privacy"],
 priv:["ಧ್ವನಿಯನ್ನು ಲಿಪ್ಯಂತರದ ತಕ್ಷಣ ಅಳಿಸಲಾಗುತ್ತದೆ. ಲಿಪ್ಯಂತರ ಉಳಿಸುವುದಿಲ್ಲ. ಧ್ವನಿ ಮತ್ತು AI ಸೇವೆಗಳು ಮಾಹಿತಿಯನ್ನು ಉಳಿಸಿಕೊಳ್ಳುವುದಿಲ್ಲ, ತರಬೇತಿಗೆ ಬಳಸುವುದಿಲ್ಲ.","Audio is deleted right after transcription. Transcripts are not stored. Speech and AI providers do not retain data or train on it."],
 credit:["ಡೆಮೊ ಡೇಟಾ ಮಾತ್ರ","Demo data only"],
 noKnVoice:["ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ. ಸ್ಪಷ್ಟ ಕನ್ನಡ ಓದಿಗಾಗಿ SARVAM_API_KEY ಹೊಂದಿಸಿ.","No Kannada voice on this device. Set SARVAM_API_KEY for clear Kannada read-back."],
 replay:["ಮತ್ತೆ ಕೇಳಿ","Replay"],
 engine:["ಧ್ವನಿ ಎಂಜಿನ್","Voice engines"],
 nRec:["ದಾಖಲೆಗಳು","Records"],
 recEyebrow:["ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ","Saved on this device"],
 hRec:["ದಾಖಲೆಗಳು","Records"],
 recEmpty:["ಇನ್ನೂ ಯಾವ ಭೇಟಿಯೂ ಉಳಿಸಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಭೇಟಿಯ ಬಗ್ಗೆ ಹೇಳಿ, ನಂತರ \"ಹೌದು\" ಒತ್ತಿ.","No visits saved yet. Tap the mic, tell me about a visit, then press Yes."],
 recGo:["ಭೇಟಿ ದಾಖಲಿಸಿ","Record a visit"],
 recExport:["CSV ಡೌನ್‌ಲೋಡ್","Download CSV"],
 recClear:["ಎಲ್ಲವನ್ನೂ ಅಳಿಸಿ","Delete all"],
 recClearQ:["ಎಲ್ಲಾ ದಾಖಲೆಗಳನ್ನು ಅಳಿಸಬೇಕೇ?","Delete all records?"],
 recNote:["ದಾಖಲೆಗಳು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತವೆ. ಬೇರೆ ಸಾಧನಕ್ಕೆ ಬೇಕಾದರೆ CSV ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.","Records stay in this browser only. Download a CSV to move them to another device."],
 recDel:["ಅಳಿಸಿ","Delete"]
};
const VK={Polio:"ಪೋಲಿಯೋ",BCG:"ಬಿಸಿಜಿ",Measles:"ದಡಾರ",Penta:"ಪೆಂಟಾ"};
const CLIPS=[
 {l:["ಇಂಗ್ಲಿಷ್ ಮಿಶ್ರ","English mix"],t:"Lakshmi’s baby, nine months, eight and a half kilos, polio vaccine given"},
 {l:["ಕನ್ನಡ","Kannada"],t:"ರಾಧಾ ಮಗು ಹನ್ನೆರಡು ತಿಂಗಳು ಒಂಬತ್ತೂವರೆ ಕಿಲೋ ಬಿಸಿಜಿ",conf:{name:.6,weight:.6}},
 {l:["ಒಂದೂವರೆ ವರ್ಷ","One and a half years"],t:"Asha’s baby, one and a half years, ten kilos, measles"},
 {l:["ಆರು ವರ್ಷ ಮೇಲೆ","Over six years"],t:"Ravi, eight years, twenty kilos"},
 {l:["ತೂಕ ತಪ್ಪು","Wrong weight"],t:"Meena’s baby, ten months, forty kilos"},
 {l:["ಶಬ್ದ","Noise"],t:""},
 {l:["ತೂಕ ಬದಲಿಸಿ","Change weight"],t:"weight alla, nine point two"},
 {l:["ಹೌದು","Haudu"],t:"haudu"}
];
const EN={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,forty:40,ondu:1};
const KN={"ಒಂದೂವರೆ":1.5,"ಎರಡೂವರೆ":2.5,"ಮೂರೂವರೆ":3.5,"ಏಳೂವರೆ":7.5,"ಎಂಟೂವರೆ":8.5,"ಒಂಬತ್ತೂವರೆ":9.5,"ಒಂದು":1,"ಎರಡು":2,"ಮೂರು":3,"ನಾಲ್ಕು":4,"ಐದು":5,"ಆರು":6,"ಏಳು":7,"ಎಂಟು":8,"ಒಂಬತ್ತು":9,"ಹತ್ತು":10,"ಹನ್ನೊಂದು":11,"ಹನ್ನೆರಡು":12,"ಇಪ್ಪತ್ತು":20};
const blank=()=>({name:"",age:null,weight:null,height:null,vac:[],notes:""});
let D=blank(),U=new Set(),state="idle",fails=0,pend=false,heard="",listening=false;
const tr=k=>T[k][lang==="kn"?0:1];
const vl=()=>D.vac.map(x=>lang==="kn"?VK[x]:x).join(", ");

function norm(s){
 s=s.toLowerCase();
 for(const k in KN)s=s.split(k).join(" "+KN[k]+" ");
 s=s.replace(/ardha\s+varsha/g," 0.5 varsha");
 s=s.replace(/\b[a-z]+\b/g,w=>w in EN?EN[w]:w);
 return s.replace(/(\d+)\s+and a half/g,"$1.5").replace(/(\d+)\s*(?:point|ಪಾಯಿಂಟ್)\s*(\d+)/g,"$1.$2");
}
const num=(s,re)=>{const m=s.match(re);return m?parseFloat(m[1]):null};
function parse(raw){
 const n=norm(raw),o=blank(),nm=raw.trim().match(/^([A-Za-z\u0C80-\u0CFF]+)/);
 if(nm)o.name=nm[1];
 const mo=num(n,/(\d+(?:\.\d+)?)\s*(?:months?|ತಿಂಗಳು)/),yr=num(n,/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|varsha|ವರ್ಷ)/);
 o.age=mo!==null?Math.round(mo):yr!==null?Math.round(yr*12):null;
 o.weight=num(n,/(\d+(?:\.\d+)?)\s*(?:kilos?|kgs?|kilograms?|ಕಿಲೋ|ಕೆಜಿ)/);
 o.height=num(n,/(\d+(?:\.\d+)?)\s*(?:cm|centimet\w*|ಸೆಂ)/);
 [["Polio",/polio|ಪೋಲಿಯೋ/i],["BCG",/bcg|ಬಿಸಿಜಿ/i],["Measles",/measles|ದಡಾರ/i],["Penta",/penta|ಪೆಂಟಾ/i]].forEach(([k,r])=>r.test(raw)&&o.vac.push(k));
 return o;
}
/* ---------- read-back: speech-friendly text (numbers as words, units spelled out) ---------- */
const KU=["ಸೊನ್ನೆ","ಒಂದು","ಎರಡು","ಮೂರು","ನಾಲ್ಕು","ಐದು","ಆರು","ಏಳು","ಎಂಟು","ಒಂಬತ್ತು","ಹತ್ತು","ಹನ್ನೊಂದು","ಹನ್ನೆರಡು","ಹದಿಮೂರು","ಹದಿನಾಲ್ಕು","ಹದಿನೈದು","ಹದಿನಾರು","ಹದಿನೇಳು","ಹದಿನೆಂಟು","ಹತ್ತೊಂಬತ್ತು"];
const KT={2:"ಇಪ್ಪತ್ತು",3:"ಮೂವತ್ತು",4:"ನಲವತ್ತು",5:"ಐವತ್ತು",6:"ಅರವತ್ತು",7:"ಎಪ್ಪತ್ತು",8:"ಎಂಬತ್ತು",9:"ತೊಂಬತ್ತು"};
const KSIGN={"ಒ":"ೊ","ಎ":"ೆ","ಐ":"ೈ","ಆ":"ಾ","ಏ":"ೇ"};
function knInt(n){                     // 0–99 in Kannada words, with the usual vowel sandhi (ಇಪ್ಪತ್ತು+ಒಂದು = ಇಪ್ಪತ್ತೊಂದು)
 if(n<20)return KU[n];
 const t=Math.floor(n/10),u=n%10,stem=KT[t];
 if(!u)return stem;
 const s=stem.slice(0,-1),w=KU[u],f=w[0];
 return s+(KSIGN[f]?KSIGN[f]+w.slice(1):w);
}
function knNum(x){                     // 8 -> ಎಂಟು · 8.5 -> ಎಂಟೂವರೆ · 0.5 -> ಅರ್ಧ · 8.3 -> ಎಂಟು ಪಾಯಿಂಟ್ ಮೂರು · >=100 stays digits
 x=+x;if(!isFinite(x)||x<0||x>=100)return String(x);
 const i=Math.floor(x),f=Math.round((x-i)*100)/100;
 if(!f)return knInt(i);
 if(f===.5)return i===0?"ಅರ್ಧ":knInt(i).slice(0,-1)+"ೂವರೆ";
 return knInt(i)+" ಪಾಯಿಂಟ್ "+String(f).split(".")[1].split("").map(d=>KU[+d]).join(" ");
}
const sp=x=>lang==="kn"?knNum(x):String(x);
function vlSpoken(){return D.vac.map(x=>lang==="kn"?VK[x]:x).join(lang==="kn"?", ":", ")}
let lastSpoken="";
function say(txt,err,spoken){
 $("prompt").textContent=T[txt]?tr(txt):txt;
 $("prompt").style.color=err?"var(--warn)":"";
 speakText(spoken||$("prompt").textContent);
}
function speakText(t){
 lastSpoken=t;
 Voice.speak(t,lang).then(r=>{
  const n=$("voiceNote");
  n.hidden=r!=="novoice";n.textContent=r==="novoice"?tr("noKnVoice"):"";
 }).catch(()=>{});
}
function sayRB(extra){say((extra?tr(extra)+" ":"")+readback(),0,(extra?tr(extra)+" ":"")+readbackSpoken())}
function readbackSpoken(){
 const kn=lang==="kn",p=[];
 if(D.name)p.push(D.name);
 if(D.age!==null)p.push(sp(D.age)+(kn?" ತಿಂಗಳು":" months old"));
 if(D.weight!==null)p.push(sp(D.weight)+(kn?" ಕಿಲೋ":" kilos"));
 if(D.height!==null)p.push(kn?sp(D.height)+" ಸೆಂಟಿಮೀಟರ್":"height "+D.height+" centimetres");
 if(D.vac.length)p.push(vlSpoken()+(kn?" ಕೊಟ್ಟಿದೆ":" given"));
 return p.join(", ")+(kn?". ಸರಿಯೇ?":". Is that correct?");
}
function readback(){
 const p=[];
 if(D.name)p.push(D.name);
 if(D.age!==null)p.push(D.age+(lang==="kn"?" ತಿಂಗಳು":" months"));
 if(D.weight!==null)p.push(D.weight+(lang==="kn"?" ಕಿಲೋ":" kilos"));
 if(D.height!==null)p.push(D.height+(lang==="kn"?" ಸೆಂ.ಮೀ":" cm"));
 if(D.vac.length)p.push(vl()+(lang==="kn"?" ಕೊಟ್ಟಿದೆ":" given"));
 return p.join(", ")+(lang==="kn"?". ಸರಿಯೇ?":". Correct?");
}
function didYouSpoken(){return lang==="kn"?`ನೀವು ${sp(D.weight)} ಕಿಲೋ ಎಂದು ಹೇಳಿದಿರಾ?`:`Did you say ${D.weight} kilos?`}
function didYou(){return lang==="kn"?`ನೀವು ${D.weight} ಕಿಲೋ ಎಂದು ಹೇಳಿದಿರಾ?`:`Did you say ${D.weight} kilos?`}
function setChip(mode){
 const chip=$("chip");
 chip.dataset.state=mode;
 chip.querySelector("b").textContent=tr(mode==="listening"?"chipListening":mode==="error"?"chipError":"chipIdle");
}
function render(){
 const rows=[["name",D.name],["age",D.age],["weight",D.weight],["height",D.height],["vac",vl()],["notes",D.notes]];
 $("form").innerHTML=rows.map(([k,v])=>{
  const e=v===""||v===null,u=U.has(k)||(!e&&(k==="age"||k==="weight")&&state==="confirm");
  return `<div class="row"><span class="up">${T.f[k][lang==="kn"?0:1]}</span><span class="val${u?" unsure":""}${e?" empty":""}">${e?"—":v}</span></div>`}).join("");
 $("heard").textContent=heard;
 $("actions").hidden=state!=="confirm";
 $("delbar").hidden=state!=="saved";
 $("saved").hidden=state!=="saved";
}

/* ---------- records: saved visits, stored on this device (localStorage, in-memory fallback) ---------- */
const REC_KEY="anganwadi.records.v1";
let recs=[],curId=null,recMem=null;
function loadRecs(){
 try{const v=JSON.parse(localStorage.getItem(REC_KEY)||"[]");return Array.isArray(v)?v:[]}
 catch(e){return recMem||[]}
}
let syncT=null;
function storeRecs(){
 recMem=recs;
 try{localStorage.setItem(REC_KEY,JSON.stringify(recs))}catch(e){}
 clearTimeout(syncT);                              // mirror to the server (docker volume); local copy stays as fallback
 syncT=setTimeout(()=>{try{fetch("/api/records",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(recs)}).catch(()=>{})}catch(e){}},250);
}
recs=loadRecs();
try{fetch("/api/records").then(r=>r.ok?r.json():null).then(list=>{
 if(!Array.isArray(list))return;
 if(list.length||!recs.length){recs=list;try{localStorage.setItem(REC_KEY,JSON.stringify(recs))}catch(e){}renderRecords()}
 else storeRecs();                                 // server empty, browser has records: push them up
}).catch(()=>{})}catch(e){}
function saveRecord(){
 curId="r"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 recs.unshift({id:curId,ts:Date.now(),name:D.name,age:D.age,weight:D.weight,height:D.height,vac:D.vac.slice(),notes:D.notes});
 storeRecs();renderRecords();
}
function removeRecord(id){recs=recs.filter(r=>r.id!==id);if(curId===id)curId=null;storeRecs();renderRecords()}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function fmtDate(ts){
 try{return new Date(ts).toLocaleString(lang==="kn"?"kn-IN":"en-IN",{dateStyle:"medium",timeStyle:"short"})}
 catch(e){return new Date(ts).toLocaleString()}
}
function renderRecords(){
 const list=$("recList");if(!list)return;
 $("recCount").textContent=recs.length?String(recs.length):"";
 $("recExport").disabled=$("recClear").disabled=!recs.length;
 $("recClearBar").hidden=!recs.length;
 if(!recs.length){
  list.innerHTML=`<div class="rec-empty"><p class="body">${esc(tr("recEmpty"))}</p><a class="ghost" href="#register">${esc(tr("recGo"))}</a></div>`;
  return;
 }
 const k=lang==="kn"?0:1,F=T.f;
 list.innerHTML=recs.map(r=>{
  const cells=[
   [F.age[k],r.age!==null?r.age:null],[F.weight[k],r.weight!==null?r.weight:null],[F.height[k],r.height!==null?r.height:null],
   [F.vac[k],r.vac.length?r.vac.map(x=>lang==="kn"?VK[x]:x).join(", "):null]
  ].map(([l,v])=>`<div class="rec-cell"><dt class="up small">${esc(l)}</dt><dd class="${v===null?"empty":""}">${v===null?"—":esc(v)}</dd></div>`).join("");
  return `<article class="rec" data-id="${r.id}">
   <header><h3>${esc(r.name||"—")}</h3><time>${esc(fmtDate(r.ts))}</time></header>
   <dl>${cells}</dl>
   <button class="ghost danger" data-del="${r.id}">${esc(tr("recDel"))}</button>
  </article>`}).join("");
}
function exportCsv(){
 const q=v=>'"'+String(v===null||v===undefined?"":v).replace(/"/g,'""')+'"';
 const rows=[["Date","Name","Age (months)","Weight (kg)","Height (cm)","Vaccines","Notes"]].concat(
  recs.map(r=>[new Date(r.ts).toISOString(),r.name,r.age,r.weight,r.height,r.vac.join("; "),r.notes]));
 const blob=new Blob(["\uFEFF"+rows.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="anganwadi-records.csv";
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function paintEngines(){
 const e=Voice.engines,nm={wispr:"Wispr Flow",sarvam:"Sarvam Saaras",webspeech:"Browser"},en=e("en"),kn=e("kn");
 $("engine").textContent=tr("engine")+" · English: "+(nm[en.stt]||"—")+" · ಕನ್ನಡ: "+(nm[kn.stt]||"—")+" · "+(en.tts==="sarvam"?"Sarvam Bulbul":"Browser")+" read-back";
}
Voice.onConfig(paintEngines);
function applyLang(){
 document.documentElement.lang=lang;
 $("bkn").setAttribute("aria-pressed",lang==="kn");$("ben").setAttribute("aria-pressed",lang==="en");
 document.querySelectorAll("[data-t]").forEach(e=>e.textContent=tr(e.dataset.t));
 ["yes","chg","del","delY","delN","esave"].forEach(i=>$(i).textContent=tr(i));
 ["recExport","recClear","replay"].forEach(i=>$(i).textContent=tr(i));
 paintEngines();$("recClearYes").textContent=tr("recDel");$("recClearNo").textContent=tr("delN");
 $("clips").innerHTML=CLIPS.map((c,i)=>`<button class="ghost" data-i="${i}">${c.l[lang==="kn"?0:1]}</button>`).join("");
 if(state==="idle")$("prompt").textContent=tr("idle");
 else if(state==="confirm")$("prompt").textContent=pend?didYou():readback();
 else if(state==="saved")$("prompt").textContent=tr("saved");
 setChip(listening?"listening":$("chip").dataset.state==="error"?"error":"idle");
 render();renderRecords();
}
function badWeight(){
 fails++;D.weight=null;U.add("weight");pend=false;
 if(state==="idle")state="confirm";
 render();
 if(fails>=3){$("editor").hidden=false;return say("digits",1)}
 say(fails===2?"digits":"wbad",1);
}
function yes(){
 if(pend){pend=false;U.delete("weight");render();return sayRB()}
 state="saved";U.clear();$("editor").hidden=true;saveRecord();render();
 $("prompt").textContent=tr("saved");Voice.cancelSpeech();
}
function correct(t){
 const v=num(norm(t.replace(/ಅಲ್ಲ|alla/g,"")),/(\d+(?:\.\d+)?)/),w=/weight|ತೂಕ/i.test(t),a=/\bage\b|ವಯಸ್ಸು/i.test(t);
 if(v===null||(!w&&!a))return say("which",1);
 if(w){if(v>25)return badWeight();D.weight=v;fails=0}
 else{if(v>72)return say("over",1);D.age=Math.round(v)}
 pend=false;U.delete("weight");render();sayRB();
}
function handle(text,conf={}){
 const t=text.trim();heard=t;$("heard").classList.remove("interim");
 if(t.length<3){render();return say("noise",1)}
 if(state==="confirm"){
  if(/change|alla|ಅಲ್ಲ|ತಿದ್ದ|ಬದಲಿಸಿ/i.test(t))return correct(t);
  if(/haudu|^yes|ಹೌದು/i.test(t))return yes();
 }
 const p=parse(t);
 if(p.age!==null&&p.age>72){D=blank();U.clear();state="idle";render();return say("over",1)}
 if(p.weight!==null&&p.weight>25)return badWeight();
 D=p;U=new Set();fails=0;state="confirm";pend=false;curId=null;
 if(conf.name&&conf.name<.8)U.add("name");
 if(p.weight!==null&&conf.weight&&conf.weight<.8){pend=true;U.add("weight");render();return say(didYou(),0,didYouSpoken())}
 if(p.weight!==null&&p.age!==null&&p.age<24&&p.weight>20){U.add("weight");render();return sayRB("wq")}
 render();sayRB();
}

/* ---------- voice wiring ---------- */
const meters=[...document.querySelectorAll(".meter")],mics=[...document.querySelectorAll("button.mic")];
meters.forEach(m=>{for(let i=0;i<14;i++)m.appendChild(document.createElement("i"))});
const meterBars=()=>meters.flatMap(m=>[...m.children]);
function setMics(v){mics.forEach(m=>m.setAttribute("aria-pressed",v))}
function paintMeter(raw){
 meterBars().forEach((b,i)=>{const on=raw*16>i;b.classList.toggle("on",on);b.classList.toggle("hot",on&&i>10);b.style.height=on?(7+i*2.1)+"px":"5px"});
}
function clearMeter(){meterBars().forEach(b=>{b.classList.remove("on","hot");b.style.height="5px"})}

function beginListening(){
 if(listening){Voice.stop();return}      // second tap stops (cloud: sends audio)
 listening=true;setMics("true");setChip("listening");
 Voice.cancelSpeech();                         // never let the app's own voice leak into the recording
 $("prompt").textContent=tr("listen");$("prompt").style.color="";
 Voice.start(Voice.langCode(lang),{
  onLevel:raw=>paintMeter(raw),
  onInterim:t=>{heard=t;$("heard").textContent=t;$("heard").classList.add("interim")},
  onUploading:()=>{$("prompt").textContent=tr("sending");$("prompt").style.color=""},
  onFinal:t=>{handle(t)},
  onError:key=>{setChip("error");say(key,1);setTimeout(()=>{if(!listening)setChip("idle")},2600)},
  onState:on=>{listening=on;setMics(String(on));clearMeter();if(!on)setChip("idle")}
 });
}

/* ---------- events ---------- */
$("clips").onclick=e=>{const b=e.target.closest("button");if(b){const c=CLIPS[b.dataset.i];handle(c.t,c.conf)}};
$("demoThumb").onclick=()=>handle(CLIPS[0].t);
mics.forEach(m=>m.onclick=beginListening);
$("yes").onclick=yes;
$("replay").onclick=()=>speakText(lastSpoken||($("prompt").textContent));
$("chg").onclick=()=>{if(pend){badWeight()}else say("which")};
$("esave").onclick=()=>{
 const w=parseFloat($("iw").value),a=parseInt($("ia").value,10);
 if(w>0&&w<=25){D.weight=w;fails=0}
 if(a>=0&&a<=72)D.age=a;
 $("editor").hidden=true;render();sayRB();
};
$("del").onclick=()=>{$("delbar").hidden=true;$("delq").hidden=false};
$("delN").onclick=()=>{$("delq").hidden=true;$("delbar").hidden=false};
$("delY").onclick=()=>{$("delq").hidden=true;if(curId)removeRecord(curId);D=blank();U.clear();state="idle";heard="";render();say("deleted")};
$("bkn").onclick=()=>{lang="kn";applyLang()};
$("ben").onclick=()=>{lang="en";applyLang()};
document.querySelectorAll(".links a").forEach(a=>a.onclick=()=>{
 document.querySelectorAll(".links a").forEach(x=>x.classList.toggle("active",x===a));
});
addEventListener("scroll",()=>{$("nav").classList.toggle("scrolled",scrollY>8)},{passive:true});
/* highlight nav link of the section in view */
const secObs=new IntersectionObserver(es=>{
 es.forEach(en=>{if(en.isIntersecting){
  document.querySelectorAll(".links a").forEach(x=>x.classList.toggle("active",x.dataset.sec===en.target.id));
 }});
},{rootMargin:"-45% 0px -45% 0px"});
["top","register","records","privacy"].forEach(id=>secObs.observe($(id)));

$("recList").onclick=e=>{const b=e.target.closest("[data-del]");if(b)removeRecord(b.dataset.del)};
$("recExport").onclick=exportCsv;
$("recClear").onclick=()=>{$("recClearBar").hidden=true;$("recClearQ").hidden=false};
$("recClearNo").onclick=()=>{$("recClearQ").hidden=true;$("recClearBar").hidden=false};
$("recClearYes").onclick=()=>{recs=[];curId=null;storeRecs();$("recClearQ").hidden=true;renderRecords()};
addEventListener("storage",e=>{if(e.key===REC_KEY){recs=loadRecs();renderRecords()}});
applyLang();
