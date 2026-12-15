const tg=window.Telegram?.WebApp;
const $=id=>document.getElementById(id);
let initData="",user=null,game=null,shareUrl="",botUsername="Dictator6bot";
const ladders={3:22,8:30,20:41,28:55,36:57,50:68,71:92,80:99},snakes={27:5,40:18,54:34,66:45,89:53,95:72,99:41};
function notice(message){const n=$("notice");n.textContent=message;n.classList.add("show");setTimeout(()=>n.classList.remove("show"),2600)}
async function api(path){const response=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData,...(arguments[1]||{})})});const data=await response.json();if(!response.ok||data.error)throw new Error(data.error||"تعذر الاتصال بالخادم.");return data}
function showGame(){ $("welcome").classList.add("hidden");$("game-panel").classList.remove("hidden");render()}
function render(){if(!game)return;const board=$("board");board.innerHTML="";const bySquare={};game.positions.forEach((pos,i)=>{if(pos>0)(bySquare[pos]||=[]).push(game.players[i])});
for(let row=0;row<10;row++){for(let col=0;col<10;col++){const band=9-row,square=band*10+(band%2===0?col+1:10-col),cell=document.createElement("div");cell.className="cell"+(ladders[square]?" ladder":"")+(snakes[square]?" snake":"")+(square===1?" start":"")+(square===100?" finish":"");cell.textContent=square+(ladders[square]?" ↗":snakes[square]?" ↘":"");const tokens=bySquare[square]||[];if(tokens.length){const layer=document.createElement("span");layer.className="tokens";tokens.forEach(p=>{const dot=document.createElement("i");dot.className="token";dot.style.background=p.color;layer.append(dot)});cell.append(layer)}board.append(cell)}}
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
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("class","board-overlay");
 const point=n=>{const band=Math.floor((n-1)/10),offset=(n-1)%10;return {x:(band%2===0?offset:9-offset)*10+5,y:(9-band)*10+5}};
 const path=(a,b,color,width)=>{const p=point(a),q=point(b),el=document.createElementNS(ns,"path");el.setAttribute("d","M "+p.x+" "+p.y+" Q "+((p.x+q.x)/2+((a+b)%2?5:-5))+" "+((p.y+q.y)/2)+" "+q.x+" "+q.y);el.setAttribute("stroke",color);el.setAttribute("stroke-width",width);el.setAttribute("fill","none");el.setAttribute("stroke-linecap","round");svg.append(el)};
 Object.entries(ladders).forEach(([a,b])=>{const p=point(+a),q=point(b),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1,ox=dy/len*1.6,oy=-dx/len*1.6;path(+a,b,"#86efac",1.4);for(let t=.2;t<.9;t+=.2){const x=p.x+dx*t,y=p.y+dy*t,el=document.createElementNS(ns,"path");el.setAttribute("d","M "+(x-ox)+" "+(y-oy)+" L "+(x+ox)+" "+(y+oy));el.setAttribute("stroke","#bbf7d0");el.setAttribute("stroke-width","1");svg.append(el)}});
 Object.entries(snakes).forEach(([a,b])=>{path(+a,b,"#fb7185",2.3);const p=point(+a),head=document.createElementNS(ns,"circle");head.setAttribute("cx",p.x);head.setAttribute("cy",p.y);head.setAttribute("r","2.1");head.setAttribute("fill","#fda4af");head.setAttribute("stroke","#4c0519");head.setAttribute("stroke-width",".7");svg.append(head)});
 board.append(svg);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function refresh(){const data=await api("/api/games/"+game.id);game=data.game;render()}
async function init(){if(!tg){notice("افتح Mini App من داخل بوت الديكتاتور على تيليجرام.");return}tg.ready();tg.expand();initData=tg.initData;try{const data=await api("/api/session");user=data.user;botUsername=data.botUsername||botUsername;const room=new URLSearchParams(location.search).get("room")||"";const start=tg.initDataUnsafe?.start_param||"";if(room||start.startsWith("room_")){const id=room||start.slice(5);const result=await api("/api/games/"+id+"/join");game=result.game;await refresh();showGame()}else{$("welcome").classList.remove("hidden")}}catch(e){notice(e.message)}}
async function createSnakesRoom(){try{game=(await api("/api/games")).game;shareUrl="https://t.me/"+botUsername+"?start=room_"+game.id;showGame();notice("تم إنشاء الغرفة. شارك الرابط لدعوة اللاعبين.")}catch(e){notice(e.message)}};
$("join-game").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/join")).game;render()}catch(e){notice(e.message)}};
$("start-game").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/start")).game;render()}catch(e){notice(e.message)}};
async function animateRoll(next){
 const previous=game,playerIndex=next.players.findIndex(p=>p.id===next.lastRoll?.playerId),roll=next.lastRoll;
 if(!previous||playerIndex<0||!roll||roll.from===roll.to){game=next;render();return}
 const step=async square=>{const frame={...next,players:next.players,positions:[...next.positions]};frame.positions[playerIndex]=square;game=frame;render();await new Promise(resolve=>setTimeout(resolve,115))};
 const landing=roll.transition?roll.transition.from:roll.to;
 for(let n=roll.from+1;n<=landing;n++)await step(n);
 if(roll.transition){await new Promise(resolve=>setTimeout(resolve,220));const dir=roll.transition.to>roll.transition.from?1:-1;for(let n=roll.transition.from+dir;dir>0?n<=roll.transition.to:n>=roll.transition.to;n+=dir)await step(n)}
 game=next;render();
}
$("roll").onclick=async()=>{try{const next=(await api("/api/games/"+game.id+"/roll")).game;await animateRoll(next)}catch(e){notice(e.message)}};
$("share").onclick=()=>{const url=shareUrl||("https://t.me/share/url?url="+encodeURIComponent("https://t.me/"+botUsername+"?start=room_"+game.id));if(tg.openTelegramLink)tg.openTelegramLink(url);else navigator.clipboard?.writeText(url).then(()=>notice("تم نسخ رابط الغرفة."))};
$("back").onclick=()=>{$("game-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};
let xoCells=Array(9).fill(""),xoOver=false;
function showLocalXo(){ $("welcome").classList.add("hidden");$("game-panel").classList.add("hidden");$("local-panel").classList.remove("hidden");resetXo(); }
function resetXo(){xoCells=Array(9).fill("");xoOver=false;$("local-status").textContent="دورك الآن — أنت X." ;renderXo();}
function renderXo(){const board=$("local-board");board.innerHTML="";xoCells.forEach((mark,index)=>{const cell=document.createElement("button");cell.className="xo-cell "+(mark==="O"?"o":"");cell.textContent=mark;cell.disabled=!!mark||xoOver;cell.setAttribute("aria-label","مربع "+(index+1));cell.onclick=()=>playXo(index);board.append(cell)});}
const xoLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function xoWinner(board){for(const line of xoLines){const [a,b,c]=line;if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a]}return board.every(Boolean)?"draw":null;}
function minimax(board,turn){const result=xoWinner(board);if(result==="O")return {score:10};if(result==="X")return {score:-10};if(result==="draw")return {score:0};let best={score:turn==="O"?-Infinity:Infinity,index:-1};for(let i=0;i<9;i++){if(board[i])continue;board[i]=turn;const score=minimax(board,turn==="O"?"X":"O").score;board[i]="";if((turn==="O"&&score>best.score)||(turn==="X"&&score<best.score))best={score,index:i};}return best;}
function finishXo(result){xoOver=true;$("local-status").textContent=result==="X"?"أحسنت! فزت على الكمبيوتر 🙂":result==="O"?"الكمبيوتر فاز هذه الجولة. جرّب مرة أخرى 😏":"تعادل! مباراة متكافئة.";renderXo();}
function playXo(index){if(xoCells[index]||xoOver)return;xoCells[index]="X";let result=xoWinner(xoCells);if(result){finishXo(result);return;}const move=minimax(xoCells,"O").index;if(move>=0)xoCells[move]="O";result=xoWinner(xoCells);if(result)finishXo(result);else{$("local-status").textContent="دورك الآن — أنت X.";renderXo();}}
$("local-reset").onclick=resetXo;
$("local-back").onclick=()=>{$("local-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};

document.querySelectorAll("[data-game]").forEach(card=>card.addEventListener("click",()=>{
 const selected=card.dataset.game;
 if(selected==="xo"){showLocalXo();return}
 if(selected==="snakes"){createSnakesRoom();return}
 if(["fishing","archery","bowling","runner","racing","fruit"].includes(selected)){window.openArcade?.(selected);return;}
 notice("اللعبة دي ضمن خطة التطوير، ولسه مش متاحة للتجربة.");
}));
init();setInterval(()=>{if(game&&game.status!=="finished")refresh().catch(()=>{})},3500);
