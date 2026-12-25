"use strict";
const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.min(b,Math.max(a,v));
const state = { roll:2.4, pitch:0, calRoll:0, calPitch:0, sensor:false, held:false, target:0, wasHit:false };
let log = [];
try { log = JSON.parse(localStorage.getItem("levelcraft-log")||"[]"); } catch(e){ log=[]; }

// conversions (unit-tested values: 4.76deg=1:12 ramp, 26.565deg=6/12 roof)
const slopePct = deg => Math.tan(deg*Math.PI/180)*100;
const mmPerM = deg => Math.tan(deg*Math.PI/180)*1000;
const pitch12 = deg => Math.tan(deg*Math.PI/180)*12;

function fmt(v,d=1){ return (Math.abs(v)<0.05?0:v).toFixed(d); }

function render(){
  const roll = state.roll - state.calRoll;
  const pitch = state.pitch - state.calPitch;
  const tol = parseFloat($("tolSelect").value);
  const diff = roll - state.target;
  const hit = Math.abs(diff) <= tol;
  // bubble: moves toward the high side, saturates near +-12deg
  const vialW = $("vial").clientWidth || 320;
  const maxShift = Math.max(40, vialW/2 - 70);
  const shift = clamp(Math.tan(clamp(roll,-14,14)*Math.PI/180)/Math.tan(12*Math.PI/180),-1,1)*maxShift;
  $("bubble").style.transform = `translateX(${shift.toFixed(1)}px)`;
  $("vial").setAttribute("aria-valuenow", fmt(roll));
  $("rollVal").textContent = fmt(roll);
  $("pitchVal").textContent = fmt(pitch);
  $("slopeVal").textContent = fmt(Math.abs(slopePct(roll)));
  $("mmVal").textContent = `${Math.round(Math.abs(mmPerM(roll)))} mm / metre`;
  $("pitch12Val").textContent = fmt(Math.abs(pitch12(roll)));
  const s = Math.abs(slopePct(roll));
  $("ratioVal").textContent = s < 0.05 ? "1 : ∞ (flat)" : `1 : ${fmt(100/s, s>20?1:0)}`;
  $("rollDir").textContent = Math.abs(roll) <= tol && state.target===0 ? "bilkul level ✓"
    : roll > 0 ? "right side ooncha →" : "← left side ooncha";
  const v = $("verdict");
  if (hit){ v.textContent = state.target===0 ? "✓ LEVEL HAI — bubble centre mein" : `✓ TARGET ${fmt(state.target)}° MIL GAYA`; v.className="verdict good"; }
  else { v.textContent = `${fmt(Math.abs(diff))}° ${diff>0?"neeche":"oopar"} karo — target ${fmt(state.target)}°`; v.className="verdict off"; }
  document.querySelector(".plate.big").classList.toggle("on-target", hit);
  // arc: needle for pitch, fill from vertical
  const a = clamp(pitch,-90,90);
  const rad = (a-90)*Math.PI/180;
  $("needle").setAttribute("x2", (160+117*Math.cos(rad)).toFixed(1));
  $("needle").setAttribute("y2", (165+117*Math.sin(rad)).toFixed(1));
  const arcLen = Math.PI*135;
  $("arcFill").setAttribute("stroke-dasharray", `${(Math.abs(a)/180*arcLen).toFixed(1)} 999`);
  $("arcFill").setAttribute("stroke-dashoffset", a<0 ? 0 : -(arcLen/2));
  $("arcText").textContent = fmt(pitch)+"°";
  // target meter: full when within 5deg window scaled
  const closeness = clamp(1 - Math.abs(diff)/10, 0, 1);
  $("targetFill").style.width = (closeness*100).toFixed(0)+"%";
  $("targetFill").classList.toggle("hit", hit);
  $("targetText").textContent = hit ? "🎯 Target pe ho!" : `Target se ${fmt(Math.abs(diff))}° door`;
  if (hit && !state.wasHit && $("soundToggle").checked) beep();
  state.wasHit = hit;
  if (!state.sensor){
    $("rollSlider").value = state.roll; $("rollOut").textContent = fmt(state.roll)+"°";
    $("pitchSlider").value = state.pitch; $("pitchOut").textContent = fmt(state.pitch,0)+"°";
  }
}

let audioCtx=null;
function beep(){
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    const o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.frequency.value=880; g.gain.setValueAtTime(.12,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.35);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+.36);
  }catch(e){}
}
function toast(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("show"),2600); }

// arc ticks
(function(){
  const g=$("arcTicks"); let html="";
  [-90,-60,-30,0,30,60,90].forEach(d=>{
    const r=(d-90)*Math.PI/180, x=160+152*Math.cos(r), y=165+152*Math.sin(r);
    html+=`<text x="${x.toFixed(0)}" y="${(y+3).toFixed(0)}" text-anchor="middle">${d}°</text>`;
  });
  g.innerHTML=html;
})();

// simulation controls
$("rollSlider").addEventListener("input",e=>{ if(!state.sensor){state.roll=parseFloat(e.target.value);render();} });
$("pitchSlider").addEventListener("input",e=>{ if(!state.sensor){state.pitch=parseFloat(e.target.value);render();} });

// drag the bubble / vial
(function(){
  const vial=$("vial"); let dragging=false;
  function setFromEvent(e){
    const r=vial.getBoundingClientRect();
    const frac=clamp(((e.clientX-r.left)/r.width)*2-1,-1,1);
    state.roll = Math.atan(frac*Math.tan(12*Math.PI/180))*180/Math.PI;
    render();
  }
  vial.addEventListener("pointerdown",e=>{ if(state.sensor) return; dragging=true; vial.setPointerCapture(e.pointerId); setFromEvent(e); });
  vial.addEventListener("pointermove",e=>{ if(dragging) setFromEvent(e); });
  vial.addEventListener("pointerup",()=>dragging=false);
  vial.addEventListener("keydown",e=>{
    if(state.sensor) return;
    if(e.key==="ArrowRight"){state.roll=clamp(state.roll+0.5,-15,15);render();e.preventDefault();}
    if(e.key==="ArrowLeft"){state.roll=clamp(state.roll-0.5,-15,15);render();e.preventDefault();}
  });
})();

// sensor
$("sensorBtn").addEventListener("click", async ()=>{
  const DOE = window.DeviceOrientationEvent;
  if (!DOE){ toast("Is device pe motion sensor nahi mila — simulation chal raha hai"); return; }
  try{
    if (typeof DOE.requestPermission === "function"){
      const res = await DOE.requestPermission();
      if (res !== "granted"){ toast("Permission nahi mili — simulation mode hi chalega"); return; }
    }
  }catch(e){ toast("Sensor permission fail — simulation mode"); return; }
  let got=false;
  window.addEventListener("deviceorientation", e=>{
    if (e.gamma===null && e.beta===null) return;
    if (!got){ got=true; state.sensor=true;
      $("modeStamp").textContent="● SENSOR LIVE"; $("modeStamp").classList.add("live");
      $("sensorHint").textContent="Sensor live hai. Phone ko surface pe rakho — bubble asli tilt dikhayega. Flat jagah pe pehle Zero calibrate dabao.";
      $("sensorBtn").textContent="📐 Sensor live hai"; toast("Sensor live! Phone flat rakho");
    }
    if (state.held) return;
    // smooth a little so the bubble does not jitter
    state.roll += ((e.gamma||0) - state.roll)*0.25;
    state.pitch += (((e.beta||0)-90) - state.pitch)*0.25;
    render();
  });
  setTimeout(()=>{ if(!got) toast("Sensor se data nahi aaya — phone pe kholo, simulation chal raha hai"); }, 2500);
});

$("calibrateBtn").addEventListener("click",()=>{
  state.calRoll = state.roll; state.calPitch = state.pitch;
  render(); toast("Zero set ho gaya — ab ye position 0.0° hai");
});
$("holdBtn").addEventListener("click",e=>{
  state.held=!state.held;
  e.currentTarget.setAttribute("aria-pressed", String(state.held));
  e.currentTarget.textContent = state.held ? "▶ Chhodo" : "❚❚ Hold";
  toast(state.held ? "Reading hold kar di" : "Reading phir live hai");
});

// target
function setTarget(v){
  state.target=clamp(v,-45,45); $("targetInput").value=state.target;
  document.querySelectorAll("#presetChips button").forEach(b=>b.classList.toggle("active", parseFloat(b.dataset.target)===state.target));
  render();
}
document.querySelectorAll("#presetChips button").forEach(b=>b.addEventListener("click",()=>setTarget(parseFloat(b.dataset.target))));
$("targetInput").addEventListener("input",e=>{ const v=parseFloat(e.target.value); if(!isNaN(v)) setTarget(v); });
$("tolSelect").addEventListener("change",render);

// log
function renderLog(){
  const ul=$("logList"); ul.innerHTML="";
  $("logEmpty").style.display = log.length ? "none" : "";
  log.forEach((item,i)=>{
    const li=document.createElement("li");
    const left=document.createElement("div");
    const b=document.createElement("b"); b.textContent=item.name;
    const s=document.createElement("small");
    s.textContent=`${item.roll}° roll · ${item.pitch}° pitch · ${item.slope}% slope · ${item.when}`;
    left.append(b,s);
    const del=document.createElement("button"); del.textContent="✕"; del.setAttribute("aria-label","Delete "+item.name);
    del.addEventListener("click",()=>{ log.splice(i,1); saveLog(); renderLog(); });
    li.append(left,del); ul.appendChild(li);
  });
}
function saveLog(){ try{ localStorage.setItem("levelcraft-log", JSON.stringify(log)); }catch(e){} }
$("saveBtn").addEventListener("click",()=>{
  const name=$("logName").value.trim()||"Reading "+(log.length+1);
  const roll=state.roll-state.calRoll, pitch=state.pitch-state.calPitch;
  log.unshift({ name, roll:fmt(roll), pitch:fmt(pitch), slope:fmt(Math.abs(slopePct(roll))),
    when:new Date().toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}) });
  log=log.slice(0,30); saveLog(); renderLog(); $("logName").value="";
  toast("Reading save ho gayi ✓");
});
$("copyBtn").addEventListener("click", async ()=>{
  const text = log.length
    ? "LevelCraft readings:\n"+log.map(i=>`• ${i.name}: ${i.roll}° roll, ${i.pitch}° pitch, ${i.slope}% slope (${i.when})`).join("\n")
    : `LevelCraft: abhi ${fmt(state.roll-state.calRoll)}° roll, ${fmt(state.pitch-state.calPitch)}° pitch`;
  try{ await navigator.clipboard.writeText(text); toast("Summary copy ho gaya ✓"); }
  catch(e){ toast("Copy nahi hua — browser ne roka"); }
});
$("clearBtn").addEventListener("click",()=>{ log=[]; saveLog(); renderLog(); toast("Log saaf ho gaya"); });

window.addEventListener("resize",render);
setTarget(0); renderLog(); render();
