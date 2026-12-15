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
$("roll").classList.toggle("hidden",game.status!=="active"||game.players[game.turn]?.id!==user.id);$("roll").disabled=rollPending||isAnimating;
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
$("roll").onclick=async()=>{if(rollPending||isAnimating||!game)return;rollPending=true;render();try{const next=(await api("/api/games/"+game.id+"/roll")).game;await animateRoll(next)}catch(e){notice(e.message)}finally{rollPending=false;render()}};
$("share").onclick=()=>{const invite="https://t.me/"+botUsername+"?start=room_"+game.id;const url="https://t.me/share/url?url="+encodeURIComponent(invite)+"&text="+encodeURIComponent("انضم إلى غرفتي في السلم والثعبان 🎲");if(tg.openTelegramLink)tg.openTelegramLink(url);else navigator.clipboard?.writeText(invite)?.then(()=>notice("تم نسخ رابط الغرفة."))};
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
let waterTubes=[],waterSelected=-1,waterLevel=1,waterMoves=0,waterHistory=[],penaltyRound=0,penaltyHuman=0,penaltyCpu=0,penaltyPhase="shoot",penaltyCpuShot="",airFrame=0,airState=null;
const memoryFaces=["🌙","⭐","⚡","💎","🔥","🍀","🎯","🧩","🎵","🪐","🦊","🐼"];
function openArcade(mode){
 arcadeMode=mode; $("welcome").classList.add("hidden");$("game-panel").classList.add("hidden");$("local-panel").classList.add("hidden");$("arcade-panel").classList.remove("hidden");
 $("arcade-title").textContent=({memory:"لعبة الذاكرة",connect4:"أربعة على التوالي",watersort:"ترتيب السوائل",penalty:"ضربات الجزاء",airhockey:"هوكي الطاولة",chess:"الشطرنج",checkers:"الداما",domino:"الدومينو",uno:"أونو",tug:"شد الحبل",quiz:"تحدي المعلومات",badland:"مغامرة الغابة",hook:"تأرجح الحبل",cutrope:"اقطع الحبل",geometry:"هندسة القفز",doodle:"قفزة دودل",paperio:"احتلال المناطق",knifehit:"رمي السكاكين",fruitslice:"تقطيع الفاكهة"})[mode]||"لعبة جديدة";$("arcade-mode-pill").textContent=({memory:"تحدي فردي",connect4:"ضد الكمبيوتر",watersort:"ألغاز بمراحل",penalty:"لاعبان بالتبادل",airhockey:"ضد الكمبيوتر",chess:"ضد الكمبيوتر",checkers:"ضد الكمبيوتر",domino:"ضد الكمبيوتر",uno:"ضد الكمبيوتر",tug:"ضد الكمبيوتر",quiz:"تحدي فردي",badland:"أركيد 2D",hook:"أركيد 2D",cutrope:"ألغاز فيزيائية",geometry:"أركيد 2D",doodle:"أركيد 2D",paperio:"استراتيجية خفيفة",knifehit:"تحدي مهارة",fruitslice:"أركيد 2D"})[mode]||"لعب سريع";resetArcade();
}
function resetArcade(){
 if(airFrame)cancelAnimationFrame(airFrame);airFrame=0;airState=null;if(window.DictatorPenaltyGame)window.DictatorPenaltyGame.stop();
 memoryOpen=[];memoryMatched=0;memoryLock=false;connectBoard=Array(42).fill("");connectTurn="P";connectOver=false;waterSelected=-1;waterMoves=0;waterHistory=[];penaltyRound=0;penaltyHuman=0;penaltyCpu=0;penaltyPhase="shoot";penaltyCpuShot="";

 $("arcade-status").textContent=({memory:"اكشف البطاقات وطابق الأزواج الـ12.",connect4:"أوصل أربعة أقراص متتالية قبل الكمبيوتر.",watersort:"رتّب السوائل في الأنابيب.",penalty:"لاعبان يتبادلان التسديد والحراسة بالسحب والإفلات؛ أول من يسجل 3 أهداف يفوز.",airhockey:"اسحب مضربك واصطدم بالقرص لتسجل."})[arcadeMode]||"ابدأ اللعب!";
 if(arcadeMode==="memory"){memoryDeck=[...memoryFaces,...memoryFaces].sort(()=>Math.random()-.5).map((face,id)=>({face,id,matched:false}));drawMemory()}
 else if(arcadeMode==="connect4")drawConnect();
 else if(arcadeMode==="watersort")newWaterPuzzle();
 else if(arcadeMode==="penalty"&&window.DictatorPenaltyGame)window.DictatorPenaltyGame.start();
 else if(arcadeMode==="airhockey")startAirHockey();
 else if(window.DictatorExtraGames?.supports(arcadeMode))window.DictatorExtraGames.start(arcadeMode);
 else if(window.DictatorActionGames?.supports(arcadeMode))window.DictatorActionGames.start(arcadeMode);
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
function connectHasWin(board,mark){
 const dirs=[[1,0],[0,1],[1,1],[1,-1]];
 for(let r=0;r<6;r++)for(let c=0;c<7;c++){if(board[r*7+c]!==mark)continue;for(const[dr,dc]of dirs){let n=1;for(let k=1;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=6||cc<0||cc>=7||board[rr*7+cc]!==mark)break;n++}if(n>=4)return true}}
 return false;
}
function connectDropOn(board,col,mark){for(let r=5;r>=0;r--){const i=r*7+col;if(!board[i]){board[i]=mark;return true}}return false}
function connectEvaluate(board){
 let score=0;for(let r=0;r<6;r++)if(board[r*7+3]==="C")score+=5;else if(board[r*7+3]==="P")score-=5;
 const windows=[];for(let r=0;r<6;r++)for(let c=0;c<7;c++){
  if(c<=3)windows.push([0,1,2,3].map(k=>r*7+c+k));
  if(r<=2)windows.push([0,1,2,3].map(k=>(r+k)*7+c));
  if(r<=2&&c<=3)windows.push([0,1,2,3].map(k=>(r+k)*7+c+k));
  if(r>=3&&c<=3)windows.push([0,1,2,3].map(k=>(r-k)*7+c+k));
 }
 for(const w of windows){const vals=w.map(i=>board[i]),cpu=vals.filter(v=>v==="C").length,you=vals.filter(v=>v==="P").length,empty=4-cpu-you;
  if(cpu===4)score+=100000;else if(cpu===3&&empty===1)score+=80;else if(cpu===2&&empty===2)score+=12;
  if(you===4)score-=100000;else if(you===3&&empty===1)score-=95;else if(you===2&&empty===2)score-=10;
 }
 return score;
}
function connectSearch(board,depth,alpha,beta,maximizing){
 if(connectHasWin(board,"C"))return 100000+depth;
 if(connectHasWin(board,"P"))return -100000-depth;
 const available=[3,2,4,1,5,0,6].filter(c=>!board[c]);
 if(!depth||!available.length)return connectEvaluate(board);
 if(maximizing){let value=-Infinity;for(const c of available){const next=board.slice();connectDropOn(next,c,"C");value=Math.max(value,connectSearch(next,depth-1,alpha,beta,false));alpha=Math.max(alpha,value);if(alpha>=beta)break}return value}
 let value=Infinity;for(const c of available){const next=board.slice();connectDropOn(next,c,"P");value=Math.min(value,connectSearch(next,depth-1,alpha,beta,true));beta=Math.min(beta,value);if(alpha>=beta)break}return value;
}
function connectBestMove(){
 const available=[3,2,4,1,5,0,6].filter(c=>!connectBoard[c]);let best=available[0]??-1,bestScore=-Infinity;
 for(const c of available){const next=connectBoard.slice();connectDropOn(next,c,"C");const score=connectSearch(next,4,-Infinity,Infinity,false);if(score>bestScore){bestScore=score;best=c}}
 return best;
}
function connectDrop(col,mark){
 for(let row=5;row>=0;row--){const i=row*7+col;if(!connectBoard[i]){connectBoard[i]=mark;return i}}return -1;
}
function drawConnect(){
 const board=$("arcade-board");board.className="arcade-board connect-board";board.innerHTML="";
 for(let r=0;r<6;r++)for(let c=0;c<7;c++){const b=document.createElement("button");b.type="button";b.className="connect-cell "+(connectBoard[r*7+c]==="P"?"player-disc":connectBoard[r*7+c]==="C"?"cpu-disc":"");b.disabled=connectOver||!!connectBoard[c];b.setAttribute("aria-label","العمود "+(c+1));b.onclick=()=>playConnect(c);board.append(b)}
}
function playConnect(col){
 if(connectOver||connectBoard[col])return;
 connectDrop(col,"P");if(connectWinner("P")){connectOver=true;$("arcade-status").textContent="فزت! أربعة على التوالي 🎉";drawConnect();return}
 if(connectBoard.every(Boolean)){connectOver=true;$("arcade-status").textContent="تعادل!";drawConnect();return}
 const move=connectBestMove();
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
 const palette=["#ff6577","#42bde9","#ffc857","#9b82f4","#54d6a7","#ff9d52","#e879c8"];
 const count=Math.min(7,3+Math.floor((waterLevel-1)/2)),colors=palette.slice(0,count);
 const balls=colors.flatMap(c=>Array(4).fill(c));
 for(let i=balls.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[balls[i],balls[j]]=[balls[j],balls[i]]}
 waterTubes=Array.from({length:count+2},(_,i)=>i<count?balls.slice(i*4,i*4+4):[]);
 waterSelected=-1;waterMoves=0;waterHistory=[];
 if(waterTubes.every(t=>!t.length||(t.length===4&&t.every(c=>c===t[0]))))return newWaterPuzzle();
 $("arcade-status").textContent="المرحلة "+waterLevel+" · "+count+" ألوان · رتّب كل لون في أنبوب مستقل.";
 drawWater();
}
function drawWater(){
 const board=$("arcade-board");board.className="arcade-board water-board";board.innerHTML="";
 const toolbar=document.createElement("div");toolbar.className="water-toolbar";
 toolbar.innerHTML='<span>المرحلة <b>'+waterLevel+'</b> · الحركات <b>'+waterMoves+'</b></span><div><button type="button" id="water-undo" '+(!waterHistory.length?"disabled":"")+'>تراجع</button><button type="button" id="water-hint">تلميح</button></div>';
 board.append(toolbar);
 const tubes=document.createElement("div");tubes.className="water-tubes";
 waterTubes.forEach((tube,i)=>{
  const b=document.createElement("button");b.type="button";b.className="water-tube"+(waterSelected===i?" selected":"")+(tube.length===4&&tube.every(c=>c===tube[0])?" complete":"");
  b.setAttribute("aria-label","أنبوب "+(i+1));
  const stack=document.createElement("span");stack.className="water-stack";
  tube.forEach(color=>{const segment=document.createElement("i");segment.style.background=color;stack.append(segment)});
  b.append(stack);b.onclick=()=>tapWaterTube(i);tubes.append(b);
 });
 board.append(tubes);
 $("water-undo").onclick=undoWater;$("water-hint").onclick=hintWater;
}
function waterSolved(){return waterTubes.every(t=>!t.length||(t.length===4&&t.every(c=>c===t[0])))}
function tapWaterTube(i){
 if(waterSelected<0){if(waterTubes[i].length){waterSelected=i;drawWater()}return}
 if(waterSelected===i){waterSelected=-1;drawWater();return}
 const from=waterTubes[waterSelected],to=waterTubes[i],color=from[from.length-1];
 if(!to.length||to[to.length-1]===color){
  if(to.length<4){
   waterHistory.push(waterTubes.map(t=>t.slice()));
   let count=0;while(from.length&&from[from.length-1]===color&&to.length<4){to.push(from.pop());count++}
   waterMoves++;waterSelected=-1;drawWater();
   $("arcade-status").textContent="نقلت "+count+" وحدات من اللون نفسه.";
   if(waterSolved()){
    $("arcade-status").textContent="ممتاز! أنهيت المرحلة "+waterLevel+" في "+waterMoves+" حركة. 🎉";
    const next=document.createElement("button");next.className="water-next";next.textContent="المرحلة التالية";next.onclick=()=>{waterLevel++;newWaterPuzzle()};$("arcade-board").append(next);
   }
  }else{waterSelected=-1;drawWater()}
 }else{$("arcade-status").textContent="اختَر أنبوبًا فارغًا أو يحمل اللون نفسه.";waterSelected=-1;drawWater()}
}
function undoWater(){if(!waterHistory.length)return;waterTubes=waterHistory.pop().map(t=>t.slice());waterMoves=Math.max(0,waterMoves-1);waterSelected=-1;drawWater();$("arcade-status").textContent="تم التراجع عن آخر حركة."}
function hintWater(){
 for(let a=0;a<waterTubes.length;a++)for(let b=0;b<waterTubes.length;b++){
  if(a===b||!waterTubes[a].length||waterTubes[b].length>=4)continue;
  const color=waterTubes[a].at(-1),dest=waterTubes[b];
  if((!dest.length||dest.at(-1)===color)&&!(waterHistory.length&&waterHistory.at(-1).length===0)){
   waterSelected=a;drawWater();$("arcade-status").textContent="انقل الأنبوب المحدد إلى الأنبوب رقم "+(b+1)+".";
   const target=$("arcade-board").querySelectorAll(".water-tube")[b];target.classList.add("hint-target");return;
  }
 }
 $("arcade-status").textContent="لا توجد حركة متاحة؛ جرّب التراجع.";
}
function drawPenalty(){
 const board=$("arcade-board");board.className="arcade-board penalty-board";board.innerHTML="";
 board.innerHTML='<div class="penalty-score"><span>أهدافك <b id="pen-human">0</b></span><span>الجولة <b id="pen-round">1 / 5</b></span><span>أهداف الخصم <b id="pen-cpu">0</b></span></div><div class="penalty-goal"><div class="goal-net"></div><div class="goalkeeper" id="pen-keeper">🧤</div><div class="football" id="pen-ball">⚽</div></div><p class="penalty-hint" id="pen-hint">دورك في التسديد — اختَر مكان التصويب</p><div class="penalty-directions" id="pen-directions"><button data-shot="left">الزاوية اليسرى ↖</button><button data-shot="center">منتصف المرمى ↑</button><button data-shot="right">الزاوية اليمنى ↗</button></div>';
 board.querySelectorAll("[data-shot]").forEach(b=>b.onclick=()=>takePenalty(b.dataset.shot));
}
function updatePenaltyScore(){
 $("pen-human").textContent=penaltyHuman;$("pen-cpu").textContent=penaltyCpu;
 $("pen-round").textContent=Math.min(5,penaltyRound+1)+" / 5";
}
function takePenalty(direction){
 if(penaltyPhase==="done")return;
 const keeper=$("pen-keeper"),ball=$("pen-ball"),hint=$("pen-hint");
 if(penaltyPhase==="shoot"){
  penaltyPhase="shoot-result";
  const dive=["left","center","right"][Math.floor(Math.random()*3)],goal=dive!==direction;
  if(goal)penaltyHuman++;
  keeper.className="goalkeeper dive-"+dive;ball.className="football shot-"+direction;
  keeper.textContent=goal?"🙌":"🧤";
  hint.textContent=goal?"جوووول! سددت في الجهة العكسية للحارس.":"تصدى الحارس للتسديدة!";
  updatePenaltyScore();
  setTimeout(()=>{
   if(penaltyPhase!=="shoot-result")return;
   penaltyPhase="defend";penaltyCpuShot=["left","center","right"][Math.floor(Math.random()*3)];
   keeper.className="goalkeeper";keeper.textContent="🧤";ball.className="football";
   hint.textContent="الآن احمِ مرماك! توقّع اتجاه تسديدة الكمبيوتر.";
   $("pen-directions").querySelectorAll("button").forEach(b=>b.textContent=({left:"اقفز يسارًا ↖",center:"اثبت في الوسط ↑",right:"اقفز يمينًا ↗"})[b.dataset.shot]);
  },900);
  return;
 }
 if(penaltyPhase==="defend"){
  const saved=direction===penaltyCpuShot;
  if(!saved)penaltyCpu++;
  keeper.className="goalkeeper dive-"+direction;keeper.textContent=saved?"🧤":"😵";
  ball.className="football shot-"+penaltyCpuShot;
  hint.textContent=saved?"تصدي بطولي! أمسكت الكرة.":"هدف للكمبيوتر — خدع الحارس.";
  penaltyRound++;updatePenaltyScore();
  if(penaltyRound>=5){
   penaltyPhase="done";
   setTimeout(()=>{hint.textContent=penaltyHuman>penaltyCpu?"🏆 فزت بركلات الترجيح!":penaltyHuman<penaltyCpu?"الكمبيوتر فاز — حاول مرة أخرى.":"تعادل! جولة متكافئة."; $("pen-directions").querySelectorAll("button").forEach(b=>b.disabled=true)},750);
  }else{
   penaltyPhase="round-wait";
   setTimeout(()=>{
    if(penaltyPhase!=="round-wait")return;
    penaltyPhase="shoot";keeper.className="goalkeeper";keeper.textContent="🧤";ball.className="football";
    hint.textContent="الجولة "+(penaltyRound+1)+" — دورك في التسديد.";
    $("pen-directions").querySelectorAll("button").forEach(b=>{b.disabled=false;b.textContent=({left:"الزاوية اليسرى ↖",center:"منتصف المرمى ↑",right:"الزاوية اليمنى ↗"})[b.dataset.shot]});
   },950);
  }
 }
}
function startAirHockey(){
 const board=$("arcade-board");board.className="arcade-board air-board";board.innerHTML='<canvas id="air-canvas" width="600" height="900" aria-label="ملعب هوكي الطاولة"></canvas><p class="air-help">حرّك المضرب الأزرق بإصبعك. وجّه القرص نحو مرمى الخصم.</p>';
 const canvas=$("air-canvas"),ctx=canvas.getContext("2d");
 airState={x:300,y:450,vx:2.7,vy:3.2,player:{x:300,y:745,px:300,py:745},cpu:{x:300,y:155,px:300,py:155},score:0,cpuScore:0,last:performance.now(),active:true,serve:0};
 const pos=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*900/r.height}};
 const move=e=>{if(!airState)return;const p=pos(e);airState.player.x=Math.max(55,Math.min(545,p.x));airState.player.y=Math.max(490,Math.min(845,p.y));};
 canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);move(e)});
 canvas.addEventListener("pointermove",e=>{if(e.buttons||e.pressure>0)move(e)});
 function serve(towardPlayer){
  const s=airState;s.x=300;s.y=450;s.vx=(Math.random()-.5)*3.2;s.vy=towardPlayer?4.3:-4.3;
 }
 function finishPoint(playerScored){
  const s=airState;if(playerScored)s.score++;else s.cpuScore++;
  s.serve++;if(s.score>=5||s.cpuScore>=5){s.active=false;return}
  serve(s.serve%2===0);
 }
 function draw(now){
  if(!airState)return;const s=airState,dt=Math.min(2.2,Math.max(.5,(now-s.last)/16.667));s.last=now;
  if(s.active){
   s.cpu.px=s.cpu.x;s.cpu.py=s.cpu.y;
   const targetX=Math.max(70,Math.min(530,s.x)),targetY=Math.max(75,Math.min(390,s.y-95));
   const cpuSpeed=(s.y<470?0.075:0.035)*dt;
   s.cpu.x+=(targetX-s.cpu.x)*cpuSpeed;s.cpu.y+=(targetY-s.cpu.y)*cpuSpeed;
   s.player.px=s.player.x;s.player.py=s.player.y;
   s.x+=s.vx*dt;s.y+=s.vy*dt;
   s.vx*=Math.pow(.999,dt);s.vy*=Math.pow(.999,dt);
   if(s.x<42||s.x>558){s.x=Math.max(42,Math.min(558,s.x));s.vx*=-.92}
   const inGoal=s.x>205&&s.x<395;
   if(s.y<18&&inGoal)finishPoint(true);
   else if(s.y>882&&inGoal)finishPoint(false);
   else if(s.y<35||s.y>865)s.vy*=-.9;
   [[s.player,1],[s.cpu,-1]].forEach(([p,side])=>{
    const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy),limit=58;
    if(d>0&&d<limit){
     const nx=dx/d,ny=dy/d,overlap=limit-d;s.x+=nx*overlap;s.y+=ny*overlap;
     const pvx=(p.x-p.px)/dt,pvy=(p.y-p.py)/dt;
     const approach=s.vx*nx+s.vy*ny;
     if(approach<0){s.vx-=2*approach*nx;s.vy-=2*approach*ny}
     s.vx+=pvx*.42;s.vy+=pvy*.42;
     const speed=Math.hypot(s.vx,s.vy),max=13;if(speed>max){s.vx=s.vx/speed*max;s.vy=s.vy/speed*max}
     if(side===1&&s.vy< -2)s.vy-=1.4;
     if(side===-1&&s.vy>2)s.vy+=1.2;
    }
   });
  }
  ctx.clearRect(0,0,600,900);
  const grad=ctx.createLinearGradient(0,0,600,900);grad.addColorStop(0,"#116d67");grad.addColorStop(.5,"#0b514f");grad.addColorStop(1,"#073c49");ctx.fillStyle=grad;ctx.fillRect(0,0,600,900);
  ctx.strokeStyle="#d4fff0aa";ctx.lineWidth=5;ctx.strokeRect(20,20,560,860);
  ctx.strokeStyle="#d4fff088";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(20,450);ctx.lineTo(580,450);ctx.stroke();
  ctx.beginPath();ctx.arc(300,450,86,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="#041e29";ctx.fillRect(205,0,190,28);ctx.fillRect(205,872,190,28);
  const paddle=(p,color)=>{ctx.beginPath();ctx.arc(p.x,p.y,40,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=7;ctx.strokeStyle="#e4fff8";ctx.stroke();ctx.beginPath();ctx.arc(p.x-10,p.y-12,11,0,Math.PI*2);ctx.fillStyle="#ffffff88";ctx.fill()};
  paddle(s.cpu,"#e8a84e");paddle(s.player,"#38bde7");
  ctx.beginPath();ctx.arc(s.x,s.y,19,0,Math.PI*2);ctx.fillStyle="#f8fcff";ctx.fill();ctx.lineWidth=5;ctx.strokeStyle="#1c3942";ctx.stroke();
  ctx.fillStyle="#f7fffc";ctx.font="bold 38px system-ui";ctx.textAlign="center";ctx.fillText(s.cpuScore+"  :  "+s.score,300,490);
  if(!s.active){ctx.fillStyle="#031a22dd";ctx.fillRect(35,360,530,180);ctx.fillStyle="#fff";ctx.font="bold 38px system-ui";ctx.fillText(s.score>s.cpuScore?"فزت بالمباراة!":s.score<s.cpuScore?"الكمبيوتر فاز":"تعادل!",300,445);ctx.font="22px system-ui";ctx.fillText("اضغط لعبة جديدة للعب مرة أخرى",300,490)}
  else airFrame=requestAnimationFrame(draw);
 }
 serve(true);airFrame=requestAnimationFrame(draw);
}
$("arcade-reset").onclick=resetArcade;
const closeArcade=()=>{window.DictatorExtraGames?.stop();window.DictatorActionGames?.stop();if(airFrame)cancelAnimationFrame(airFrame);airFrame=0;airState=null;$("arcade-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};
$("arcade-back").onclick=closeArcade;$("arcade-home").onclick=closeArcade;
document.querySelectorAll("[data-game]").forEach(card=>card.addEventListener("click",()=>{
 const selected=card.dataset.game;
 if(selected==="xo"){showLocalXo();return}
 if(selected==="snakes"){createSnakesRoom();return}
 if(["memory","connect4","watersort","penalty","airhockey","chess","checkers","domino","uno","tug","quiz","badland","hook","cutrope","geometry","doodle","paperio","knifehit","fruitslice"].includes(selected)){openArcade(selected);return}
 notice("اللعبة دي ضمن خطة التطوير، ولسه مش متاحة للتجربة.");
}));
init();setInterval(()=>{if(game&&game.status!=="finished"&&!isAnimating&&!rollPending)refresh().catch(()=>{})},3500);
