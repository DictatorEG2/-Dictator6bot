(()=>{
"use strict";
const W=480,H=720,$=id=>document.getElementById(id);
let mode="",canvas=null,ctx=null,state=null,raf=0,last=0,down=false,lastPoint=null,gestureStart=null,swipe=[];
const status=s=>{$("arcade-status").textContent=s};
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function start(next){
 stop();mode=next;const root=$("arcade-board");root.className="arcade-board action-canvas-board";root.innerHTML='<canvas id="action-canvas" width="960" height="1440" aria-label="لعبة أركيد ثنائية الأبعاد"></canvas><p class="action-help" id="action-help"></p>';
 canvas=$("action-canvas");ctx=canvas.getContext("2d");ctx.scale(2,2);down=false;lastPoint=null;gestureStart=null;swipe=[];
 state=initState(next);state.fxParticles=[];state.fxShake=0;$("action-help").textContent=state.help;status(state.message);
 canvas.addEventListener("pointerdown",pointerDown);canvas.addEventListener("pointermove",pointerMove);canvas.addEventListener("pointerup",pointerUp);canvas.addEventListener("pointercancel",pointerUp);
 last=performance.now();raf=requestAnimationFrame(loop);
}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;state=null;canvas=null;ctx=null;down=false}
function reset(){start(mode)}
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function pointerDown(e){if(!state||state.over||state.won)return;canvas.setPointerCapture(e.pointerId);down=true;lastPoint=point(e);gestureStart=lastPoint;swipe=[lastPoint];spawnFx(lastPoint.x,lastPoint.y,7);gameSound("move");handleDown(lastPoint)}
function pointerMove(e){if(!state||!down)return;const p=point(e),prev=lastPoint||p;lastPoint=p;swipe.push(p);if(swipe.length>12)swipe.shift();if(mode==="fruitslice"&&Math.random()<.48)spawnFx(p.x,p.y,2);handleMove(p,prev)}
function pointerUp(e){if(!state)return;const p=point(e);down=false;handleUp(p)}
function loop(now){if(!state||state.over||state.won){draw();raf=0;return}const dt=Math.min(.035,Math.max(.008,(now-last)/1000));last=now;update(dt);updateFx(dt);draw();if(state&&!state.over&&!state.won)raf=requestAnimationFrame(loop);else raf=0}
function finish(won,msg){state.over=!won;state.won=!!won;state.message=msg;status(msg);draw()}
function initState(m){
 if(m==="badland")return{player:{x:116,y:330,vy:0},obstacles:[{x:570,gap:330,w:76,h:190,passed:false}],speed:205,score:0,spawn:0,help:"اضغط باستمرار على الشاشة ليرتفع الكائن، واتركه ليسقط بين العوائق.",message:"حلّق بين الصخور ولا تلمسها."};
 if(m==="hook")return{player:{x:280,y:300,vx:3,vy:0},anchors:[{x:120,y:150},{x:285,y:100},{x:440,y:190}],anchor:0,length:220,attached:true,angle:.78,angular:0,score:0,help:"اضغط لترك الحبل أو التعلّق بالنقطة التالية. اعبر البوابات حتى النهاية.",message:"تأرجح بالحبل واقفز بين نقاط التعلّق."};
 if(m==="cutrope")return{candy:{x:240,y:265,vx:0,vy:0},ropes:[{x:110,y:90,length:205,cut:false},{x:370,y:90,length:205,cut:false}],stars:[{x:180,y:400,taken:false},{x:240,y:500,taken:false},{x:300,y:400,taken:false}],score:0,help:"اقطع الحبال بلمسها، واجمع النجوم وأسقط الحلوى داخل فم الوحش.",message:"اقطع الحبال بالترتيب الصحيح."};
 if(m==="geometry")return{player:{x:112,y:585,vy:0,rot:0},ground:620,obstacles:[{x:590,w:35,h:56},{x:850,w:35,h:56}],speed:300,score:0,help:"اضغط للقفز فوق المسامير. لا تصطدم بالعوائق.",message:"اقفز مع الإيقاع وتجاوز العقبات."};
 if(m==="doodle")return{player:{x:240,y:560,vy:-360},camera:0,target:240,platforms:[{x:240,y:640,w:110},{x:110,y:520,w:90},{x:350,y:400,w:95},{x:220,y:280,w:85},{x:90,y:160,w:90},{x:330,y:40,w:95}],score:0,help:"حرّك إصبعك يمينًا ويسارًا لتوجيه الشخصية. اقفز تلقائيًا فوق المنصات.",message:"اصعد لأعلى ولا تسقط."};
 if(m==="paperio"){const cells=Array(20*28).fill(0);for(let y=12;y<16;y++)for(let x=8;x<12;x++)cells[y*20+x]=1;for(let y=3;y<7;y++)for(let x=2;x<6;x++)cells[y*20+x]=2;return{cells,x:10,y:14,dir:{x:1,y:0},trail:[],cpu:{x:4,y:5,dir:1},tick:0,acc:0,score:0,help:"اسحب بإصبعك لتغيير الاتجاه. ارسم مسارًا ثم عُد إلى أرضك لإغلاقه وضم المساحة.",message:"وسّع منطقتك وتجنّب قطع مسارك."}}
 if(m==="knifehit")return{angle:0,rotation:.9,embedded:[],remaining:8,flying:null,score:0,help:"اضغط لإطلاق سكين نحو الجذع الدوّار. لا تصطدم بسكاكينك السابقة.",message:"أصِب الجذع دون لمس السكاكين."};
 if(m==="fruitslice")return{fruits:[],particles:[],score:0,lives:3,spawn:0,help:"اسحب إصبعك عبر الفاكهة لتقطيعها. تجنّب القنابل السوداء!",message:"اجمع 30 نقطة قبل نفاد المحاولات."};
 return{};
}
function handleDown(p){
 if(mode==="badland")state.player.vy=-365;
 else if(mode==="geometry"&&state.player.y>=state.ground-2)state.player.vy=-520;
 else if(mode==="hook")hookTap();
 else if(mode==="cutrope"){for(const r of state.ropes)if(!r.cut&&lineDistance(p,{x:r.x,y:r.y},{x:state.candy.x,y:state.candy.y})<18){r.cut=true;status("قُطع حبل! راقب حركة الحلوى.");break}}
 else if(mode==="doodle")state.target=p.x;
 else if(mode==="knifehit")throwKnife();
}
function handleMove(p,prev){
 if(mode==="doodle")state.target=p.x;
 if(mode==="fruitslice")sliceFruit(prev,p);
 if(mode==="paperio"&&gestureStart){const dx=p.x-gestureStart.x,dy=p.y-gestureStart.y;if(Math.abs(dx)+Math.abs(dy)>22){state.dir=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};gestureStart=p}}
}
function handleUp(p){
 if(mode==="paperio"&&gestureStart){const dx=p.x-gestureStart.x,dy=p.y-gestureStart.y;if(Math.abs(dx)+Math.abs(dy)>14)state.dir=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)}}
}
function gameSound(kind){try{window.DictatorGameFX?.sound(kind)}catch(_){}}
function spawnFx(x,y,count=8){if(!state?.fxParticles)return;for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=45+Math.random()*190;state.fxParticles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+Math.random()*.42,max:.67,r:2+Math.random()*4})}if(state.fxParticles.length>90)state.fxParticles.splice(0,state.fxParticles.length-90)}
function updateFx(dt){if(!state?.fxParticles)return;for(const p of state.fxParticles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.08,dt);p.vy*=Math.pow(.08,dt);p.life-=dt}state.fxParticles=state.fxParticles.filter(p=>p.life>0);state.fxShake=Math.max(0,(state.fxShake||0)-dt*24)}
function drawFx(){if(!state?.fxParticles)return;ctx.save();for(const p of state.fxParticles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle="#ffe6a0";ctx.shadowBlur=9;ctx.shadowColor="#ffe6a0";ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.restore()}
function lineDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy))}
function hookTap(){
 const s=state,p=s.player;
 if(s.attached){s.attached=false;const a=s.anchors[s.anchor];p.vx=Math.cos(s.angle)*s.angular*s.length+190;p.vy=-Math.sin(s.angle)*s.angular*s.length+80;s.anchor=-1;return}
 let best=-1,bestD=175;for(let i=0;i<s.anchors.length;i++){const d=dist(p,s.anchors[i]);if(d<bestD){bestD=d;best=i}}
 if(best>=0){s.anchor=best;s.length=clamp(dist(p,s.anchors[best]),120,240);s.angle=Math.atan2(p.x-s.anchors[best].x,p.y-s.anchors[best].y);s.angular=0;s.attached=true}
}
function throwKnife(){const s=state;if(s.flying||s.remaining<=0)return;s.flying={y:675,t:0}}
function update(dt){
 const s=state;
 if(mode==="badland"){
  const p=s.player;p.vy+=880*dt;p.y+=p.vy*dt;for(const o of s.obstacles){o.x-=s.speed*dt;if(o.x+o.w<0){o.x=W+rnd(180,280);o.gap=rnd(235,465);o.passed=false;s.speed=Math.min(310,s.speed+3)}if(p.x+18>o.x&&p.x-18<o.x+o.w&&(p.y-17<o.gap-o.h/2||p.y+17>o.gap+o.h/2))finish(false,"اصطدمت بالصخور! حاول مرة أخرى.");if(!o.passed&&o.x+o.w<p.x){o.passed=true;status("النقاط: "+(++s.score))}}if(p.y<22||p.y>690)finish(false,"ارتطمت بالحافة. أعد المحاولة.");
 }
 if(mode==="hook"){
  const p=s.player;p.vy+=760*dt;
  if(s.attached){const a=s.anchors[s.anchor];s.angular+=(-760/s.length*Math.sin(s.angle))*dt;s.angular*=.999;s.angle+=s.angular*dt;p.x=a.x+Math.sin(s.angle)*s.length;p.y=a.y+Math.cos(s.angle)*s.length;p.vx=Math.cos(s.angle)*s.angular*s.length;p.vy=-Math.sin(s.angle)*s.angular*s.length}
  else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.999;if(p.y>670)finish(false,"سقطت! اضغط لعبة جديدة وحاول توقيت التحرير.");}
  if(p.x>470&&p.y>430&&p.y<660)finish(true,"🏆 وصلت إلى خط النهاية!");
  if(p.x<8||p.x>485){p.x=clamp(p.x,8,472);p.vx*=-.45}
 }
 if(mode==="cutrope"){
  const c=s.candy;c.vy+=680*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.vx*=.999;
  for(const r of s.ropes)if(!r.cut){const dx=c.x-r.x,dy=c.y-r.y,d=Math.hypot(dx,dy)||1;if(d>r.length){const nx=dx/d,ny=dy/d;c.x=r.x+nx*r.length;c.y=r.y+ny*r.length;const radial=c.vx*nx+c.vy*ny;c.vx-=radial*nx;c.vy-=radial*ny}}
  for(const star of s.stars)if(!star.taken&&Math.hypot(c.x-star.x,c.y-star.y)<31){star.taken=true;s.score++;spawnFx(star.x,star.y,12);gameSound("capture");status("جمعت نجمة! "+s.score+" / 3")}
  if(c.y>610&&Math.abs(c.x-240)<70){spawnFx(240,625,22);gameSound("win");finish(true,"وصلت الحلوى! جمعت "+s.score+" من 3 نجوم.");}
  if(c.y>720||c.x< -20||c.x>500)finish(false,"سقطت الحلوى خارج المسار. جرّب ترتيب قطع الحبال.");
 }
 if(mode==="geometry"){
  const p=s.player;p.vy+=1450*dt;p.y+=p.vy*dt;p.rot+=dt*3;
  for(const o of s.obstacles){o.x-=s.speed*dt;if(o.x< -50){o.x=W+rnd(170,270);o.h=rnd(42,72);s.score++;s.speed=Math.min(420,s.speed+4);status("المسافة: "+s.score)}if(p.x+22>o.x&&p.x-22<o.x+o.w&&p.y+20>s.ground-o.h)finish(false,"اصطدمت بالعائق! اضغط لعبة جديدة.");}
  if(p.y>s.ground){p.y=s.ground;p.vy=0}if(s.score>=25)finish(true,"🏆 أكملت المسار!");
 }
 if(mode==="doodle"){
  const p=s.player;p.x+=(s.target-p.x)*Math.min(1,dt*8);p.x=(p.x+480)%480;p.vy+=920*dt;const old=p.y;p.y+=p.vy*dt;
  if(p.vy>0)for(const pl of s.platforms)if(old+20<=pl.y&&p.y+20>=pl.y&&p.x>pl.x-pl.w/2-18&&p.x<pl.x+pl.w/2+18){p.y=pl.y-20;p.vy=-560}
  if(p.y<s.camera+285)s.camera=p.y-285;
  while(Math.min(...s.platforms.map(pl=>pl.y))>s.camera-130){const top=Math.min(...s.platforms.map(pl=>pl.y));s.platforms.push({x:rnd(55,425),y:top- rnd(95,145),w:rnd(65,105)})}
  s.platforms=s.platforms.filter(pl=>pl.y<s.camera+800);s.score=Math.max(s.score,Math.floor((560-s.camera)/10));if(p.y>s.camera+760)finish(false,"سقطت من المنصات! أفضل ارتفاع: "+s.score);
  if(s.score>=100)finish(true,"🏆 وصلت إلى ارتفاع 100!");
 }
 if(mode==="paperio"){
  s.acc+=dt;while(s.acc>.13){s.acc-=.13;const nx=s.x+s.dir.x,ny=s.y+s.dir.y;if(nx<0||nx>=20||ny<0||ny>=28){finish(false,"خرجت خارج الخريطة!");break}const i=ny*20+nx;if(s.trail.includes(i)){finish(false,"اصطدمت بمسارك!");break}s.x=nx;s.y=ny;if(s.cells[i]!==1&&s.trail.length===0)s.trail.push(i);else if(s.cells[i]!==1)s.trail.push(i);else if(s.trail.length){for(const t of s.trail)s.cells[t]=1;s.trail=[];paperCapture(s);s.score=Math.floor(s.cells.filter(v=>v===1).length/(20*28)*100);status("مساحتك: "+s.score+"%");if(s.score>=35)finish(true,"🏆 سيطرت على "+s.score+"% من الخريطة!")}
   s.tick++;if(s.tick%5===0){s.cpu.x+=s.cpu.dir;if(s.cpu.x<1||s.cpu.x>18){s.cpu.dir*=-1;s.cpu.y=clamp(s.cpu.y+1,1,26)}}if(s.cpu.x===s.x&&s.cpu.y===s.y&&s.trail.length)finish(false,"الخصم قطع مسارك!")}
 }
 if(mode==="knifehit"){
  s.angle+=s.rotation*dt;if(s.flying){s.flying.t+=dt;s.flying.y-=1550*dt;if(s.flying.y<385){const hitAngle=Math.PI/2-s.angle,collision=s.embedded.some(a=>Math.abs(Math.atan2(Math.sin(a-hitAngle),Math.cos(a-hitAngle)))<.22);if(collision){s.flying=null;spawnFx(240,385,24);gameSound("fail");finish(false,"اصطدمت بسكين أخرى! انتهى التحدي.");}else{s.embedded.push(hitAngle);s.flying=null;s.remaining--;s.score++;spawnFx(240,385,12);gameSound("capture");if(!s.remaining)finish(true,"🏆 أصبت الجذع بكل السكاكين!");else status("متبقي "+s.remaining+" سكاكين.");}}}
 }
 if(mode==="fruitslice"){
  s.spawn+=dt;if(s.spawn>.72){s.spawn=0;const bomb=Math.random()<.13;s.fruits.push({x:rnd(55,425),y:735,vx:rnd(-100,100),vy:rnd(-760,-620),r:bomb?25:rnd(24,32),bomb,sliced:false,kind:Math.floor(Math.random()*5),rot:rnd(-1,1)})}
  for(const f of s.fruits){if(f.sliced)continue;f.vy+=950*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=dt*2;if(f.y>760){f.sliced=true;if(!f.bomb)s.lives--;gameSound("fail");spawnFx(f.x,f.y,18);}}
  s.fruits=s.fruits.filter(f=>!f.sliced||f.y<760);
  for(const p of s.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt}
  s.particles=s.particles.filter(p=>p.life>0);
  if(s.lives<=0)finish(false,"انتهت المحاولات! نتيجتك "+s.score+".");
  if(s.score>=30){gameSound("win");finish(true,"🏆 قطّعت الفاكهة وجمعت 30 نقطة!");}
 }
}
function paperCapture(s){
 const blocked=new Set(s.cells.map((v,i)=>v===1?i:-1).filter(i=>i>=0)),seen=new Set(),q=[];
 for(let x=0;x<20;x++){q.push(x);q.push(27*20+x)}for(let y=0;y<28;y++){q.push(y*20);q.push(y*20+19)}
 for(let i of q)if(!blocked.has(i)&&!seen.has(i)){seen.add(i);q.push(...[])}
 const queue=[...seen];for(let n=0;n<queue.length;n++){const i=queue[n],x=i%20,y=Math.floor(i/20);for(const j of [x>0?i-1:-1,x<19?i+1:-1,y>0?i-20:-1,y<27?i+20:-1])if(j>=0&&!blocked.has(j)&&!seen.has(j)){seen.add(j);queue.push(j)}}
 for(let i=0;i<s.cells.length;i++)if(!seen.has(i))s.cells[i]=1;
}
function draw(){
 if(!ctx||!state)return;ctx.clearRect(0,0,W,H);
 if(mode==="badland")drawBadland();
 if(mode==="hook")drawHook();
 if(mode==="cutrope")drawCutRope();
 if(mode==="geometry")drawGeometry();
 if(mode==="doodle")drawDoodle();
 if(mode==="paperio")drawPaper();
 if(mode==="knifehit")drawKnife();
 if(mode==="fruitslice")drawFruit();
 if(state.over||state.won){ctx.fillStyle="#06121bdc";ctx.fillRect(35,285,410,150);ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font="bold 30px system-ui";ctx.fillText(state.won?"أحسنت!":"انتهت اللعبة",240,345);ctx.font="17px system-ui";ctx.fillText(state.message.slice(0,38),240,385);ctx.font="14px system-ui";ctx.fillStyle="#a8f0dc";ctx.fillText("اضغط لعبة جديدة للعب مجددًا",240,420)}
}
function bg(top,bottom){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bottom);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
function circle(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function drawBadland(){
 bg("#101a2a","#182c32");for(let i=0;i<18;i++){const x=((i*83-state.score*23)%560+560)%560-40;ctx.fillStyle=i%2?"#162b30":"#1b3436";ctx.beginPath();ctx.moveTo(x,620);ctx.lineTo(x+28,310+(i%4)*34);ctx.lineTo(x+58,620);ctx.fill()}
 ctx.fillStyle="#09151b";ctx.fillRect(0,690,W,30);for(const o of state.obstacles){ctx.fillStyle="#263d3d";ctx.fillRect(o.x,0,o.w,o.gap-o.h/2);ctx.fillRect(o.x,o.gap+o.h/2,o.w,H);ctx.fillStyle="#55716a";ctx.fillRect(o.x-5,o.gap-o.h/2-10,o.w+10,10);ctx.fillRect(o.x-5,o.gap+o.h/2,o.w+10,10)}
 const p=state.player;ctx.save();ctx.shadowBlur=28;ctx.shadowColor="#7de8ce";circle(p.x,p.y,17,"#8fe8cf");ctx.shadowBlur=0;circle(p.x+5,p.y-3,5,"#143d3a");ctx.restore();ctx.fillStyle="#a6f6de";ctx.font="bold 20px system-ui";ctx.fillText("SCORE "+state.score,24,42);
}
function drawHook(){
 bg("#15243a","#273d51");for(let i=0;i<5;i++){ctx.fillStyle="#1d3446";ctx.beginPath();ctx.moveTo(i*120,720);ctx.lineTo(i*120+50,500-i%2*90);ctx.lineTo(i*120+120,720);ctx.fill()}
 for(let i=0;i<state.anchors.length;i++){const a=state.anchors[i];circle(a.x,a.y,9,"#f5c66e");circle(a.x,a.y,3,"#fff")}
 const p=state.player;if(state.attached){const a=state.anchors[state.anchor];ctx.strokeStyle="#f2e5c2";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(p.x,p.y);ctx.stroke()}
 ctx.strokeStyle="#91d8d1";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-5,p.y+28);ctx.stroke();circle(p.x,p.y-13,12,"#f5d1a5");ctx.lineWidth=5;ctx.strokeStyle="#91d8d1";ctx.beginPath();ctx.moveTo(p.x-4,p.y+8);ctx.lineTo(p.x-19,p.y+24);ctx.moveTo(p.x-4,p.y+8);ctx.lineTo(p.x+12,p.y+24);ctx.moveTo(p.x-4,p.y+28);ctx.lineTo(p.x-15,p.y+49);ctx.moveTo(p.x-4,p.y+28);ctx.lineTo(p.x+12,p.y+48);ctx.stroke();
 ctx.fillStyle="#fff";ctx.font="bold 18px system-ui";ctx.fillText("SWING",22,38);ctx.fillStyle="#f4c66e";ctx.fillRect(445,520,15,150);
}
function drawCutRope(){
 bg("#25334a","#53647a");for(let i=0;i<7;i++){ctx.fillStyle="#ffffff0b";ctx.beginPath();ctx.arc(i*90,160+(i%2)*50,45,0,7);ctx.fill()}
 for(const r of state.ropes)if(!r.cut){ctx.strokeStyle="#d9c49b";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(state.candy.x,state.candy.y);ctx.stroke();circle(r.x,r.y,7,"#f0d7a9")}
 for(const st of state.stars)if(!st.taken){ctx.save();ctx.translate(st.x,st.y);ctx.fillStyle="#ffd86b";ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:18;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.restore()}
 const c=state.candy;circle(c.x,c.y,24,"#ff7d98");circle(c.x-7,c.y-5,5,"#fff4");circle(c.x+8,c.y-5,5,"#fff4");
 ctx.fillStyle="#071b2a";ctx.beginPath();ctx.ellipse(240,650,68,35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ed8b9b";ctx.beginPath();ctx.ellipse(240,642,54,23,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="bold 17px system-ui";ctx.fillText("STARS "+state.score,20,35);
}
function drawGeometry(){
 bg("#10142b","#25204a");ctx.strokeStyle="#ffffff12";ctx.lineWidth=1;for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 ctx.fillStyle="#171b37";ctx.fillRect(0,state.ground,W,H-state.ground);ctx.strokeStyle="#56e8e2";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,state.ground);ctx.lineTo(W,state.ground);ctx.stroke();
 for(const o of state.obstacles){ctx.fillStyle="#ff547d";ctx.beginPath();ctx.moveTo(o.x,state.ground);ctx.lineTo(o.x+o.w/2,state.ground-o.h);ctx.lineTo(o.x+o.w,state.ground);ctx.fill();ctx.shadowBlur=18;ctx.shadowColor="#ff547d";ctx.stroke();ctx.shadowBlur=0}
 const p=state.player;ctx.save();ctx.translate(p.x,p.y-20);ctx.rotate(p.rot);ctx.shadowBlur=20;ctx.shadowColor="#59f6e5";ctx.fillStyle="#61e7dc";ctx.fillRect(-19,-19,38,38);ctx.strokeStyle="#e4fffb";ctx.lineWidth=3;ctx.strokeRect(-19,-19,38,38);ctx.restore();ctx.fillStyle="#fff";ctx.font="bold 18px system-ui";ctx.fillText("RUN "+state.score,22,38);
}
function drawDoodle(){
 bg("#9edcf1","#e6f7fc");for(let i=0;i<6;i++){circle((i*103+40)%520,100+i%3*90,35,"#ffffff70")}
 ctx.save();ctx.translate(0,-state.camera);for(const p of state.platforms){ctx.fillStyle="#398c68";ctx.fillRect(p.x-p.w/2,p.y,p.w,12);ctx.fillStyle="#7be0a0";ctx.fillRect(p.x-p.w/2,p.y,p.w,4)}
 const p=state.player;circle(p.x,p.y,20,"#f1c64f");circle(p.x-7,p.y-4,3,"#28364a");circle(p.x+7,p.y-4,3,"#28364a");ctx.strokeStyle="#28364a";ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y+4,7,.15,Math.PI-.15);ctx.stroke();ctx.restore();
 ctx.fillStyle="#1e5368";ctx.font="bold 20px system-ui";ctx.fillText("HEIGHT "+state.score,20,38);
}
function drawPaper(){
 bg("#142a35","#10212e");const s=state,cell=24,ox=0,oy=24;for(let y=0;y<28;y++)for(let x=0;x<20;x++){const v=s.cells[y*20+x];ctx.fillStyle=v===1?"#267d72":v===2?"#8c563f":"#1a3440";ctx.fillRect(ox+x*cell,oy+y*cell,cell-1,cell-1)}
 for(const i of s.trail){ctx.fillStyle="#b4ffdd";ctx.fillRect((i%20)*cell,oy+Math.floor(i/20)*cell,cell-1,cell-1)}
 circle(s.x*cell+12,oy+s.y*cell+12,9,"#d5fff0");circle(s.cpu.x*cell+12,oy+s.cpu.y*cell+12,8,"#ffb07d");ctx.fillStyle="#fff";ctx.font="bold 17px system-ui";ctx.fillText("AREA "+s.score+"%",18,18);
}
function drawKnife(){
 bg("#1b2437","#101723");for(let i=0;i<7;i++){ctx.strokeStyle="#ffffff0b";ctx.lineWidth=2;ctx.beginPath();ctx.arc(240,320,140+i*30,0,Math.PI*2);ctx.stroke()}
 ctx.save();ctx.translate(240,315);ctx.rotate(state.angle);const g=ctx.createRadialGradient(-25,-30,10,0,0,105);g.addColorStop(0,"#dca36c");g.addColorStop(.6,"#925b37");g.addColorStop(1,"#4a2c20");circle(0,0,96,g);ctx.strokeStyle="#e7b47b";ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,68,0,Math.PI*2);ctx.stroke();for(const a of state.embedded){ctx.save();ctx.rotate(a);drawKnifeShape(0,96);ctx.restore()}ctx.restore();
 if(state.flying)drawKnifeShape(240,state.flying.y);else drawKnifeShape(240,660);
 ctx.fillStyle="#fff";ctx.font="bold 20px system-ui";ctx.fillText("KNIVES "+state.remaining,22,42);ctx.fillStyle="#f5d08a";ctx.font="16px system-ui";ctx.fillText("LEVEL "+(Math.floor(state.score/8)+1),22,70);
}
function drawKnifeShape(x,y){ctx.save();ctx.translate(x,y);ctx.fillStyle="#c6d6de";ctx.beginPath();ctx.moveTo(0,-36);ctx.lineTo(7,8);ctx.lineTo(0,16);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.fillStyle="#a86b45";ctx.fillRect(-5,12,10,28);ctx.fillStyle="#e6c49a";ctx.fillRect(-7,17,14,4);ctx.restore()}
function drawFruit(){
 bg("#101d2b","#182c37");for(let i=0;i<5;i++){ctx.fillStyle="#ffffff08";ctx.beginPath();ctx.arc(i*125+30,120+i%2*110,65,0,Math.PI*2);ctx.fill()}
 for(const f of state.fruits){if(f.sliced)continue;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot);if(f.bomb){circle(0,0,f.r,"#18212a");ctx.strokeStyle="#d3b58b";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,-f.r);ctx.quadraticCurveTo(18,-f.r-18,25,-f.r-25);ctx.stroke();circle(27,-f.r-26,4,"#ffca6b")}else{const colors=["#f34f56","#ff9c34","#e8c542","#65c96e","#b66be5"],g=ctx.createRadialGradient(-9,-11,2,0,0,f.r);g.addColorStop(0,"#fff7d7");g.addColorStop(.35,colors[f.kind]);g.addColorStop(1,"#7b344d");circle(0,0,f.r,g);ctx.fillStyle="#478d4e";ctx.beginPath();ctx.ellipse(5,-f.r+2,10,5,-.4,0,Math.PI*2);ctx.fill()}ctx.restore()}
 for(const p of state.particles){ctx.globalAlpha=clamp(p.life,0,1);circle(p.x,p.y,p.r,"#ffd36c")}ctx.globalAlpha=1;
 if(swipe.length>1){ctx.strokeStyle="#d8fff2";ctx.lineWidth=8;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(swipe[0].x,swipe[0].y);for(const p of swipe.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke()}
 ctx.fillStyle="#fff";ctx.font="bold 21px system-ui";ctx.fillText("SCORE "+state.score,18,40);ctx.fillStyle="#ff8a9a";ctx.fillText("♥ "+state.lives,380,40);
}
function sliceFruit(a,b){
 for(const f of state.fruits){if(f.sliced)continue;if(lineDistance({x:f.x,y:f.y},a,b)<f.r+7){f.sliced=true;if(f.bomb){gameSound("fail");spawnFx(f.x,f.y,30);finish(false,"انفجرت القنبلة! نتيجتك "+state.score+".");return}else{state.score+=3;gameSound("capture");spawnFx(f.x,f.y,18);for(let i=0;i<18;i++)state.particles.push({x:f.x,y:f.y,vx:rnd(-180,180),vy:rnd(-210,80),life:1,r:rnd(3,7)});status("رائع! "+state.score+" نقطة.");if(state.score>=30)finish(true,"🏆 حققت 30 نقطة!");}}}
 state.fruits=state.fruits.filter(f=>!f.sliced);
}
window.DictatorActionGames={supports:m=>["badland","hook","cutrope","geometry","doodle","paperio","knifehit","fruitslice"].includes(m),start,reset,stop};
})();