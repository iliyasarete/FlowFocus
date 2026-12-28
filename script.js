const $=s=>document.querySelector(s);
const dayKey=d=>d.toISOString().slice(0,10);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem("ff_"+k))??d}catch{return d}};
const save=(k,v)=>localStorage.setItem("ff_"+k,JSON.stringify(v));
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}

/* Greeting + quote */
const now=new Date(),h=now.getHours();
$("#greet").textContent=(h<5?"Burning the midnight oil 🌙":h<12?"Good morning ☀️":h<17?"Good afternoon 👋":"Good evening 🌆")+" — let's flow.";
$("#dateLine").textContent=now.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
const QUOTES=["“The secret of getting ahead is getting started.” — Mark Twain","“Focus is a master key.” — Jordan Belfort","“Small deeds done are better than great deeds planned.” — Peter Marshall","“Discipline is choosing what you want most over what you want now.” — Abraham Lincoln","“It always seems impossible until it's done.” — Nelson Mandela","“Your future is created by what you do today, not tomorrow.” — Robert Kiyosaki"];
$("#quote").textContent=QUOTES[now.getDate()%QUOTES.length];

/* State */
let pomSessions=load("sessions",{}), tasks=load("tasks",[{id:1,text:"Welcome to FlowFocus 🌊 — drag me to Doing!",pri:"med",col:"todo"},{id:2,text:"Start a 25-min focus session above 🎯",pri:"high",col:"todo"}]), habits=load("habits",[{name:"💧 Drink 8 glasses of water",days:{}}]), notes=load("notes",[]), top3=load("top3",[]);
function persist(){save("sessions",pomSessions);save("tasks",tasks);save("habits",habits);save("notes",notes);save("top3",top3)}
function focusMins(dateKeyStr){return pomSessions[dateKeyStr]?.mins||0}
function refreshHeader(){
 const t=dayKey(new Date());$("#focusToday").textContent=`🎯 ${focusMins(t)} min focused today`;$("#sessToday").textContent=pomSessions[t]?.count||0;
 let total=0;Object.values(pomSessions).forEach(s=>total+=s.mins||0);$("#focusTotal").textContent=total+" min";
 // longest current streak across habits (for header, show max)
 let best=0;habits.forEach(hb=>{let s=0,d=new Date();if(!hb.days[dayKey(d)])d.setDate(d.getDate()-1);while(hb.days[dayKey(d)]){s++;d.setDate(d.getDate()-1)}best=Math.max(best,s)});
 $("#streakHdr").textContent=`🔥 ${best}-day streak`;
 renderWeek();
}

/* POMODORO */
const MODES={focus:25*60,short:5*60,long:15*60};let pom={mode:"focus",left:25*60,total:25*60,on:false,timer:null};
function pomShow(){
 const m=Math.floor(pom.left/60),s=pom.left%60;$("#pomTime").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
 const C=553;$("#ring").style.strokeDashoffset=C*(1-pom.left/pom.total);
 $("#ring").style.stroke=pom.mode==="focus"?"#818cf8":pom.mode==="short"?"#4ade80":"#22d3ee";
 document.title=`${$("#pomTime").textContent} · FlowFocus`;
}
function beep(){try{const ctx=new AudioContext();[0,.3,.6].forEach(t=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;o.connect(g);g.connect(ctx.destination);o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+.25)})}catch{}}
function pomFinish(skipped){
 clearInterval(pom.timer);pom.on=false;$("#pomStart").textContent="▶ Start";beep();
 if(pom.mode==="focus"&&!skipped){
   const k=dayKey(new Date());pomSessions[k]=pomSessions[k]||{count:0,mins:0};pomSessions[k].count++;pomSessions[k].mins+=25;persist();refreshHeader();
   toast("🎉 Session complete! +25 min focus");$("#pomLabel").textContent="Great work! Take a break ☕";
 }else if(!skipped){toast(pom.mode==="short"?"☕ Break over — ready?":"🌿 Long break done — back to it!");$("#pomLabel").textContent="Break over!"}
 else $("#pomLabel").textContent="Skipped ⏭";
}
$("#pomStart").onclick=function(){
 if(pom.on){clearInterval(pom.timer);pom.on=false;this.textContent="▶ Resume";$("#pomLabel").textContent="Paused ⏸";return}
 pom.on=true;this.textContent="⏸ Pause";$("#pomLabel").textContent=pom.mode==="focus"?("Focusing"+($("#pomTask").value?": "+$("#pomTask").value:" 🎯")):"Relaxing 😌";
 pom.timer=setInterval(()=>{pom.left--;pomShow();if(pom.left<=0){pom.left=0;pomShow();pomFinish(false)}},1000);
};
$("#pomReset").onclick=()=>{clearInterval(pom.timer);pom.on=false;pom.left=pom.total;$("#pomStart").textContent="▶ Start";$("#pomLabel").textContent="Reset ↺";pomShow()};
$("#pomSkip").onclick=()=>{pomFinish(true);pom.left=pom.total;pomShow()};
document.querySelectorAll("[data-pom]").forEach(b=>b.onclick=()=>{
 document.querySelectorAll("[data-pom]").forEach(x=>x.classList.toggle("active",x===b));
 pom.mode=b.dataset.pom;pom.total=MODES[pom.mode];pom.left=pom.total;clearInterval(pom.timer);pom.on=false;$("#pomStart").textContent="▶ Start";$("#pomLabel").textContent=pom.mode==="focus"?"Ready to focus?":pom.mode==="short"?"Time to recharge ☕":"Long recharge 🌿";pomShow();
});
pomShow();

/* TOP 3 */
function renderTop3(){
 const el=$("#top3");el.innerHTML=top3.length?"":'<p class="muted">No goals yet — add your top 3 for today 🎯</p>';
 top3.forEach((g,i)=>{
  const d=document.createElement("div");d.className="item"+(g.done?" done":"");
  d.innerHTML=`<button class="iconbtn" title="Done">${g.done?"✅":"⬜"}</button><span class="grow"></span><button class="iconbtn" title="Delete">✕</button>`;
  d.querySelector(".grow").textContent=g.text;
  d.children[0].onclick=()=>{g.done=!g.done;persist();renderTop3()};
  d.children[2].onclick=()=>{top3.splice(i,1);persist();renderTop3()};
  el.append(d);
 });
}
$("#top3Form").onsubmit=e=>{e.preventDefault();const v=$("#top3Input").value.trim();if(!v)return;if(top3.length>=5)return toast("Top 3 is meant to stay small 😄 (5 max)");top3.unshift({text:v,done:false});$("#top3Input").value="";persist();renderTop3()};
renderTop3();

/* HABITS */
function habitStreak(hb){let s=0,d=new Date();if(!hb.days[dayKey(d)])d.setDate(d.getDate()-1);while(hb.days[dayKey(d)]){s++;d.setDate(d.getDate()-1)}return s}
function renderHabits(){
 const el=$("#habits");el.innerHTML=habits.length?"":'<p class="muted">No habits yet — add your first above 🌱</p>';
 const labels=["M","T","W","T","F","S","S"];
 habits.forEach((hb,i)=>{
  const d=document.createElement("div");d.className="habit";
  const today=dayKey(new Date());const on=!!hb.days[today];
  let dots="";for(let k=6;k>=0;k--){const dt=new Date();dt.setDate(dt.getDate()-k);const key=dayKey(dt);const isToday=k===0;dots+=`<span class="dot ${hb.days[key]?"on":""} ${isToday?"today":""}">${labels[(dt.getDay()+6)%7]}</span>`}
  d.innerHTML=`<span class="name"></span><span class="week-dots">${dots}</span><span class="streak">🔥 ${habitStreak(hb)}d</span><button class="iconbtn" title="Mark today">${on?"✅":"⬜"}</button><button class="iconbtn" title="Delete">✕</button>`;
  d.querySelector(".name").textContent=hb.name;
  const btns=d.querySelectorAll(".iconbtn");
  btns[0].onclick=()=>{if(hb.days[today])delete hb.days[today];else{hb.days[today]=true;toast("🔥 Streak day locked in!")}persist();renderHabits();refreshHeader()};
  btns[1].onclick=()=>{habits.splice(i,1);persist();renderHabits();refreshHeader()};
  el.append(d);
 });
}
$("#habitForm").onsubmit=e=>{e.preventDefault();const v=$("#habitInput").value.trim();if(!v)return;habits.unshift({name:v,days:{}});$("#habitInput").value="";persist();renderHabits();toast("🌱 Habit added — tick it today!")};
renderHabits();

/* KANBAN */
function renderBoard(){
 ["todo","doing","done"].forEach(col=>{
  const lane=$("#lane-"+col);lane.innerHTML="";const list=tasks.filter(t=>t.col===col);
  $("#c-"+col).textContent=list.length?`(${list.length})`:"";
  list.forEach(t=>{
   const d=document.createElement("div");d.className="task";d.draggable=true;d.dataset.id=t.id;
   d.innerHTML=`<span></span><span class="pri ${t.pri}">${t.pri==="high"?"HIGH":t.pri==="med"?"MED":"LOW"}</span><div class="rowb"><button class="iconbtn" title="Complete">✓</button><button class="iconbtn" title="Delete">✕</button></div>`;
   d.querySelector("span").textContent=t.text;
   const [doneBtn,delBtn]=d.querySelectorAll(".iconbtn");
   doneBtn.onclick=()=>{t.col=t.col==="done"?"todo":"done";persist();renderBoard();if(t.col==="done")toast("✅ Task done!")};
   delBtn.onclick=()=>{tasks=tasks.filter(x=>x.id!==t.id);persist();renderBoard()};
   d.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",t.id));
   lane.append(d);
  });
 });
 $("#boardStats").textContent=`${tasks.filter(t=>t.col==="done").length}/${tasks.length} done`;
}
document.querySelectorAll(".lane").forEach(lane=>{
 lane.addEventListener("dragover",e=>{e.preventDefault();lane.classList.add("drag-over")});
 lane.addEventListener("dragleave",()=>lane.classList.remove("drag-over"));
 lane.addEventListener("drop",e=>{e.preventDefault();lane.classList.remove("drag-over");const id=+e.dataTransfer.getData("text/plain");const t=tasks.find(x=>x.id===id);if(t){t.col=lane.id.replace("lane-","");persist();renderBoard()}});
});
$("#taskForm").onsubmit=e=>{e.preventDefault();const v=$("#taskInput").value.trim();if(!v)return;tasks.unshift({id:Date.now(),text:v,pri:$("#taskPri").value,col:"todo"});$("#taskInput").value="";persist();renderBoard()};
renderBoard();

/* NOTES */
function renderNotes(){
 const el=$("#notes");el.innerHTML=notes.length?"":'<p class="muted">No notes pinned yet 📝</p>';
 notes.forEach((n,i)=>{
  const d=document.createElement("div");d.className="note";d.textContent=n.text;
  const s=document.createElement("small");s.textContent=n.date+" ";const x=document.createElement("button");x.className="iconbtn";x.textContent="✕";x.onclick=()=>{notes.splice(i,1);persist();renderNotes()};
  s.append(x);d.append(s);el.append(d);
 });
}
$("#noteAdd").onclick=()=>{const v=$("#noteText").value.trim();if(!v)return;notes.unshift({text:v,date:new Date().toLocaleString()});$("#noteText").value="";persist();renderNotes();toast("📌 Note pinned")};
renderNotes();

/* WEEK */
function renderWeek(){
 const el=$("#week");if(!el)return;el.innerHTML="";
 const names=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];const todayIdx=new Date().getDay();
 for(let k=6;k>=0;k--){const d=new Date();d.setDate(d.getDate()-k);const key=dayKey(d);const mins=focusMins(key);
  const row=document.createElement("div");row.className="wday"+(k===0?" today":"");
  row.innerHTML=`<span>${k===0?"Today · ":names[d.getDay()]+" "}${d.getDate()}/${d.getMonth()+1}</span><b>${mins?mins+" min 🎯":"—"}</b>`;el.append(row)}
 // chart
 const cv=$("#weekChart"),ctx=cv.getContext("2d");ctx.clearRect(0,0,440,150);
 const vals=[];for(let k=6;k>=0;k--){const d=new Date();d.setDate(d.getDate()-k);vals.push(focusMins(dayKey(d)))}
 const max=Math.max(...vals,25);
 vals.forEach((v,i)=>{const bw=44,x=18+i*60,h=(v/max)*105;const g=ctx.createLinearGradient(0,150-h,0,150);g.addColorStop(0,"#22d3ee");g.addColorStop(1,"#6366f1");ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,140-h,bw,h,7);ctx.fill();ctx.fillStyle="#cbd5e1";ctx.font="700 12px sans-serif";ctx.textAlign="center";ctx.fillText(v? v:"0",x+bw/2,132-h);ctx.fillStyle="#94a3c7";ctx.fillText(["Su","Mo","Tu","We","Th","Fr","Sa"][(new Date().getDay()-6+i+7)%7],x+bw/2,148)});
}
refreshHeader();persist();
