const tg=window.Telegram?.WebApp;
const $=id=>document.getElementById(id);
let initData="",user=null,game=null,shareUrl="";
const ladders={3:22,8:30,20:41,28:55,36:57,50:68,71:92,80:99},snakes={27:5,40:18,54:34,66:45,89:53,95:72,99:41};
function notice(message){const n=$("notice");n.textContent=message;n.classList.add("show");setTimeout(()=>n.classList.remove("show"),2600)}
async function api(path){const response=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData,...(arguments[1]||{})})});const data=await response.json();if(!response.ok||data.error)throw new Error(data.error||"تعذر الاتصال بالخادم.");return data}
function showGame(){ $("welcome").classList.add("hidden");$("game-panel").classList.remove("hidden");render()}
function render(){if(!game)return;const board=$("board");board.innerHTML="";const bySquare={};game.positions.forEach((pos,i)=>{if(pos>0)(bySquare[pos]||=[]).push(game.players[i])});
for(let row=0;row<10;row++){for(let col=0;col<10;col++){const band=9-row,square=band*10+(band%2===0?col+1:10-col),cell=document.createElement("div");cell.className="cell"+(ladders[square]?" ladder":"")+(snakes[square]?" snake":"")+(square===1?" start":"")+(square===100?" finish":"");cell.textContent=square+(ladders[square]?" ↗":snakes[square]?" ↘":"");const tokens=bySquare[square]||[];if(tokens.length){const layer=document.createElement("span");layer.className="tokens";tokens.forEach(p=>{const dot=document.createElement("i");dot.className="token";dot.style.background=p.color;layer.append(dot)});cell.append(layer)}board.append(cell)}}
$("players").innerHTML=game.players.map((p,i)=>'<span class="player" style="border-color:'+p.color+'">'+(i===game.turn&&game.status==="active"?"● ":"")+escapeHtml(p.name)+" · "+game.positions[i]+"</span>").join("");
$("game-state").textContent=game.status==="lobby"?"غرفة انتظار":game.status==="finished"?"انتهت المباراة":"مباراة مباشرة";
const last=game.lastRoll?game.lastRoll.roll+" — "+(game.lastRoll.transition?(game.lastRoll.transition.type==="ladder"?"صعد السلم إلى ":"نزل مع الثعبان إلى ")+game.lastRoll.transition.to:game.lastRoll.overshoot?"لم يتحرك، تحتاج رقمًا مضبوطًا":"تحرك إلى "+game.lastRoll.to):"ابدأ المباراة بعد انضمام لاعب آخر.";
$("game-status").textContent=game.status==="finished"?"🏆 الفائز: "+(game.players.find(p=>p.id===game.winner)?.name||""):last;
$("join-game").classList.toggle("hidden",game.status!=="lobby"||game.players.some(p=>p.id===user.id));
$("start-game").classList.toggle("hidden",game.status!=="lobby"||game.hostId!==user.id);
$("roll").classList.toggle("hidden",game.status!=="active"||game.players[game.turn]?.id!==user.id);
$("share").classList.toggle("hidden",!game.id);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function refresh(){const data=await api("/api/games/"+game.id);game=data.game;render()}
async function init(){if(!tg){notice("افتح Mini App من داخل بوت الديكتاتور على تيليجرام.");return}tg.ready();tg.expand();initData=tg.initData;try{const data=await api("/api/session");user=data.user;const start=tg.initDataUnsafe?.start_param||"";if(start.startsWith("room_")){const id=start.slice(5);const result=await api("/api/games/"+id+"/join");game=result.game;await refresh();showGame()}else{$("welcome").classList.remove("hidden")}}catch(e){notice(e.message)}}
$("new-game").onclick=async()=>{try{game=(await api("/api/games")).game;shareUrl="https://t.me/"+(tg.initDataUnsafe?.bot?.username||"Dictator6bot")+"?startapp=room_"+game.id;showGame();notice("تم إنشاء الغرفة. شارك الرابط لدعوة اللاعبين.")}catch(e){notice(e.message)}};
$("join-game").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/join")).game;render()}catch(e){notice(e.message)}};
$("start-game").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/start")).game;render()}catch(e){notice(e.message)}};
$("roll").onclick=async()=>{try{game=(await api("/api/games/"+game.id+"/roll")).game;render()}catch(e){notice(e.message)}};
$("share").onclick=()=>{const url=shareUrl||("https://t.me/share/url?url="+encodeURIComponent("https://t.me/"+(tg.initDataUnsafe?.bot?.username||"Dictator6bot")+"?startapp=room_"+game.id));if(tg.openTelegramLink)tg.openTelegramLink(url);else navigator.clipboard?.writeText(url).then(()=>notice("تم نسخ رابط الغرفة."))};
$("back").onclick=()=>{$("game-panel").classList.add("hidden");$("welcome").classList.remove("hidden")};
init();
