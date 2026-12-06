/* Digi-Dictation front end: vanilla JS single-page app na kumakausap sa PHP API (api/...) */
const IC=["🎧","🖼️","✍️","🧩","🎙️"];
const RULES=["Makinig nang mabuti sa audio.","Basahing mabuti ang bawat tanong.","Sumagot nang tapat sa bawat gawain.","Sundin ang panuto sa bawat gawain."];
const ABT=[
{t:"Tungkol",ic:"ℹ️",h:()=>`<p>Ang <b>Digi-Dictation: Isang Audio-Visual na mga Gawain</b> ay website na binuo bilang makabagong kagamitang pampagkatuto na naglalayong mapahusay ang kasanayan ng mga mag-aaral sa wastong pagbabaybay ng mga salitang hiram sa Ingles. Nagtatampok ito ng <b>limang interaktibong gawain</b> na pinagsasama ang tunog at mga biswal na elemento upang maging mas kawili-wili at makabuluhan ang pagkatuto.</p>`},
{t:"Layunin",ic:"🎯",h:()=>`<p>Nilalayon ng Digi-Dictation na mapahusay ang kasanayan ng mga mag-aaral sa <b>pagkilala, pag-unawa, at wastong pagbabaybay</b> ng mga salitang hiram sa Ingles sa pamamagitan ng mga interaktibong gawaing gumagamit ng tunog at biswal na elemento.</p>`},
{t:"Mga Gawain",ic:"🎮",h:()=>`<p>Limang interaktibong gawain:</p><div class="grid">${S.acts.map((g,i)=>`<div><em>${IC[i]}</em><b>Gawain ${g.id}: ${esc(g.title)}</b><br><small>${esc(g.description)}</small></div>`).join("")}</div>`},
{t:"Ortograpiya",ic:"📚",h:()=>`<p><b>Batayan: Ortograpiyang Pambansa (2015)</b> — gabay na naglalaman ng mga tuntunin sa wastong pagsulat at pagbabaybay ng mga salita sa wikang Filipino.</p><div class="grid"><div><em>🔤</em><b>1. Alpabetong Filipino</b><br><small>28 titik, kabilang ang 8 dagdag: C, F, J, Ñ, Q, V, X, at Z.</small></div><div><em>✂️</em><b>2. Pagpapantig</b><br><small>Paghahati ng salita ayon sa mga pantig na bumubuo rito.</small></div><div><em>🗣️</em><b>3. Pagbaybay na Pasalita</b><br><small>Tamang pagbigkas sa mga titik o pantig na bumubuo sa isang salita.</small></div><div><em>✍️</em><b>4. Pagbaybay na Pasulat</b><br><small>Tamang pagsulat at pagkakasunod-sunod ng mga titik sa isang salita.</small></div><div><em>🔁</em><b>5. Panghihiram ng mga Salita</b><br><small>Pagkuha ng salita mula sa ibang wika at pagsulat ayon sa mga tuntunin ng ortograpiya.</small></div></div><p><b>Bakit mahalaga ito sa Digi-Dictation?</b> Ang Ortograpiyang Pambansa ang batayan sa pagpili at wastong pagsulat ng mga salitang hiram sa Ingles na ginagamit sa bawat gawain.</p>`}];

const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const fmtT=t=>Math.floor(t/60)+":"+String(t%60).padStart(2,"0");
let S={user:null,admin:false,cfg:{pts:10,att:3,n:10,t:0,tts:true},acts:[],prog:{},seen:[],csrf:""},
 page="home",ab=0,lbTab=0,LB=[],G=null,tm=null,aud=null,lbT=null,adm={n:1,data:null};
const A=n=>S.acts.find(a=>+a.id===n)||{title:"",instructions:"",description:""};

async function api(path,method="GET",body){
 const o={method,credentials:"same-origin",headers:{"X-CSRF-Token":S.csrf,Accept:"application/json"}};
 if(body instanceof FormData)o.body=body;else if(body!==undefined){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(body)}
 const r=await fetch("api/"+path,o);let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const e=new Error(j.error||("Error "+r.status));e.status=r.status;throw e}return j}
const run=p=>p.catch(e=>toast(e.message));
function toast(m){const d=document.createElement("div");d.textContent=m;d.style.cssText="position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#3E513B;color:#D9B45B;padding:10px 18px;border-radius:99px;font-weight:800;z-index:9;max-width:90vw;text-align:center";document.body.appendChild(d);setTimeout(()=>d.remove(),3000)}
async function boot(){const j=await api("bootstrap");S.csrf=j.csrf;S.admin=j.admin;S.user=j.user;S.cfg=j.settings;S.acts=j.activities;S.prog=j.progress||{};S.seen=j.seen||[]}
const loadProg=async()=>{const j=await api("bootstrap");S.prog=j.progress||{}};

function go(p){page=p;if(G&&G.rec){try{G.rec.stop()}catch(e){}G.rec=null;G.listening=false}clearInterval(lbT);lbT=null;if(aud)aud.pause();if(window.speechSynthesis)speechSynthesis.cancel();window.scrollTo(0,0);render();
 if(p==="board"){loadLB();lbT=setInterval(loadLB,10000)}}
const seenAll=()=>ABT.every((_,i)=>S.seen.includes(i));
function navTo(p){if(!S.user&&!S.admin&&!["home","board","credits"].includes(p)){toast("Mag-login muna 👤");return go("home")}
 if(p==="hub"&&!S.admin&&!seenAll()){toast("Basahin muna ang lahat ng bahagi 📚");return go("about")}go(p)}
function nav(){const it=[["home","🏠","Home"],["about","📚","Alamin"],["hub","🎮","Mga Gawain"],["board","🏆","Leaderboard"],["progress","📈","Progreso"],["credits","👥","Mananaliksik"]],c=/^g\d|result/.test(page)?"hub":page;
 return `<header class="top"><b class="brand">🎧 Digi-Dictation</b>${S.user?`<span class="hi">Kumusta, ${esc(S.user.name)}! 👋</span>`:""}</header><nav class="tabs2">${it.map(x=>`<button class="${c===x[0]?"on":""}" onclick="navTo('${x[0]}')"><span>${x[1]}</span>${x[2]}</button>`).join("")}<button class="${page==="admin"||page==="adminlogin"?"on":""}" onclick="go(S.admin?'admin':'adminlogin')"><span>🛠</span>Admin</button></nav>`}
function render(){const f={home,about,hub,g1:()=>game(1),g2:()=>game(2),g3:()=>game(3),g4:()=>game(4),g5:()=>game(5),progress:progPage,credits,board,admin:adminPage,adminlogin,result}[page];
 $("#app").innerHTML=(page==="home"?"":nav())+f()}

/* ---------- Home / login ---------- */
function home(){return `<section class="hero"><div class="logos"><img src="assets/img/pit.png" alt="PIT"><img class="w" src="assets/img/cte.png" alt="CTE"><img src="assets/img/lhs.png" alt="LHS"></div>
<h1>Digi-Dictation</h1><div class="sub">Isang Audio-Visual na mga Gawain sa pagbabaybay ng mga salitang hiram</div>
<div class="wave">${Array.from({length:19},(_,i)=>`<i style="animation-delay:${(i%7)*.12}s"></i>`).join("")}</div>
<div class="tag">📍 Pakinggan, Subukan, Baybayin</div>
<p>Maligayang pagdating sa Digi-Dictation! Handa ka na bang hasain ang iyong kakayahan sa wastong pagbabaybay ng mga salitang hiram sa Ingles?</p>
${S.user?`<p style="font-weight:800;font-size:19px">Kumusta, ${esc(S.user.name)}! 👋</p><button class="btn y" style="font-size:20px" onclick="go('about')">Alamin ang Digi-Dictation ▶</button> <button class="btn o" style="color:#FFF5E1" onclick="logout()">Mag-logout</button>`
:`<div style="max-width:340px;margin:10px auto;text-align:left"><b>👤 Account ng Mag-aaral</b><input id="an" placeholder="Buong pangalan" style="margin:8px 0"><input id="as" placeholder="Seksyon (hal. Grade 9 - A)" style="margin-bottom:8px"><input id="ap" type="password" placeholder="PIN (min. 4 na karakter)" style="margin-bottom:8px" onkeydown="if(event.key==='Enter')signup()"><button class="btn y" style="width:100%;font-size:18px" onclick="signup()">Mag-login / Gumawa ng Account ▶</button><p class="note" style="color:#DAC8A3">Bago? Ilagay ang pangalan at gumawa ng PIN. Nakapag-account na? Ilagay ang parehong pangalan at PIN, kahit sa ibang device.</p></div>`}
</section><p style="text-align:center"><button class="btn o" onclick="go(S.admin?'admin':'adminlogin')">${S.admin?"🛠 Admin":"🔐 Admin Login"}</button></p>`}
function signup(){run((async()=>{const name=$("#an").value.trim();if(!name)return toast("Ilagay ang pangalan");
 await api("login","POST",{name,section:$("#as").value.trim(),pin:$("#ap").value});await boot();go("about")})())}
function logout(){run((async()=>{await api("logout","POST");await boot();go("home")})())}

/* ---------- Alamin ---------- */
function about(){const A0=ABT[ab];if(S.user&&!S.seen.includes(ab)){S.seen.push(ab);api("seen","POST",{idx:ab}).catch(()=>{})}
 return `<h2>📚 Alamin ang Digi-Dictation</h2><div class="bar"><div style="width:${S.seen.length/ABT.length*100}%"></div></div><p class="note">Progreso: ${S.seen.length}/${ABT.length} bahagi</p>
<div class="tabs">${ABT.map((a,i)=>`<button class="${i===ab?"on":""}" onclick="ab=${i};render()">${S.seen.includes(i)?"✅":a.ic} ${a.t}</button>`).join("")}</div>
<div class="card"><h3>${A0.ic} ${A0.t}</h3>${A0.h()}</div>
<p>${ab>0?`<button class="btn o" onclick="ab--;render()">◀ Nakaraan</button> `:""}${ab<ABT.length-1?`<button class="btn" onclick="ab++;render()">Susunod ▶</button>`:`<button class="btn y" ${seenAll()||S.admin?"":"disabled"} onclick="go('hub')">Handa ka na ba? Isip ay ihanda, tenga ay buksan, at tamang baybay ay patunayan! Tara, simulan na!</button>`}</p>`}

/* ---------- Hub ---------- */
const gDone=n=>S.prog[n]&&S.prog[n].done;
function hub(){return `<h2>🎮 Mga Gawain</h2><details class="card"><summary>📜 Mga Tuntunin</summary><ol>${RULES.map(r=>`<li>${r}</li>`).join("")}</ol></details>
${S.acts.map(g=>{const n=+g.id,ok=n===1||gDone(n-1)||S.admin,p=S.prog[n];return `<div class="card ${ok?"":"lock"}"><h3>${ok?IC[n-1]:"🔒"} Gawain ${n}: ${esc(g.title)}</h3><p>${esc(g.description)}</p><p class="note"><b>Panuto:</b> ${esc(g.instructions)}</p><button class="btn y" ${ok?"":"disabled"} onclick="start(${n})">${gDone(n)?"Ulitin":"Simulan"}</button> ${p&&p.done?`<span>✅ Pinakamataas: ${p.best}/${p.total}</span>`:""}</div>`}).join("")}`}

/* ---------- Laro ---------- */
function start(n,pv){run((async()=>{const j=await api(`activities/${n}/start`,"POST",{preview:!!pv});
 G={n,preview:j.preview,i:0,s:0,ans:[],fb:null,letters:true,res:null,qs:j.words.map(x=>{const q={id:x.id,w:x.word,h:x.hint,e:x.emoji,a:x.audio,img:x.image};
  if(n===2)q.o=shuf([{v:x.word,ok:1},...x.wrong.map(v=>({v}))]);
  if(n===3)q.m=[...Array(x.word.length).keys()];
  if(n===4){q.m=[...Array(x.word.length).keys()].filter(i=>i%2===1);if(!q.m.length)q.m=[0]}
  if(n===5)q.s=x.sentence;return q})};
 if(!G.qs.length){G=null;return toast("Wala pang sapat na salita sa gawaing ito")}
 if(!j.preview)await loadProg();go("g"+n)})())}
function head(){const q=G.qs.length;return `<div class="bar"><div style="width:${G.i/q*100}%"></div></div><div class="gh"><span>Tanong ${Math.min(G.i+1,q)}/${q}</span><span class="sc">⭐ ${G.s}</span></div>`}
const snd=()=>`<div style="display:flex;gap:10px;justify-content:center;align-items:center;margin:12px 0"><button class="play" aria-label="I-play ang audio" onclick="playA()">▶</button><button class="play s" aria-label="Mabagal" onclick="playA(1)">🐢</button></div>`;
function tts(q,slow){if(S.cfg.tts&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(q.w);u.lang="fil-PH";u.rate=slow?.5:.85;speechSynthesis.speak(u)}else toast("Wala pang audio ang salitang ito")}
function playA(slow){const q=G.qs[G.i];if(aud)aud.pause();if(window.speechSynthesis)speechSynthesis.cancel();
 if(q.a){aud=new Audio(q.a);aud.playbackRate=slow?.7:1;aud.play().catch(e=>{if(e&&e.name==="NotAllowedError")toast("I-tap muli ang play");else tts(q,slow)})}else tts(q,slow)}
function game(n){if(!G||G.n!==n)return hub();const q=G.qs[G.i],a=A(n);let b="";
 const t=`<h2>${IC[n-1]} Gawain ${n}: ${esc(a.title)}</h2>${head()}<div class="pn"><b>Panuto:</b> ${esc(a.instructions)}</div>`;
 if(n===1)b=`${snd()}<input id="ans" class="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="I-type ang salita" ${G.fb?"disabled":""} onkeydown="if(event.key==='Enter')sub1()">
<label class="sw"><input type="checkbox" style="width:auto" ${G.letters?"checked":""} onchange="G.letters=this.checked;render()"> Ipakita ang mga letra</label>${G.letters?`<div class="tiles">${shuf(q.w.toUpperCase().split("")).map(l=>`<button class="tile" ${G.fb?"disabled":""} onclick="$('#ans').value+=this.textContent.toLowerCase();this.disabled=true">${esc(l)}</button>`).join("")}</div>`:""}${G.fb?"":`<button class="btn y" onclick="sub1()">I-submit</button>`}`;
 if(n===2)b=`${n===2?`<div class="pic">${q.img?`<img src="${esc(q.img)}" alt="">`:esc(q.e||"🖼️")}</div>`:""}${snd()}<div class="q">Alin ang tamang baybay?</div><div class="choices">${q.o.map((o,i)=>{const sel=G.fb&&G.fb.sel===i,c=G.fb?(o.ok?"good":sel?"bad":""):"";return `<button class="ch ${c}" ${G.fb?"disabled":""} onclick="pick(${i})"><small>${"ABCD"[i]}</small>${esc(o.v)}${c==="good"?'<span class="mark">✔</span>':c==="bad"?'<span class="mark">✖</span>':""}</button>`}).join("")}</div>`;
 if(n===3||n===4){let k=0;b=`${snd()}<div class="blanks">${q.w.split("").map((c,i)=>q.m.includes(i)?`<input class="bl" maxlength="1" placeholder="_" data-k="${k++}" autocomplete="off" autocapitalize="off" ${G.fb?"disabled":""} oninput="blIn(this)" onkeydown="blKey(event,this)">`:`<span class="lt">${esc(c)}</span>`).join("")}</div>${G.fb?"":`<button class="btn y" onclick="sub4()">I-submit</button>`}`}
 if(n===5)b=`<div class="clue"><span style="font-size:20px"><b>${G.i+1}.</b> ${esc(q.s)}</span></div><div style="text-align:center"><button class="btn ${G.listening?"y":""}" onclick="listen()">${G.listening?"⏹ Itigil":"🎤 Basahin nang malakas"}</button></div>${SR?"":`<p class="note" style="color:#DAC8A3">Hindi suportado ng browser na ito ang Voice-to-Text (gumamit ng Chrome o Edge). Maaari pa ring sagutin ang tanong.</p>`}<p class="note" style="color:#DAC8A3">Lumabas sa teksto (Voice-to-Text):</p><div class="pn" id="heard" style="min-height:48px">${esc(G.heard||"—")}</div><p>Aling salitang hiram ang mali ang baybay? Isulat ang wastong baybay:</p><input id="ans" class="ans" value="${esc(G.typed||"")}" oninput="G.typed=this.value" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Wastong baybay" ${G.fb?"disabled":""} onkeydown="if(event.key==='Enter')sub1()">${G.fb?"":`<button class="btn y" style="margin-top:10px" onclick="sub1()">I-submit</button>`}`;
 if(G.fb)b+=`<div class="fb ${G.fb.ok?"good":"bad"}">${G.fb.sel<0?"⏰ Naubos ang oras. ":""}${G.fb.ok?`✅ Tama! +${S.cfg.pts} puntos 🎉`:`❌ Mali. Tamang baybay: <u>${esc(q.w)}</u>`}<br><small>${esc(q.h||"")}</small></div><button class="btn y" onclick="nextQ()">${G.i+1>=G.qs.length?"Tingnan ang Resulta":"Susunod ▶"}</button>`;
 return `<div class="game">${t}${b}</div>`}
function blKey(ev,e){if(ev.key==='Enter')return sub4();if(ev.key==='Backspace'&&!e.value){const a=[...document.querySelectorAll('.bl')],i=a.indexOf(e);if(a[i-1])a[i-1].focus()}}
function blIn(e){if(e.value){const a=[...document.querySelectorAll(".bl")],i=a.indexOf(e);if(a[i+1])a[i+1].focus()}}
function fin(ok,a,sel){const q=G.qs[G.i];if(ok)G.s+=S.cfg.pts;G.fb={ok,sel};G.ans.push({id:q.id,a});render()}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(){if(!SR)return toast("Hindi suportado ng browser ang Voice-to-Text. Gumamit ng Chrome o Edge.");
 if(G.rec){try{G.rec.stop()}catch(e){}return}
 const rc=new SR();rc.lang="fil-PH";rc.interimResults=true;rc.continuous=false;G.rec=rc;G.listening=true;
 rc.onresult=e=>{G.heard=[...e.results].map(x=>x[0].transcript).join(" ");const h=$("#heard");if(h)h.textContent=G.heard};
 rc.onerror=e=>{toast(e.error==="not-allowed"?"Payagan ang mikropono sa browser (kailangan ng HTTPS o localhost).":"Walang narinig. Subukan muli.")};
 rc.onend=()=>{if(G&&G.rec===rc){G.rec=null;G.listening=false;render()}};
 rc.start();render()}
function sub1(){if(G.fb)return;const v=(($("#ans")||{}).value||"").trim().toLowerCase();fin(v===G.qs[G.i].w.toLowerCase(),v)}
function sub4(){if(G.fb)return;const q=G.qs[G.i],v=[...document.querySelectorAll(".bl")].map(e=>e.value.trim().toLowerCase());let k=0;const w=q.w.split("").map((c,i)=>q.m.includes(i)?(v[k++]||"_"):c).join("");fin(w===q.w.toLowerCase(),w)}
function pick(i){if(G.fb)return;const q=G.qs[G.i],ok=i>=0&&!!q.o[i].ok;fin(ok,i>=0?q.o[i].v:"",i)}
function nextQ(){if(G.rec){try{G.rec.stop()}catch(e){}G.rec=null}G.listening=false;G.heard="";G.typed="";G.fb=null;G.i++;if(G.i>=G.qs.length)return finishGame();render()}
function finishGame(){run((async()=>{
 try{G.res=await api(`activities/${G.n}/finish`,"POST",{answers:G.ans.map(x=>({id:x.id,answer:x.a}))});if(!G.preview)await loadProg()}
 catch(e){toast(e.message);G.res={score:G.s,total:G.qs.length*S.cfg.pts,correct:G.ans.length,count:G.qs.length,review:[],preview:G.preview}}
 go("result")})())}
function result(){if(!G||!G.res)return hub();const r=G.res;
 return `<div class="game" style="text-align:center"><h2>🏆 Resulta: Gawain ${G.n}</h2><div style="font-size:56px;font-weight:900;color:var(--y)">${r.score}/${r.total}</div><p>${r.correct} sa ${r.count} ang tama ${r.preview?"(Preview—hindi sine-save)":""}</p>
${r.review.length?`<div style="text-align:left"><b>Rebyu ng mga maling sagot:</b>${r.review.map(a=>`<div class="fb bad">Tamang baybay: <u>${esc(a.word)}</u> · Sagot mo: ${esc(a.answer||"—")}<br><small>${esc(a.hint||"")}</small></div>`).join("")}</div>`:"<p>Perpekto! 🎉</p>"}
${G.n<5?`<button class="btn y" onclick="start(${G.n+1},${!!r.preview})">Susunod na Gawain ▶</button> `:""}<button class="btn o" style="color:#FFF5E1" onclick="go('hub')">Bumalik sa mga Gawain</button></div>`}

/* ---------- Progreso / Leaderboard ---------- */
function progPage(){const rows=S.acts.map(g=>{const p=S.prog[g.id];return `<tr><td>${IC[g.id-1]} ${g.id}. ${esc(g.title)}</td><td>${p?p.done?"✅ Tapos":"Sinimulan":"—"}</td><td>${p&&p.done?p.best+"/"+p.total:"—"}</td><td>${p?p.attempts:"—"}</td><td>${p&&p.time?p.time+"s":"—"}</td><td>${p&&p.finished?new Date(p.finished).toLocaleString("fil-PH"):"—"}</td></tr>`}).join("");
 return `<h2>📈 Progreso ni ${esc(S.user?S.user.name:"Mag-aaral")}</h2><div class="card"><b>Pag-aaral:</b> ${S.seen.length}/${ABT.length}<div class="bar"><div style="width:${S.seen.length/ABT.length*100}%"></div></div></div><div class="card" style="overflow-x:auto"><table><tr><th>Gawain</th><th>Status</th><th>Score</th><th>Tangka</th><th>Oras</th><th>Natapos</th></tr>${rows}</table></div>`}
async function loadLB(){try{LB=(await api("leaderboard?tab="+lbTab)).rows;if(page==="board"&&!document.activeElement.matches("input"))render()}catch(e){}}
function board(){return `<h2>🏆 Leaderboard</h2><p class="note">Lahat ng estudyante. Ranggo: pinakamataas na score → kung tabla, pinakamaikling oras → kung tabla pa rin, unang natapos.</p>
<div class="tabs">${["Kabuuan",...S.acts.map(g=>"Gawain "+g.id+" "+IC[g.id-1])].map((t,i)=>`<button class="${i===lbTab?"on":""}" onclick="lbTab=${i};loadLB()">${t}</button>`).join("")}</div>
<div class="card" style="overflow-x:auto"><table><tr><th>#</th><th>Pangalan</th><th>Seksyon</th><th>Score</th><th>Oras</th><th>Natapos</th></tr>${LB.map((r,i)=>`<tr style="${r.me?"background:#D9B45B55;font-weight:800":""}"><td>${["🥇","🥈","🥉"][i]||i+1}</td><td>${esc(r.name)}</td><td>${esc(r.section)}</td><td>${r.score}</td><td>${fmtT(r.time)}</td><td>${r.at?new Date(r.at).toLocaleString("fil-PH"):"—"}</td></tr>`).join("")||`<tr><td colspan=6>Wala pang nakatapos ng gawain.</td></tr>`}</table></div>`}

/* ---------- Admin ---------- */
/* ---------- Mga Mananaliksik ---------- */
const CREDIT_DEV="Claude (AI model ng Anthropic)";
function credits(){return `<h2>👥 Mga Mananaliksik</h2><div class="card"><p style="font-size:19px;line-height:1.9"><b>Blessed Novy E. Dauan</b><br><b>Angel G. Cabagte</b><br><b>Rhea Matugas</b><br><b>Evony V. Pega</b></p>
<p>College of Teacher Education<br>Bachelor of Secondary Education Major in Filipino</p><hr style="border:0;border-top:1px solid var(--bd)">
<p><b>Bumuo at Nagdisenyo ng Website:</b> ${esc(CREDIT_DEV)}</p><p><b>Taon ng Pagbuo:</b> 2026</p>
<p><b>Sanggunian:</b></p><ul><li>Komisyon sa Wikang Filipino. (2015). <i>Ortograpiyang Pambansa</i>.</li><li>The PHP Group. <i>PHP Manual</i>. https://www.php.net/manual</li><li>Oracle Corporation. <i>MySQL Reference Manual</i>. https://dev.mysql.com/doc</li><li>MDN Web Docs. <i>Web Speech API</i> (SpeechRecognition at SpeechSynthesis). https://developer.mozilla.org</li><li>Google Fonts. <i>Nunito</i>. https://fonts.google.com</li></ul></div>`}
function adminlogin(){return `<div class="card" style="max-width:420px;margin:30px auto"><h2>🔐 Admin Login</h2><input id="au" placeholder="Username" style="margin-bottom:8px"><input id="apw" type="password" placeholder="Password" onkeydown="if(event.key==='Enter')adminLogin()"><p><button class="btn" onclick="adminLogin()">Mag-login</button></p><p class="note">Wala pang admin? Buksan ang <b>setup.php</b> sa site mo (isang beses lang).</p></div>`}
function adminLogin(){run((async()=>{await api("admin/login","POST",{username:$("#au").value.trim(),password:$("#apw").value});await boot();adm.data=null;go("admin")})())}
function adminLogout(){run((async()=>{await api("admin/logout","POST");await boot();go("home")})())}
function admLoad(n){adm.n=n;adm.data=null;adm.busy=true;render();api("admin/activities/"+n).then(d=>{adm.data=d}).catch(e=>toast(e.message)).finally(()=>{adm.busy=false;render()})}
function saveSettings(){run((async()=>{await api("admin/settings","PUT",S.cfg);toast("Na-save ang mga setting ✔")})())}
function saveAct(){run((async()=>{const d=adm.data;adm.data=await api("admin/activities/"+adm.n,"PUT",{title:d.activity.title,instructions:d.activity.instructions,words:d.words});
 const a=S.acts.find(x=>+x.id===adm.n);if(a){a.title=adm.data.activity.title;a.instructions=adm.data.activity.instructions}toast("Na-save ang gawain ✔");render()})())}
function upMedia(i,kind,f){if(!f)return;run((async()=>{const w=adm.data.words[i],fd=new FormData();fd.append("kind",kind);fd.append("file",f);toast("Nag-a-upload…");
 const r=await api(`admin/words/${w.id}/media`,"POST",fd);w[kind==="audio"?"audio":"image"]=r.url;toast("Na-upload ✔");render()})())}
function delMedia(i,kind){run((async()=>{const w=adm.data.words[i];await api(`admin/words/${w.id}/media/${kind}`,"DELETE");w[kind==="audio"?"audio":"image"]=null;render()})())}
function resetLB(){if(!confirm("Buburahin ang lahat ng score at pagtatangka ng lahat ng estudyante?"))return;run((async()=>{await api("admin/scores","DELETE");toast("Na-reset ang leaderboard")})())}
function changePw(){run((async()=>{await api("admin/password","POST",{old:$("#opw").value,new:$("#npw").value});$("#opw").value=$("#npw").value="";toast("Napalitan ang password ✔")})())}
function adminPage(){if(!S.admin)return adminlogin();if(!adm.data){if(!adm.busy)admLoad(adm.n);return "<p>Sandali…</p>"}
 const d=adm.data,n=adm.n,opt=n===2,pic=n===2,sen=n===5,num=(k,l)=>`<label>${l}<input type="number" min="0" value="${S.cfg[k]}" onchange="S.cfg.${k}=+this.value"></label>`;
 return `<h2>🛠 Admin</h2><button class="btn o" onclick="adminLogout()">Logout</button>
<div class="card"><h3>Mga Setting</h3><div class="row">${num("pts","Puntos bawat tanong")}${num("n","Bilang ng tanong")}</div><label><input type="checkbox" style="width:auto" ${S.cfg.tts?"checked":""} onchange="S.cfg.tts=this.checked"> Gamitin ang text-to-speech kung walang audio</label><p><button class="btn" onclick="saveSettings()">💾 I-save ang mga Setting</button></p></div>
<div class="card"><h3>Mga Gawain at Bangko ng Salita</h3><div class="tabs">${S.acts.map(g=>`<button class="${+g.id===n?"on":""}" onclick="admLoad(${g.id})">${IC[g.id-1]} Gawain ${g.id}</button>`).join("")}</div>
<label><b>Pamagat</b><input value="${esc(d.activity.title)}" onchange="adm.data.activity.title=this.value"></label>
<label><b>Panuto</b><textarea rows="3" onchange="adm.data.activity.instructions=this.value">${esc(d.activity.instructions)}</textarea></label>
${d.words.map((w,i)=>`<div class="card" style="margin:8px 0">${sen?`<textarea rows="2" placeholder="Pangungusap (kasama ang maling baybay)" onchange="adm.data.words[${i}].sentence=this.value">${esc(w.sentence)}</textarea><div class="row"><input value="${esc(w.wrong1)}" placeholder="Maling baybay sa pangungusap" onchange="adm.data.words[${i}].wrong1=this.value"><input value="${esc(w.word)}" placeholder="Tamang baybay" onchange="adm.data.words[${i}].word=this.value"></div>`:`<div class="row"><input value="${esc(w.word)}" placeholder="Tamang salita" onchange="adm.data.words[${i}].word=this.value">${opt?`<input value="${esc(w.wrong1)}" placeholder="Maling baybay 1" onchange="adm.data.words[${i}].wrong1=this.value"><input value="${esc(w.wrong2)}" placeholder="Maling baybay 2" onchange="adm.data.words[${i}].wrong2=this.value"><input value="${esc(w.wrong3)}" placeholder="Maling baybay 3 (opsyonal)" onchange="adm.data.words[${i}].wrong3=this.value">`:""}${pic?`<input value="${esc(w.emoji)}" placeholder="Emoji" onchange="adm.data.words[${i}].emoji=this.value">`:""}</div>`}<input value="${esc(w.hint)}" placeholder="Paliwanag / tip" onchange="adm.data.words[${i}].hint=this.value">
${w.id&&!sen?`<div class="row">${pic?`<div>${w.image?`<img src="${esc(w.image)}" alt="" style="max-height:70px;border-radius:8px"> <button class="btn o" onclick="delMedia(${i},'image')">✕</button><br>`:""}<label class="note">🖼 Larawan <input type="file" accept="image/*" onchange="upMedia(${i},'image',this.files[0])"></label></div>`:""}<div>${w.audio?`<audio controls src="${esc(w.audio)}" style="width:100%"></audio> <button class="btn o" onclick="delMedia(${i},'audio')">✕</button><br>`:`<span class="note">Wala pang audio</span><br>`}<label class="note">🎙 Audio <input type="file" accept="audio/*" onchange="upMedia(${i},'audio',this.files[0])"></label></div></div>`:(sen?"":`<p class="note">I-save muna ang gawain bago mag-upload ng audio/larawan.</p>`)}
<button class="btn o" onclick="adm.data.words.splice(${i},1);render()">🗑 Alisin</button></div>`).join("")}
<button class="btn o" onclick="adm.data.words.push({id:null,word:'',wrong1:'',wrong2:'',wrong3:'',emoji:'',hint:'',audio:null,image:null});render()">+ Dagdag na salita</button>
<p><button class="btn" onclick="saveAct()">💾 I-save ang Gawain ${n}</button> <button class="btn y" onclick="start(${n},true)">👁 Preview</button></p></div>
<div class="card"><h3>Password ng Admin</h3><div class="row"><input id="opw" type="password" placeholder="Kasalukuyang password"><input id="npw" type="password" placeholder="Bagong password (min. 8)"></div><p><button class="btn o" onclick="changePw()">Palitan</button></p></div>
<button class="btn o" onclick="resetLB()">♻️ I-reset ang Leaderboard</button><p class="note">Ang Preview ay hindi nagse-save ng score.</p>`}

(async()=>{try{await boot()}catch(e){$("#app").innerHTML='<p style="text-align:center;margin-top:40px">Hindi makakonekta sa server. '+esc(e.message)+'</p>';return}render()})();
