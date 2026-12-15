const resolvePenalty=(shot,dive)=>({goal:shot!==dive,shot,dive});
const nextShooter=current=>current===1?2:1;
const isWinner=(score,target=3)=>score>=target;
(() => {
"use strict";
const W=480,H=720,$=id=>document.getElementById(id);
let canvas,ctx,raf=0,last=0,game=null,audio=null,drag=null,resizeObserver=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const labels={"left":"يسار","center":"المنتصف","right":"يمين","upper-left":"أعلى اليسار","upper-right":"أعلى اليمين"};
const targets={"upper-left":[112,176],"upper-right":[368,176],"left":[112,310],"right":[368,310],"center":[240,310]};
function sound(type){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audio ||= new AC();if(audio.state==="suspended")audio.resume();
  const now=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.connect(gain);gain.connect(audio.destination);
  const presets={kick:[105,48,.19,"triangle"],save:[260,90,.22,"sawtooth"],goal:[420,680,.42,"sine"],whistle:[900,1250,.28,"sine"],switch:[520,380,.12,"triangle"]};
  const p=presets[type]||presets.kick;osc.type=p[3];osc.frequency.setValueAtTime(p[0],now);osc.frequency.exponentialRampToValueAtTime(p[1],now+p[2]);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.13,now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+p[2]);osc.start(now);osc.stop(now+p[2]+.02);
 }catch(_){}
}
function start(){
 stop();const root=$("arcade-board");root.className="arcade-board penalty-sim-board";
 root.innerHTML='<div class="ps-top"><div class="ps-score"><small>اللاعب الأول</small><b id="ps-score1">0</b></div><div class="ps-center"><strong>ضربات الجزاء</strong><small id="ps-round">حتى 3 أهداف</small></div><div class="ps-score"><small>اللاعب الثاني</small><b id="ps-score2">0</b></div></div><div class="ps-canvas-wrap"><canvas id="penalty-sim" width="960" height="1440" aria-label="ملعب ضربات الجزاء"></canvas><div class="ps-overlay hidden" id="ps-overlay"><b id="ps-overlay-title"></b><span id="ps-overlay-copy"></span><button id="ps-continue" type="button">متابعة المباراة</button></div></div><p class="ps-instruction" id="ps-instruction">اللاعب الأول: اسحب الكرة نحو زاوية المرمى.</p><div class="ps-bottom"><span id="ps-role">دور اللاعب الأول · مسدد</span><button id="ps-sound" type="button" aria-pressed="true">الصوت: يعمل</button></div>';
 canvas=$("penalty-sim");ctx=canvas.getContext("2d",{alpha:false});game={score:[0,0],shooter:1,phase:"shoot",shot:null,dive:null,ball:{x:240,y:610},keeper:{x:240,y:295,lean:0},anim:0,particles:[],message:"",sound:true,finished:false};
 canvas.addEventListener("pointerdown",onDown);canvas.addEventListener("pointermove",onMove);canvas.addEventListener("pointerup",onUp);canvas.addEventListener("pointercancel",onUp);
 $("ps-continue").onclick=continueRound;
 $("ps-sound").onclick=()=>{game.sound=!game.sound;$("ps-sound").textContent="الصوت: "+(game.sound?"يعمل":"مكتوم");$("ps-sound").setAttribute("aria-pressed",String(game.sound));};
 resizeObserver=new ResizeObserver(()=>draw());resizeObserver.observe(canvas.parentElement);
 updateHud();last=performance.now();raf=requestAnimationFrame(loop);
}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;if(resizeObserver)resizeObserver.disconnect();resizeObserver=null;if(canvas){canvas.removeEventListener("pointerdown",onDown);canvas.removeEventListener("pointermove",onMove);canvas.removeEventListener("pointerup",onUp);canvas.removeEventListener("pointercancel",onUp)}canvas=null;ctx=null;game=null;drag=null}
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function onDown(e){if(!game||game.finished||game.phase!=="shoot"&&game.phase!=="dive")return;canvas.setPointerCapture(e.pointerId);const p=point(e);drag={start:p,current:p};}
function onMove(e){if(drag)drag.current=point(e)}
function directionFrom(p){const dx=p.x-240,dy=p.y-315;const side=dx<0?"left":"right";if(dy< -55)return dx<0?"upper-left":"upper-right";if(Math.abs(dx)<42)return"center";return side}
function onUp(e){if(!drag||!game)return;const p=point(e),d=directionFrom(p);drag=null;if(game.phase==="shoot"){game.shot=d;game.phase="dive";$("ps-instruction").textContent="سلّم الجهاز للاعب "+(game.shooter===1?2:1)+" — اسحب نحو اتجاه قفزة الحارس.";updateHud();soundIf("switch")}else if(game.phase==="dive"){game.dive=d;resolveTurn()}}
function soundIf(t){if(game?.sound)sound(t)}
function resolveTurn(){const result=resolvePenalty(game.shot,game.dive);game.result=result;game.phase="flight";game.anim=0;game.particles=[];game.ball={x:240,y:610};game.keeper={x:240,y:295,lean:0};$("ps-instruction").textContent=result.goal?"التسديدة في طريقها إلى الشباك!":"الحارس يحاول التصدي للكرة!";soundIf("kick");}
function continueRound(){if(!game)return;const overlay=$("ps-overlay");overlay.classList.add("hidden");if(game.finished){start();return}game.shooter=nextShooter(game.shooter);game.shot=null;game.dive=null;game.result=null;game.phase="shoot";game.anim=0;game.ball={x:240,y:610};game.keeper={x:240,y:295,lean:0};$("ps-instruction").textContent="اللاعب "+game.shooter+": اسحب الكرة نحو زاوية المرمى.";updateHud();soundIf("switch")}
function updateHud(){$("ps-score1").textContent=game.score[0];$("ps-score2").textContent=game.score[1];$("ps-role").textContent="دور اللاعب "+game.shooter+" · مسدد";$("ps-round").textContent="أول لاعب يصل إلى 3 أهداف يفوز";}
function loop(now){if(!game||!ctx)return;const dt=Math.min(.04,(now-last)/1000);last=now;if(game.phase==="flight"){game.anim=Math.min(1,game.anim+dt*1.25);const t=game.anim,ease=1-Math.pow(1-t,3),target=targets[game.shot];game.ball.x=240+(target[0]-240)*ease;game.ball.y=610+(target[1]-610)*ease;const diveTarget=targets[game.dive];game.keeper.x=240+(diveTarget[0]-240)*Math.min(1,t*1.7);game.keeper.lean=(game.dive==="left"||game.dive==="upper-left"?-1:game.dive==="right"||game.dive==="upper-right"?1:0)*Math.min(1,t*1.8);if(t>=1){const scorer=game.shooter-1;if(game.result.goal)game.score[scorer]++;for(let i=0;i<34;i++){const a=Math.random()*Math.PI*2,v=70+Math.random()*210;game.particles.push({x:game.ball.x,y:game.ball.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.5+Math.random()*.55})}soundIf(game.result.goal?"goal":"save");game.phase="result";game.anim=0;updateHud();if(isWinner(game.score[scorer])){game.finished=true;showOverlay("فاز اللاعب "+game.shooter+"!","وصل إلى 3 أهداف وأحرز الفوز.");}else{showOverlay(game.result.goal?"هدف!":"تصدي رائع!","اللاعب "+game.shooter+" · "+(game.result.goal?"هدف مسجل":"الحارس أنقذ المرمى"));}}}if(game.particles){for(const q of game.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.97;q.vy+=180*dt;q.life-=dt}game.particles=game.particles.filter(q=>q.life>0)}draw();if(game&&game.phase!=="result")raf=requestAnimationFrame(loop);else raf=0}
function showOverlay(title,copy){$("ps-overlay-title").textContent=title;$("ps-overlay-copy").textContent=copy;$("ps-continue").textContent=game.finished?"مباراة جديدة":"الضربة التالية";$("ps-overlay").classList.remove("hidden");}
function draw(){if(!ctx||!game)return;ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#142d3b");sky.addColorStop(.48,"#1d4c43");sky.addColorStop(1,"#12352f");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Stadium tiers and floodlights
 for(let i=0;i<5;i++){ctx.fillStyle=i%2?"#203d4b":"#294b57";ctx.beginPath();ctx.moveTo(0,35+i*34);ctx.quadraticCurveTo(240,-35+i*43,480,35+i*34);ctx.lineTo(480,80+i*34);ctx.quadraticCurveTo(240,10+i*43,0,80+i*34);ctx.fill()}
 for(let x=38;x<480;x+=404){ctx.fillStyle="#f7e9bf";ctx.shadowBlur=22;ctx.shadowColor="#fff2c0";ctx.fillRect(x,55,5,45);ctx.shadowBlur=0}
 // Pitch perspective
 ctx.fillStyle="#1a684c";ctx.beginPath();ctx.moveTo(20,265);ctx.lineTo(460,265);ctx.lineTo(480,720);ctx.lineTo(0,720);ctx.closePath();ctx.fill();
 for(let i=0;i<7;i++){ctx.fillStyle=i%2?"#ffffff08":"#062f2518";ctx.beginPath();ctx.moveTo(20+i*66,265);ctx.lineTo(86+i*66,265);ctx.lineTo(92+i*66,720);ctx.lineTo(0+i*66,720);ctx.fill()}
 // Goal posts and net
 ctx.save();ctx.shadowColor="#eaf7ff";ctx.shadowBlur=15;ctx.strokeStyle="#f0f4f2";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(55,330);ctx.lineTo(55,125);ctx.lineTo(425,125);ctx.lineTo(425,330);ctx.stroke();ctx.restore();
 ctx.strokeStyle="#d9e8e3a0";ctx.lineWidth=2;for(let x=70;x<425;x+=22){ctx.beginPath();ctx.moveTo(x,135);ctx.lineTo(x,320);ctx.stroke()}for(let y=145;y<325;y+=20){ctx.beginPath();ctx.moveTo(60,y);ctx.lineTo(420,y);ctx.stroke()}
 // keeper with body, limbs and diving pose
 drawKeeper(game.keeper.x,game.keeper.y,game.keeper.lean);
 // shooter waiting at edge of box
 drawShooter();
 // Ball and trail
 if(game.phase==="flight"){ctx.strokeStyle="#ffffff90";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(240,610);ctx.lineTo(game.ball.x,game.ball.y);ctx.stroke()}
 if(game.particles?.length){ctx.save();for(const q of game.particles){ctx.globalAlpha=Math.max(0,q.life);ctx.fillStyle=game.result?.goal?"#ffe18a":"#a8e8ff";ctx.beginPath();ctx.arc(q.x,q.y,3+q.life*2,0,Math.PI*2);ctx.fill()}ctx.restore()}\n drawBall(game.ball.x,game.ball.y);
 if(drag&&game.phase==="shoot"){ctx.strokeStyle="#fff3b0";ctx.lineWidth=5;ctx.setLineDash([9,9]);ctx.beginPath();ctx.moveTo(240,610);ctx.lineTo(drag.current.x,drag.current.y);ctx.stroke();ctx.setLineDash([]);drawArrow(240,610,drag.current.x,drag.current.y)}
 if(drag&&game.phase==="dive"){ctx.strokeStyle="#8de8dc";ctx.lineWidth=4;ctx.setLineDash([7,8]);ctx.beginPath();ctx.moveTo(240,295);ctx.lineTo(drag.current.x,drag.current.y);ctx.stroke();ctx.setLineDash([])}
 ctx.fillStyle="#f2f7e9";ctx.font="bold 17px system-ui";ctx.textAlign="center";ctx.fillText("PLAYER "+game.shooter,240,690);
}
function drawKeeper(x,y,lean){ctx.save();ctx.translate(x,y);ctx.rotate(lean*.9);ctx.lineCap="round";ctx.strokeStyle="#f0bd83";ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(-13,12);ctx.lineTo(-54-lean*25,-18);ctx.moveTo(13,12);ctx.lineTo(54-lean*25,-18);ctx.stroke();ctx.strokeStyle="#e5b47e";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(-9,55);ctx.lineTo(-26-lean*18,91);ctx.moveTo(9,55);ctx.lineTo(26-lean*18,91);ctx.stroke();ctx.fillStyle="#e7a86f";ctx.beginPath();ctx.arc(0,-17,19,0,Math.PI*2);ctx.fill();ctx.fillStyle="#d64c37";roundRect(-22,0,44,59,12);ctx.fill();ctx.fillStyle="#fff";roundRect(-61-lean*24,-29,24,22,8);ctx.fill();roundRect(37-lean*24,-29,24,22,8);ctx.fill();ctx.restore()}
function drawShooter(){ctx.save();ctx.translate(240,540);ctx.fillStyle="#d9a374";ctx.beginPath();ctx.arc(0,-50,15,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e8ecea";roundRect(-17,-34,34,58,8);ctx.strokeStyle="#d9a374";ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(-10,18);ctx.lineTo(-22,63);ctx.moveTo(10,18);ctx.lineTo(22,63);ctx.stroke();ctx.restore()}
function drawBall(x,y){ctx.save();ctx.shadowColor="#000";ctx.shadowBlur=12;ctx.shadowOffsetY=7;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle="#18232a";for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.arc(x+Math.cos(a)*8,y+Math.sin(a)*8,4,0,Math.PI*2);ctx.fill()}ctx.restore()}
function drawArrow(x,y,tx,ty){const a=Math.atan2(ty-y,tx-x);ctx.fillStyle="#fff3b0";ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-20*Math.cos(a-.5),ty-20*Math.sin(a-.5));ctx.lineTo(tx-20*Math.cos(a+.5),ty-20*Math.sin(a+.5));ctx.closePath();ctx.fill()}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
window.DictatorPenaltyGame={start,stop};
})();