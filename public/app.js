const tg=window.Telegram?.WebApp;
const $=id=>document.getElementById(id);
let initData="",user=null,game=null,shareUrl="",botUsername="Dictator6bot",isAnimating=false,rollPending=false;
const ladders={3:22,8:30,20:41,28:55,36:57,50:68,71:92,80:99},snakes={27:5,40:18,54:34,66:45,89:53,95:72,99:41};
function notice(message){const n=$("notice");n.textContent=message;n.classList.add("show");setTimeout(()=>n.classList.remove("show"),2600)}
async function api(path){const response=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData,...(arguments[1]||{})})});const data=await response.json();if(!response.ok||data.error)throw new Error(data.error||"تعذر الاتصال بالخادم.");return data}
function showGame(){ $("welcome").classList.add("hidden");$("game-panel").classList.remove("hidden");render()}
function render(){if(!game)return;const board=$("board");board.innerHTML="";
for(let row=0;row<10;row++){for(let col=0;col<10;col++){const band=9-row,square=band*10+(band%2===0?col+1:10-col),cell=document.createElement("div");cell.className="cell"+(ladders[square]?" ladder":"")+(snakes[square]?" snake":"")+(square===1?" start":"")+(square===100?" finish":"");cell.textContent=square;board.append(cell)}}
drawRoutes(board);
$("players").innerHTML=game.players.map((p,i)=>'<span class="player" style="border-color:'+p.color+'">'+(i===game.turn&&game.status==="active"?"● ":"")+escapeHtml(p.name)+" · "+game.positions[i]+"</span>").join("");
$("game-state").textContent=game.status==="lobby"?"غرفة انتظار":game.status==="finished"?"انتهت المباراة":"مباراة مباشرة";
const last=game.lastRoll?game.lastRoll.roll+" — "+(game.lastRoll.transition?(game.lastRoll.transition.type==="ladder"?"صعد السلم إلى ":"نزل مع الثعبان إلى ")+game.lastRoll.transition.to:game.lastRoll.overshoot?"لم يتحرك، تحتاج رقمًا مضبوطًا":"تحرك إلى "+game.lastRoll.to):"ابدأ المباراة بعد انضمام لاعب آخر.";
$("game-status").textContent=game.status==="finished"?"🏆 الفائز: "+(game.players.find(p=>p.id===game.winner)?.name||""):last;
$("join-game").classList.toggle("hidden",game.status!=="lobby"||game.players.some(p=>p.id===user.id));
$("start-game").classList.toggle("hidden",game.status!=="lobby"||game.hostId!==user.id);
$("roll").classList.toggle("hidden",game.status!=="active"||game.players[game.turn]?.id!==user.id);
$("share").classList.toggle("hidden",!game.id);
}
function drawRoutes(board){
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("class","board-overlay");svg.setAttribute("aria-hidden","true");
 const point=n=>{const band=Math.floor((n-1)/10),offset=(n-1)%10;return{x:(band%2===0?offset:9-offset)*10+5,y:(9-band)*10+5}};
 const path=(d,color,width,opacity=1)=>{const el=document.createElementNS(ns,"path");el.setAttribute("d",d);el.setAttribute("fill","none");el.setAttribute("stroke",color);el.setAttribute("stroke-width",width);el.setAttribute("stroke-linecap","round");el.setAttribute("stroke-linejoin","round");el.setAttribute("opacity",opacity);svg.append(el)};
 Object.entries(ladders).forEach(([from,to])=>{
  const p=point(+from),q=point(to),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1,nx=-dy/len*1.15,ny=dx/len*1.15;
  path("M "+(p.x+nx)+" "+(p.y+ny)+" L "+(q.x+nx)+" "+(q.y+ny),"#b9f1d5",.9,.95);
  path("M "+(p.x-nx)+" "+(p.y-ny)+" L "+(q.x-nx)+" "+(q.y-ny),"#b9f1d5",.9,.95);
  for(let t=.13;t<.95;t+=.14){const x=p.x+dx*t,y=p.y+dy*t;path("M "+(x-nx)+" "+(y-ny)+" L "+(x+nx)+" "+(y+ny),"#e0ffe9",.75,.9)}
 });
 Object.entries(snakes).forEach(([from,to])=>{
  const p=point(+from),q=point(to),bend=((+from+to)%2?1:-1)*4.2;
  const cx=(p.x+q.x)/2+bend,cy=(p.y+q.y)/2-bend*.65;
  path("M "+p.x+" "+p.y+" Q "+cx+" "+cy+" "+q.x+" "+q.y,"#2a171d",3.2,.7);
  path("M "+p.x+" "+p.y+" Q "+cx+" "+cy+" "+q.x+" "+q.y,"#f08b78",2.1,.98);
  const head=document.createElementNS(ns,"circle");head.setAttribute("cx",p.x);head.setAttribute("cy",p.y);head.setAttribute("r","2.15");head.setAttribute("fill","#f6a28d");head.setAttribute("stroke","#512b2d");head.setAttribute("stroke-width",".7");svg.append(head);
  [-.55,.55].forEach(offset=>{const eye=document.createElementNS(ns,"circle");eye.setAttribute("cx",p.x+offset);eye.setAttribute("cy",p.y-.35);eye.setAttribute("r",".24");eye.setAttribute("fill","#311a20");svg.append(eye)});
 });
 const occupied={};
 game.positions.forEach((square,index)=>{
  if(square<=0)return;
  const p=point(square),slot=occupied[square]||0;occupied[square]=slot+1;
  const offsets=[[0,0],[-1.7,-1.5],[1.7,-1.5],[0,1.8]],offset=offsets[slot]||[0,0],color=game.players[index]?.color||["#22c55e","#ef4444","#3b82f6","#eab308"][index];
  const shadow=document.createElementNS(ns,"circle");shadow.setAttribute("cx",p.x+offset[0]);shadow.setAttribute("cy",p.y+offset[1]);shadow.setAttribute("r","2.9");shadow.setAttribute("fill","#07111b");svg.append(shadow);
  const token=document.createElementNS(ns,"circle");token.setAttribute("cx",p.x+offset[0]);token.setAttribute("cy",p.y+offset[1]);token.setAttribute("r","2.25");token.setAttribute("fill",color);token.setAttribute("stroke","#f6fbff");token.setAttribute("stroke-width",".55");svg.append(token);
 });
 board.append(svg);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function refresh(){if(isAnimating||rollPending)return;const data=await api("/api/games/"+game.id);game=data.game;render()}
async function init(){if(!tg){notice("افتح Mini App من داخل بوت الديكتاتور على تيليجرام.");return}tg.ready();tg.expand();initData=tg.initData;try{const data=await api("/api/session");user=data.user;botUsername=data.botUsername||botUsername;const room=new URLSearchParams(location.search).get("room")||"";const start=tg.initDataUnsafe?.start_param||"";if(room||start.startsWith("room_")){const id=room||start.slice(5);const result=await api("/api/games/"+id+"/join");game=result.game;await refresh();showGame()}else{$("welcome").classList.remove("hidden")}}catch(e){notice(e.message)}}
async function createSnakesRoom(){try{game=(await api("/api/games")).game;shareUrl="https://t.me/"+botUsername+"?start=room_"+game.id;showGame();notice("تم إنشاء الغرفة. شارك الرابط لدعوة اللاعبين.")}catch(e){notice(e.message)}};
$("join-game").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/join")).game;render()}catch(e){notice(e.message)}};
$("start-game").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/start")).game;render()}catch(e){notice(e.message)}};
async function animateRoll(next){
 const roll=next.lastRoll,playerIndex=next.players.findIndex(p=>p.id===roll?.playerId);
 if(playerIndex<0||!roll||roll.from===roll.to){game=next;render();return}
 isAnimating=true;render();
 const step=async square=>{const frame={...next,positions:[...next.positions]};frame.positions[playerIndex]=square;game=frame;render();await new Promise(resolve=>setTimeout(resolve,88))};
 try{
  const landing=roll.transition?roll.transition.from:roll.to;
  for(let n=roll.from+1;n<=landing;n++)await step(n);
  if(roll.transition){await new Promise(resolve=>setTimeout(resolve,180));const dir=roll.transition.to>roll.transition.from?1:-1;for(let n=roll.transition.from+dir;dir>0?n<=roll.transition.to:n>=roll.transition.to;n+=dir)await step(n)}
 }finally{game=next;isAnimating=false;render()}
}
$("roll").onclick=async()=>{try{const next=(await api("/api/games/"+game.id+"/roll")).game;await animateRoll(next)}catch(e){notice(e.message)}};
$("share").onclick=()=>{const url=shareUrl||("https://t.me/share/url?url="+encodeURIComponent("https://t.me/"+botUsername+"?start=room_"+game.id));if(tg.openTelegramLink)tg.openTelegramLink(url);else navigator.clipboard?.writeText(url).then(()=>notice("تم نسخ رابط الغرفة."))};
const backToLibrary=()=>{$("game-panel").classList.add("hidden");$("local-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};
$("back").onclick=backToLibrary;$("back-home").onclick=backToLibrary;
let xoCells=Array(9).fill(""),xoOver=false,xoThinking=false,xoTurn=0,xoScores={human:0,cpu:0,draw:0};
function showLocalXo(){$("welcome").classList.add("hidden");$("game-panel").classList.add("hidden");$("local-panel").classList.remove("hidden");resetXo()}
function updateXoScore(){$("xo-human-score").textContent=xoScores.human;$("xo-cpu-score").textContent=xoScores.cpu}
function resetXo(){xoTurn++;xoCells=Array(9).fill("");xoOver=false;xoThinking=false;$("local-status").textContent="دورك الآن — أنت X." ;updateXoScore();renderXo()}
function renderXo(){const board=$("local-board");board.innerHTML="";xoCells.forEach((mark,index)=>{const cell=document.createElement("button");cell.className="xo-cell "+(mark==="O"?"o":"");cell.textContent=mark;cell.disabled=!!mark||xoOver||xoThinking;cell.setAttribute("aria-label","مربع "+(index+1)+(mark?" — "+mark:" — فارغ"));cell.onclick=()=>playXo(index);board.append(cell)})}
const xoLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function xoWinner(board){for(const line of xoLines){const[a,b,c]=line;if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a]}return board.every(Boolean)?"draw":null}
function minimax(board,turn,depth=0){const result=xoWinner(board);if(result==="O")return{score:10-depth};if(result==="X")return{score:-10+depth};if(result==="draw")return{score:0};let best={score:turn==="O"?-Infinity:Infinity,index:-1};for(let i=0;i<9;i++){if(board[i])continue;board[i]=turn;const score=minimax(board,turn==="O"?"X":"O",depth+1).score;board[i]="";if((turn==="O"&&score>best.score)||(turn==="X"&&score<best.score))best={score,index:i}}return best}
function finishXo(result){if(xoOver)return;xoOver=true;if(result==="X"){xoScores.human++;$("local-status").textContent="أحسنت! فزت بالجولة 🙂"}else if(result==="O"){xoScores.cpu++;$("local-status").textContent="الكمبيوتر فاز هذه المرة. حاول مجددًا."}else{xoScores.draw++;$("local-status").textContent="تعادل! مباراة متكافئة."}updateXoScore();renderXo()}
function playXo(index){if(xoCells[index]||xoOver||xoThinking)return;xoCells[index]="X";let result=xoWinner(xoCells);if(result){finishXo(result);return}xoThinking=true;$("local-status").textContent="الكمبيوتر يفكر…";renderXo();const turn=xoTurn;setTimeout(()=>{if(turn!==xoTurn||xoOver)return;const move=minimax(xoCells,"O").index;if(move>=0)xoCells[move]="O";result=xoWinner(xoCells);xoThinking=false;if(result)finishXo(result);else{$("local-status").textContent="دورك الآن — أنت X.";renderXo()}},360)}
$("local-reset").onclick=resetXo;
const backFromXo=()=>{$("local-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};
$("local-back").onclick=backFromXo;$("local-back-home").onclick=backFromXo;


let arcadeMode="",memoryDeck=[],memoryOpen=[],memoryMatched=0,memoryLock=false,connectBoard=Array(42).fill(""),connectTurn="P",connectOver=false;
let waterTubes=[],waterSelected=-1,penaltyRound=0,penaltyHuman=0,penaltyCpu=0,penaltyPhase="shoot",airFrame=0,airState=null;
const memoryFaces=["🌙","⭐","⚡","💎","🔥","🍀","🎯","🧩","🎵","🪐","🦊","🐼"];
function openArcade(mode){
 arcadeMode=mode; $("welcome").classList.add("hidden");$("game-panel").classList.add("hidden");$("local-panel").classList.add("hidden");$("arcade-panel").classList.remove("hidden");
 $("arcade-title").textContent=({memory:"لعبة الذاكرة",connect4:"أربعة على التوالي",watersort:"ترتيب السوائل",penalty:"ضربات الجزاء",airhockey:"هوكي الطاولة"})[mode]||"لعبة جديدة";resetArcade();
}
function resetArcade(){
 if(airFrame)cancelAnimationFrame(airFrame);airFrame=0;airState=null;
 memoryOpen=[];memoryMatched=0;memoryLock=false;connectBoard=Array(42).fill("");connectTurn="P";connectOver=false;waterSelected=-1;penaltyRound=0;penaltyHuman=0;penaltyCpu=0;penaltyPhase="shoot";

 $("arcade-status").textContent=({memory:"اكشف البطاقات وطابق الأزواج الـ12.",connect4:"أوصل أربعة أقراص متتالية قبل الكمبيوتر.",watersort:"رتّب السوائل في الأنابيب.",penalty:"اختر اتجاه التسديدة وسجّل في مرمى الحارس.",airhockey:"اسحب مضربك واصطدم بالقرص لتسجل."})[arcadeMode]||"ابدأ اللعب!";
 if(arcadeMode==="memory"){memoryDeck=[...memoryFaces,...memoryFaces].sort(()=>Math.random()-.5).map((face,id)=>({face,id,matched:false}));drawMemory()}
 else if(arcadeMode==="connect4")drawConnect();
 else if(arcadeMode==="watersort")newWaterPuzzle();
 else if(arcadeMode==="penalty")drawPenalty();
 else if(arcadeMode==="airhockey")startAirHockey();
}
function drawMemory(){
 const board=$("arcade-board");board.className="arcade-board memory-board";board.innerHTML="";
 memoryDeck.forEach((card,index)=>{const b=document.createElement("button");b.type="button";b.className="memory-card"+(card.matched?" matched":"")+(memoryOpen.includes(index)?" revealed":"");b.textContent=card.matched||memoryOpen.includes(index)?card.face:"?";b.disabled=card.matched||memoryLock||memoryOpen.includes(index);b.setAttribute("aria-label",card.matched||memoryOpen.includes(index)?card.face:"بطاقة مخفية");b.onclick=()=>flipMemory(index);board.append(b)});
}
function flipMemory(index){
 if(memoryLock||memoryDeck[index].matched||memoryOpen.includes(index))return;
 memoryOpen.push(index);drawMemory();
 if(memoryOpen.length===2){const [a,b]=memoryOpen;if(memoryDeck[a].face===memoryDeck[b].face){memoryDeck[a].matched=memoryDeck[b].matched=true;memoryMatched+=1;memoryOpen=[];drawMemory();if(memoryMatched===12)$("arcade-status").textContent="ممتاز! أكملت كل الأزواج 🎉"}
 else{memoryLock=true;$("arcade-status").textContent="مش متطابقين — حاول تفتكر مكانهم.";setTimeout(()=>{memoryOpen=[];memoryLock=false;drawMemory()},850)}}
}
function connectWinner(mark){
 const dirs=[[1,0],[0,1],[1,1],[1,-1]];
 for(let r=0;r<6;r++)for(let c=0;c<7;c++){const i=r*7+c;if(connectBoard[i]!==mark)continue;for(const[dr,dc]of dirs){let n=1;for(let k=1;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=6||cc<0||cc>=7||connectBoard[rr*7+cc]!==mark)break;n++}if(n>=4)return true}}
 return false;
}
function connectDrop(col,mark){
 for(let row=5;row>=0;row--){const i=row*7+col;if(!connectBoard[i]){connectBoard[i]=mark;return i}}return -1;
}
function drawConnect(){
 const board=$("arcade-board");board.className="arcade-board connect-board";board.innerHTML="";
 for(let r=0;r<6;r++)for(let c=0;c<7;c++){const b=document.createElement("button");b.type="button";b.className="connect-cell "+(connectBoard[r*7+c]==="P"?"player-disc":connectBoard[r*7+c]==="C"?"cpu-disc":"");b.disabled=connectOver||!!connectBoard[c]&&r===0;b.setAttribute("aria-label","العمود "+(c+1));b.onclick=()=>playConnect(c);board.append(b)}
}
function playConnect(col){
 if(connectOver||connectBoard[col])return;
 connectDrop(col,"P");if(connectWinner("P")){connectOver=true;$("arcade-status").textContent="فزت! أربعة على التوالي 🎉";drawConnect();return}
 if(connectBoard.every(Boolean)){connectOver=true;$("arcade-status").textContent="تعادل!";drawConnect();return}
 const winMove=connectFindMove("C"),blockMove=connectFindMove("P"),move=winMove>=0?winMove:blockMove>=0?blockMove:connectAvailable()[Math.floor(Math.random()*connectAvailable().length)];
 if(move!==undefined&&move>=0)connectDrop(move,"C");
 if(connectWinner("C")){connectOver=true;$("arcade-status").textContent="الكمبيوتر فاز هذه الجولة."}
 else if(connectBoard.every(Boolean)){connectOver=true;$("arcade-status").textContent="تعادل!"}
 else $("arcade-status").textContent="دورك — اختر عمودًا.";
 drawConnect();
}
function connectAvailable(){return Array.from({length:7},(_,i)=>i).filter(c=>!connectBoard[c])}
function connectFindMove(mark){
 for(const c of connectAvailable()){const copy=[...connectBoard];for(let r=5;r>=0;r--){const i=r*7+c;if(!copy[i]){copy[i]=mark;break}}const old=connectBoard;connectBoard=copy;const wins=connectWinner(mark);connectBoard=old;if(wins)return c}return -1;
}

function newWaterPuzzle(){
 const colors=["#f15b64","#45b7e8","#f3c64e"],balls=colors.flatMap(c=>Array(4).fill(c));
 for(let i=balls.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[balls[i],balls[j]]=[balls[j],balls[i]]}
 waterTubes=Array.from({length:5},(_,i)=>i<3?balls.slice(i*4,i*4+4):[]);
 while(waterTubes.slice(0,3).every(t=>t.length===4&&t.every(c=>c===t[0])))waterTubes[0].reverse();
 $("arcade-status").textContent="انقل السائل العلوي إلى أنبوب فارغ أو فوق لون مطابق. رتّب الألوان كلها.";
 drawWater();
}
function drawWater(){
 const board=$("arcade-board");board.className="arcade-board water-board";board.innerHTML="";
 waterTubes.forEach((tube,i)=>{const b=document.createElement("button");b.type="button";b.className="water-tube"+(waterSelected===i?" selected":"");b.setAttribute("aria-label","أنبوب "+(i+1));
 const stack=document.createElement("span");stack.className="water-stack";
 tube.forEach(color=>{const segment=document.createElement("i");segment.style.background=color;stack.append(segment)});b.append(stack);b.onclick=()=>tapWaterTube(i);board.append(b)});
}
function tapWaterTube(i){
 if(waterSelected<0){if(waterTubes[i].length){waterSelected=i;drawWater()}return}
 if(waterSelected===i){waterSelected=-1;drawWater();return}
 const from=waterTubes[waterSelected],to=waterTubes[i],color=from[from.length-1];
 if(to.length<4&&(!to.length||to[to.length-1]===color)){
  let count=0;while(from.length&&from[from.length-1]===color&&to.length<4){to.push(from.pop());count++}
  $("arcade-status").textContent="نقلت "+count+" من وحدات اللون. أكمل ترتيب الأنابيب.";
  waterSelected=-1;drawWater();
  if(waterTubes.every(t=>!t.length||(t.length===4&&t.every(c=>c===t[0]))))$("arcade-status").textContent="أحسنت! رتّبت كل السوائل بنجاح 🎉";
 }else{$("arcade-status").textContent="لا يمكن وضع لون مختلف فوق هذا الأنبوب.";waterSelected=-1;drawWater()}
}
function drawPenalty(){
 const board=$("arcade-board");board.className="arcade-board penalty-board";board.innerHTML="";
 board.innerHTML='<div class="penalty-score"><span>أنت <b id="pen-human">0</b></span><span>الجولة <b id="pen-round">1 / 5</b></span><span>الحارس <b id="pen-cpu">0</b></span></div><div class="penalty-goal"><div class="goal-net"></div><div class="goalkeeper" id="pen-keeper">🧤</div><div class="football">⚽</div></div><p class="penalty-hint" id="pen-hint">اختر مكان التسديدة</p><div class="penalty-directions"><button data-shot="left">يسار ↖</button><button data-shot="center">الوسط ↑</button><button data-shot="right">يمين ↗</button></div>';
 board.querySelectorAll("[data-shot]").forEach(b=>b.onclick=()=>takePenalty(b.dataset.shot));
}
function takePenalty(direction){
 if(penaltyPhase!=="shoot")return;
 penaltyPhase="result";const keeper=["left","center","right"][Math.floor(Math.random()*3)],goal=keeper!==direction;
 if(goal)penaltyHuman++;
 const cpuGoal=Math.random()<.62;if(cpuGoal)penaltyCpu++;
 $("pen-human").textContent=penaltyHuman;$("pen-cpu").textContent=penaltyCpu;
 $("pen-round").textContent=Math.min(5,penaltyRound+1)+" / 5";
 $("pen-keeper").textContent=keeper===direction?"🧤":"🙌";$("pen-keeper").className="goalkeeper dive-"+keeper;$("arcade-board").querySelector(".football").className="football shot-"+direction;
 $("pen-hint").textContent=(goal?"جوووول! ⚽":"الحارس تصدى للتسديدة 🧤")+" · "+(cpuGoal?"الكمبيوتر سجّل":"الكمبيوتر أضاع");
 penaltyRound++;
 if(penaltyRound>=5){penaltyPhase="done";$("pen-hint").textContent+=" — "+(penaltyHuman>penaltyCpu?"فزت بالمباراة! 🏆":penaltyHuman<penaltyCpu?"الكمبيوتر فاز.":"تعادل!");}
 else{setTimeout(()=>{penaltyPhase="shoot";$("pen-keeper").className="goalkeeper";$("pen-keeper").textContent="🧤";$("arcade-board").querySelector(".football").className="football";$("pen-hint").textContent="دورك! اختر اتجاه التسديدة";},1050)}
}
function startAirHockey(){
 const board=$("arcade-board");board.className="arcade-board air-board";board.innerHTML='<canvas id="air-canvas" width="600" height="900" aria-label="ملعب هوكي الطاولة"></canvas><p class="air-help">اسحب مضربك الأزرق واصطدم بالقرص لتسديده نحو مرمى الكمبيوتر.</p>';
 const canvas=$("air-canvas"),ctx=canvas.getContext("2d");
 airState={x:300,y:450,vx:2.8,vy:-3.5,player:{x:300,y:735},cpu:{x:300,y:165},score:0,cpuScore:0,last:performance.now()};
 const pos=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*900/r.height}};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);const p=pos(e);airState.player.x=Math.max(55,Math.min(545,p.x));airState.player.y=Math.max(500,Math.min(835,p.y));};
 canvas.onpointermove=e=>{if(e.buttons&&airState){const p=pos(e);airState.player.x=Math.max(55,Math.min(545,p.x));airState.player.y=Math.max(500,Math.min(835,p.y));}};
 const draw=now=>{
  if(!airState)return;const s=airState,dt=Math.min(2,(now-s.last)/16.67);s.last=now;
  s.cpu.x+=(s.x-s.cpu.x)*.035*dt;s.cpu.y+=(Math.max(85,Math.min(365,s.y-210))-s.cpu.y)*.025*dt;
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.x<30||s.x>570){s.x=Math.max(30,Math.min(570,s.x));s.vx*=-.92}
  if(s.y<22&&s.x>205&&s.x<395){s.score++;s.x=300;s.y=450;s.vx=(Math.random()-.5)*4;s.vy=3.5}
  else if(s.y>878&&s.x>205&&s.x<395){s.cpuScore++;s.x=300;s.y=450;s.vx=(Math.random()-.5)*4;s.vy=-3.5}
  else if(s.y<32||s.y>868)s.vy*=-.9;
  [[s.player,1],[s.cpu,-1]].forEach(([p,side])=>{const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy),min=57;if(d<min){const nx=dx/(d||1),ny=dy/(d||1);s.x=p.x+nx*min;s.y=p.y+ny*min;s.vx=nx*7+(p.x-(side===1?300:s.cpu.x))*.015;s.vy=ny*7+(side===1?-2:2)}});
  ctx.clearRect(0,0,600,900);ctx.fillStyle="#0b5b58";ctx.fillRect(0,0,600,900);ctx.strokeStyle="#b9eee0";ctx.lineWidth=5;ctx.strokeRect(20,20,560,860);ctx.beginPath();ctx.moveTo(20,450);ctx.lineTo(580,450);ctx.stroke();ctx.beginPath();ctx.arc(300,450,85,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#102e3b";ctx.fillRect(205,0,190,25);ctx.fillRect(205,875,190,25);
  const mallet=(p,color)=>{ctx.beginPath();ctx.arc(p.x,p.y,42,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=7;ctx.strokeStyle="#d6fff6";ctx.stroke();ctx.beginPath();ctx.arc(p.x-10,p.y-12,10,0,Math.PI*2);ctx.fillStyle="#ffffff88";ctx.fill()};
  mallet(s.cpu,"#f1ad4d");mallet(s.player,"#35bde8");ctx.beginPath();ctx.arc(s.x,s.y,22,0,Math.PI*2);ctx.fillStyle="#f7f8f5";ctx.fill();ctx.lineWidth=5;ctx.strokeStyle="#1b3440";ctx.stroke();ctx.fillStyle="#fff";ctx.font="bold 38px sans-serif";ctx.textAlign="center";ctx.fillText(s.cpuScore+"  :  "+s.score,300,490);
  if(s.score>=5||s.cpuScore>=5){ctx.fillStyle="#061722dd";ctx.fillRect(35,370,530,150);ctx.fillStyle="#fff";ctx.font="bold 38px sans-serif";ctx.fillText(s.score>=5?"فزت بالمباراة!":"الكمبيوتر فاز",300,455);ctx.font="24px sans-serif";ctx.fillText("اضغط لعبة جديدة لإعادة اللعب",300,495);return}
  airFrame=requestAnimationFrame(draw);
 };
 airFrame=requestAnimationFrame(draw);
}

$("arcade-reset").onclick=resetArcade;
const closeArcade=()=>{if(airFrame)cancelAnimationFrame(airFrame);airFrame=0;airState=null;$("arcade-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};
$("arcade-back").onclick=closeArcade;$("arcade-home").onclick=closeArcade;
document.querySelectorAll("[data-game]").forEach(card=>card.addEventListener("click",()=>{
 const selected=card.dataset.game;
 if(selected==="xo"){showLocalXo();return}
 if(selected==="snakes"){createSnakesRoom();return}
 if(["memory","connect4","watersort","penalty","airhockey"].includes(selected)){openArcade(selected);return}
 notice("اللعبة دي ضمن خطة التطوير، ولسه مش متاحة للتجربة.");
}));
init();setInterval(()=>{if(game&&game.status!=="finished"&&!isAnimating&&!rollPending)refresh().catch(()=>{})},3500);
