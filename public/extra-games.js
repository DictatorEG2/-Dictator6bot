(()=>{
"use strict";
const $=id=>document.getElementById(id);
let mode="",extraEpoch=0,chess=null,checkBoard=[],checkSelected=-1,checkMoves=[],domino=null,uno=null,tug=null,quiz=null,tugTimer=0,unoTimer=0;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const status=s=>{$("arcade-status").textContent=s};
const board=()=>{$("arcade-board").innerHTML="";return $("arcade-board")};
function later(fn,delay){const epoch=extraEpoch;return setTimeout(()=>{if(epoch===extraEpoch)fn()},delay)}
function start(next){stop();mode=next;if(next==="chess")initChess();if(next==="checkers")initCheckers();if(next==="domino")initDomino();if(next==="uno")initUno();if(next==="tug")initTug();if(next==="quiz")initQuiz()}
function stop(){extraEpoch++;if(tugTimer)clearInterval(tugTimer);if(unoTimer)clearTimeout(unoTimer);tugTimer=unoTimer=0}
function reset(){start(mode)}
function checkLegal(b,side,from=null){
 const out=[],dirs=side==="r"?[-1]:[1],kingDirs=[-1,1],rows=from===null?Array.from({length:64},(_,i)=>i):[from];
 const captures=[];
 for(const i of rows){const p=b[i];if(!p||p.toLowerCase()!==side)continue;const r=i>>3,c=i&7,steps=p===side.toUpperCase()?kingDirs:dirs;
  for(const dr of steps)for(const dc of [-1,1]){const nr=r+dr,nc=c+dc;if(nr<0||nr>7||nc<0||nc>7)continue;const n=nr*8+nc;if(!b[n])out.push([i,n]);else if(b[n].toLowerCase()!==side){const jr=nr+dr,jc=nc+dc;if(jr>=0&&jr<8&&jc>=0&&jc<8&&!b[jr*8+jc])captures.push([i,jr*8+jc,n])}}
 }
 return captures.length?captures:out;
}
function initCheckers(){
 checkBoard=Array(64).fill("");for(let r=0;r<3;r++)for(let c=0;c<8;c++)if((r+c)%2)checkBoard[r*8+c]="b";
 for(let r=5;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2)checkBoard[r*8+c]="r";
 checkSelected=-1;checkMoves=[];drawCheckers();status("أنت الأحمر. حرّك قطعة قطريًا، والأسر إجباري عندما يكون متاحًا.");
}
function drawCheckers(){
 const root=board();root.className="arcade-board checkers-board";
 for(let i=0;i<64;i++){const r=i>>3,c=i&7,b=document.createElement("button"),dark=(r+c)%2===1,p=checkBoard[i];b.className="checker-square "+(dark?"dark":"light")+(i===checkSelected?" selected":"")+(checkMoves.some(m=>m[1]===i)?" move-target":"");b.disabled=!dark||(!p&&!checkMoves.some(m=>m[1]===i));if(p){const piece=document.createElement("i");piece.className="checker-piece "+(p.toLowerCase()==="r"?"red":"black")+(p===p.toUpperCase()?" king":"");if(p===p.toUpperCase())piece.textContent="♛";b.append(piece)}b.onclick=()=>checkTap(i);root.append(b)}
}
function checkTap(i){
 if(checkSelected>=0&&checkMoves.some(m=>m[1]===i)){
  const move=checkMoves.find(m=>m[1]===i),p=checkBoard[move[0]];checkBoard[i]=p;checkBoard[move[0]]="";if(move[2]!==undefined)checkBoard[move[2]]="";
  if(p==="r"&&i<8)checkBoard[i]="R";
  const more=move[2]!==undefined?checkLegal(checkBoard,"r",i).filter(m=>m[2]!==undefined):[];
  if(more.length){checkSelected=i;checkMoves=more;drawCheckers();status("أكمل سلسلة الأسر بنفس القطعة.");return}
  checkSelected=-1;checkMoves=[];
  if(!checkBoard.some(x=>x.toLowerCase()==="b")||!checkLegal(checkBoard,"b").length){drawCheckers();status("🏆 فزت! لم تعد للكمبيوتر حركة قانونية.");return}
  drawCheckers();status("الكمبيوتر يفكر…");later(checkCpu,420);return;
 }
 if(checkBoard[i]?.toLowerCase()==="r"){
  if(checkSelected>=0&&checkMoves.some(m=>m[2]!==undefined)&&i!==checkSelected)return;
  const all=checkLegal(checkBoard,"r"),moves=all.filter(m=>m[0]===i);
  if(moves.length){checkSelected=i;checkMoves=moves;drawCheckers();status(moves.some(m=>m[2]!==undefined)?"اختر خانة الأسر.":"اختر خانة الحركة.");}
 }
}
function checkCpu(){
 let moves=checkLegal(checkBoard,"b");if(!moves.length){status("🏆 فزت! الكمبيوتر محاصر.");return}
 let pick=null,chainFrom=null,guard=0;
 do{
  const captures=moves.filter(m=>m[2]!==undefined),pool=captures.length?captures:moves;
  pick=pool[Math.floor(Math.random()*pool.length)];const p=checkBoard[pick[0]];
  checkBoard[pick[1]]=p;checkBoard[pick[0]]="";if(pick[2]!==undefined)checkBoard[pick[2]]="";
  if(p==="b"&&pick[1]>=56)checkBoard[pick[1]]="B";
  chainFrom=pick[2]!==undefined?pick[1]:null;
  moves=chainFrom!==null?checkLegal(checkBoard,"b",chainFrom).filter(m=>m[2]!==undefined):[];
 }while(moves.length&&guard++<12);
 if(!checkBoard.some(x=>x.toLowerCase()==="r")||!checkLegal(checkBoard,"r").length){drawCheckers();status("الكمبيوتر فاز. اضغط لعبة جديدة للمحاولة.");return}
 drawCheckers();status("دورك — حرّك قطعة حمراء.");
}
function tile(t){return '<span class="domino-half">'+t[0]+'</span><span class="domino-half">'+t[1]+'</span>'}
function initDomino(){
 const set=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)set.push([a,b]);shuffle(set);
 domino={hand:set.splice(0,7),cpu:set.splice(0,7),stock:set,chain:[],selected:-1,over:false};drawDomino();status("اختر قطعة من يدك. ابدأ السلسلة أو طابق أحد الطرفين.");
}
function drawDomino(){
 const root=board();root.className="arcade-board domino-board";
 const ends=domino.chain.length?'<div class="domino-ends"><b>الطرف الأيسر: '+domino.chain[0][0]+'</b><b>الطرف الأيمن: '+domino.chain.at(-1)[1]+'</b></div>':"";
 root.innerHTML='<div class="domino-opponent">الكمبيوتر · '+domino.cpu.length+' قطع متبقية</div><div class="domino-chain">'+(domino.chain.map(t=>'<span class="domino-tile">'+tile(t)+'</span>').join("")||'<span class="domino-empty">ابدأ السلسلة بقطعة من يدك</span>')+'</div>'+ends+'<div class="domino-hand-label">يدك · '+domino.hand.length+' قطع</div><div class="domino-hand">'+domino.hand.map((t,i)=>'<button type="button" class="domino-tile '+(i===domino.selected?"selected":"")+'" data-tile="'+i+'">'+tile(t)+'</button>').join("")+'</div><div class="domino-actions"><button id="domino-left" '+(domino.selected<0?"disabled":"")+'>وضع يسار</button><button id="domino-right" '+(domino.selected<0?"disabled":"")+'>وضع يمين</button><button id="domino-draw" '+(domino.selected>=0||!domino.stock.length?"disabled":"")+'>سحب قطعة ('+domino.stock.length+')</button><button id="domino-pass" '+(domino.selected>=0||domino.stock.length||domino.hand.some(t=>canDomino(t,"left")||canDomino(t,"right"))?"disabled":"")+'>تمرير الدور</button></div>';
 root.querySelectorAll("[data-tile]").forEach(b=>b.onclick=()=>{domino.selected=Number(b.dataset.tile);drawDomino()});
 $("domino-left").onclick=()=>playDomino("left");$("domino-right").onclick=()=>playDomino("right");$("domino-draw").onclick=drawDominoTile;$("domino-pass").onclick=passDomino;
}
function canDomino(t,side){if(!domino.chain.length)return true;return side==="left"?t.includes(domino.chain[0][0]):t.includes(domino.chain.at(-1)[1])}
function playDomino(side){
 if(domino.over||domino.selected<0)return;let t=domino.hand[domino.selected].slice();
 if(!domino.chain.length){domino.chain.push(t)}else if(side==="left"&&canDomino(t,side)){if(t[0]===domino.chain[0][0])t.reverse();domino.chain.unshift(t)}else if(side==="right"&&canDomino(t,side)){if(t[1]===domino.chain.at(-1)[1])t.reverse();domino.chain.push(t)}else{status("هذه القطعة لا تطابق الطرف المختار.");return}
 domino.hand.splice(domino.selected,1);domino.selected=-1;
 if(!domino.hand.length){domino.over=true;drawDomino();status("🏆 فزت بالدومينو!");return}
 drawDomino();status("الكمبيوتر يلعب…");later(dominoCpu,450);
}
function passDomino(){if(domino.over||domino.stock.length||domino.hand.some(t=>canDomino(t,"left")||canDomino(t,"right")))return;status("مررت الدور — الكمبيوتر يلعب.");later(dominoCpu,350)}
function drawDominoTile(){
 if(domino.over||domino.selected>=0)return;
 while(domino.stock.length){const t=domino.stock.pop();domino.hand.push(t);if(canDomino(t,"left")||canDomino(t,"right"))break}
 domino.selected=-1;drawDomino();status("سحبت قطعة. اخترها إذا كانت مناسبة أو اسحب مجددًا.");
}
function dominoCpu(){
 if(domino.over)return;let found=-1,side="right";
 for(let i=0;i<domino.cpu.length;i++){if(canDomino(domino.cpu[i],"right")){found=i;side="right";break}if(canDomino(domino.cpu[i],"left")){found=i;side="left";break}}
 if(found<0&&domino.stock.length){domino.cpu.push(domino.stock.pop());dominoCpu();return}
 if(found>=0){let t=domino.cpu.splice(found,1)[0];if(!domino.chain.length)domino.chain.push(t);else if(side==="left"){if(t[0]===domino.chain[0][0])t.reverse();domino.chain.unshift(t)}else{if(t[1]===domino.chain.at(-1)[1])t.reverse();domino.chain.push(t)}}
 if(!domino.cpu.length){domino.over=true;drawDomino();status("الكمبيوتر أنهى قطعه وفاز.");return}
 if(!domino.stock.length&&!domino.cpu.some(t=>canDomino(t,"left")||canDomino(t,"right"))&&!domino.hand.some(t=>canDomino(t,"left")||canDomino(t,"right"))){domino.over=true;const p=domino.hand.reduce((s,t)=>s+t[0]+t[1],0),c=domino.cpu.reduce((s,t)=>s+t[0]+t[1],0);drawDomino();status(p<c?"فزت بالجولة — مجموع نقاطك أقل.":"الكمبيوتر فاز بالجولة.");return}
 drawDomino();status("دورك — طابق أحد طرفي السلسلة.");
}
const unoColors=["red","blue","green","yellow"],unoColorName={red:"أحمر",blue:"أزرق",green:"أخضر",yellow:"أصفر"};
function makeUnoDeck(){const d=[];for(const c of unoColors){d.push({c,v:"0"});for(let n=1;n<=9;n++)for(let k=0;k<2;k++)d.push({c,v:String(n)});for(const v of ["skip","reverse","+2"])for(let k=0;k<2;k++)d.push({c,v})}for(let k=0;k<4;k++){d.push({c:"wild",v:"wild"},{c:"wild",v:"+4"})}return shuffle(d)}
function initUno(){
 const deck=makeUnoDeck(),hand=deck.splice(0,7),cpu=deck.splice(0,7),discard=[deck.pop()];while(["skip","reverse","+2","wild","+4"].includes(discard[0].v))discard.unshift(deck.pop());
 uno={deck,hand,cpu,discard,color:discard.at(-1).c,turn:"player",over:false,pendingWild:-1};drawUno();status("العب بطاقة تطابق اللون أو الرقم. إذا لم تجد، اسحب بطاقة.");
}
function unoLabel(c){return c.v==="skip"?"🚫":c.v==="reverse"?"↔":c.v==="+2"?"+2":c.v==="+4"?"+4":c.v==="wild"?"✦":c.v}
function unoPlayable(c){const top=uno.discard.at(-1);return c.c==="wild"||c.c===uno.color||c.v===top.v}
function drawUno(){
 const root=board();root.className="arcade-board uno-board";
 const top=uno.discard.at(-1);
 root.innerHTML='<div class="uno-rivals"><span>الكمبيوتر <b>'+uno.cpu.length+'</b></span><span>كومة السحب <b>'+uno.deck.length+'</b></span></div><div class="uno-table"><div class="uno-color '+uno.color+'"></div><div class="uno-pile"><span class="uno-card '+top.c+'">'+unoLabel(top)+'</span></div><small>اللون الحالي: '+unoColorName[uno.color]+'</small></div><div class="uno-hand-title">بطاقاتك ('+uno.hand.length+')</div><div class="uno-hand">'+uno.hand.map((c,i)=>'<button type="button" class="uno-card '+c.c+'" data-uno="'+i+'" '+(uno.turn!=="player"||!unoPlayable(c)?"disabled":"")+'>'+unoLabel(c)+'</button>').join("")+'</div><div class="uno-actions"><button id="uno-draw" '+(uno.turn!=="player"?"disabled":"")+'>اسحب بطاقة</button><button id="uno-color-red" class="red">أحمر</button><button id="uno-color-blue" class="blue">أزرق</button><button id="uno-color-green" class="green">أخضر</button><button id="uno-color-yellow" class="yellow">أصفر</button></div>';
 root.querySelectorAll("[data-uno]").forEach(b=>b.onclick=()=>playUno(Number(b.dataset.uno)));
 $("uno-draw").onclick=drawUnoCard;for(const c of unoColors)$("uno-color-"+c).onclick=()=>chooseUnoColor(c);
}
function takeUnoCard(player){if(!uno.deck.length){if(uno.discard.length>1){const top=uno.discard.pop();uno.deck=shuffle(uno.discard.splice(0));uno.discard=[top]}else return null}const card=uno.deck.pop();(player==="player"?uno.hand:uno.cpu).push(card);return card}
function playUno(i){
 if(uno.over||uno.turn!=="player")return;if(uno.pendingWild>=0){status("اختر لون البطاقة البرية أولًا.");return}const c=uno.hand[i];if(!c||!unoPlayable(c)){status("هذه البطاقة لا تطابق اللون أو الرقم.");return}
 if(c.c==="wild"){if(c.v==="+4"&&uno.hand.some((card,j)=>j!==i&&card.c===uno.color)){status("لا يمكن لعب +4 ما دمت تملك بطاقة من اللون الحالي.");return}uno.pendingWild=i;status("اختر لون البطاقة البرية من الأزرار.");return}
 applyUno(i,c.c);
}
function chooseUnoColor(color){if(uno.pendingWild<0||uno.turn!=="player")return;const i=uno.pendingWild;uno.pendingWild=-1;applyUno(i,color)}
function applyUno(index,color){
 const c=uno.hand.splice(index,1)[0];uno.discard.push(c);uno.color=color;
 if(!uno.hand.length){uno.over=true;drawUno();status("🏆 فزت في أونو!");return}
 if(c.v==="+2"){takeUnoCard("cpu");takeUnoCard("cpu")}
 if(c.v==="+4"){for(let i=0;i<4;i++)takeUnoCard("cpu")}
 if(["skip","reverse","+2","+4"].includes(c.v)){uno.turn="player";drawUno();status("بطاقة حركة! الكمبيوتر تخطّى دوره.");return}
 uno.turn="cpu";drawUno();status("الكمبيوتر يفكر…");unoTimer=later(cpuUno,500);
}
function drawUnoCard(){if(uno.turn!=="player"||uno.over)return;if(uno.pendingWild>=0){status("اختر لون البطاقة البرية أولًا.");return}if(uno.hand.some(unoPlayable)){status("لديك بطاقة صالحة للعب — لا تحتاج إلى السحب.");return}const card=takeUnoCard("player");if(card&&unoPlayable(card)){drawUno();status("سحبت بطاقة قابلة للعب — يمكنك استخدامها الآن.");return}uno.turn="cpu";drawUno();status("سحبت بطاقة. دور الكمبيوتر.");unoTimer=later(cpuUno,500)}
function cpuUno(){
 if(uno.over)return;const i=uno.cpu.findIndex(c=>(c.c==="wild"&&(c.v!=="+4"||!uno.cpu.some(other=>other!==c&&other.c===uno.color)))||c.c===uno.color||c.v===uno.discard.at(-1).v);
 if(i<0){const drawn=takeUnoCard("cpu");if(drawn&&((drawn.c==="wild"&&(drawn.v!=="+4"||!uno.cpu.some(other=>other!==drawn&&other.c===uno.color)))||drawn.c===uno.color||drawn.v===uno.discard.at(-1).v)){unoTimer=later(cpuUno,320);drawUno();status("الكمبيوتر سحب بطاقة قابلة للعب…");return}uno.turn="player";drawUno();status("الكمبيوتر سحب بطاقة. دورك.");return}
 const c=uno.cpu.splice(i,1)[0];uno.discard.push(c);uno.color=c.c==="wild"?unoColors[Math.floor(Math.random()*4)]:c.c;
 if(!uno.cpu.length){uno.over=true;drawUno();status("الكمبيوتر فاز في أونو.");return}
 if(c.v==="+2")for(let n=0;n<2;n++)takeUnoCard("player");if(c.v==="+4")for(let n=0;n<4;n++)takeUnoCard("player");
 if(["skip","reverse","+2","+4"].includes(c.v)){uno.turn="cpu";drawUno();status("الكمبيوتر لعب بطاقة حركة وتجاوز دورك.");unoTimer=later(cpuUno,500);return}
 uno.turn="player";drawUno();status("الكمبيوتر لعب "+unoLabel(c)+" — اللون "+unoColorName[uno.color]+". دورك.");
}
function initTug(){
 tug={you:0,cpu:0,left:15,over:false};drawTug();status("اضغط زر السحب بأسرع ما تستطيع خلال 15 ثانية!");
 tugTimer=setInterval(()=>{if(!tug||tug.over)return;tug.left--;tug.cpu+=Math.random()<.55?1:0;drawTug();if(tug.left<=0||Math.abs(tug.you-tug.cpu)>=18)finishTug()},1000);
}
function drawTug(){
 const root=board();root.className="arcade-board tug-board";const delta=tug.you-tug.cpu,position=Math.max(8,Math.min(92,50+delta*2.4));
 root.innerHTML='<div class="tug-score"><span>أنت <b>'+tug.you+'</b></span><b class="tug-time">'+tug.left+' ثانية</b><span>الكمبيوتر <b>'+tug.cpu+'</b></span></div><div class="tug-field"><div class="tug-line"></div><div class="tug-rope" style="left:'+position+'%"><span>🏳️</span></div><span class="tug-team left">🔵</span><span class="tug-team right">🔴</span></div><button id="tug-pull" class="tug-pull" '+(tug.over?"disabled":"")+'>اسحب الحبل! 💪</button>';
 $("tug-pull").onclick=()=>{if(!tug.over){tug.you+=2;drawTug()}};
}
function finishTug(){if(tug.over)return;tug.over=true;clearInterval(tugTimer);tugTimer=0;drawTug();status(tug.you>tug.cpu?"🏆 سحبت الحبل وفزت!":tug.you<tug.cpu?"الكمبيوتر سحبك إلى جهته.":"تعادل! قوة متساوية.");}
const questions=[
 ["ما عاصمة اليابان؟",["طوكيو","سيول","بكين","بانكوك"],0],
 ["كم عدد أضلاع المثلث؟",["2","3","4","5"],1],
 ["ما الكوكب المعروف بالكوكب الأحمر؟",["الزهرة","المشتري","المريخ","عطارد"],2],
 ["ما أكبر محيط في العالم؟",["الأطلسي","الهندي","المتجمد","الهادئ"],3],
 ["كم يساوي 9 × 7؟",["56","63","72","81"],1],
 ["ما الحيوان الأسرع برًا؟",["الفهد","الحصان","الأسد","الغزال"],0],
 ["ما لغة صفحات الويب الأساسية؟",["Python","HTML","C++","SQL"],1],
 ["كم دقيقة في ساعتين؟",["100","110","120","140"],2],
 ["ما العنصر الذي رمزه O؟",["الذهب","الأكسجين","الحديد","الفضة"],1],
 ["في أي قارة تقع مصر؟",["آسيا فقط","أوروبا","أفريقيا","أمريكا"],2],
 ["ما ناتج 144 ÷ 12؟",["10","11","12","14"],2],
 ["كم عدد أيام السنة الكبيسة؟",["364","365","366","367"],2],
 ["ما أقرب نجم إلى الأرض؟",["الشمس","الشعرى","النسر","القمر"],0],
 ["أي آلة تقيس درجة الحرارة؟",["البارومتر","الترمومتر","الأميتر","الميزان"],1],
 ["ما عاصمة المغرب؟",["الدار البيضاء","فاس","مراكش","الرباط"],3]
];
function initQuiz(){quiz={deck:shuffle(questions.slice()).slice(0,10),index:0,score:0,locked:false};drawQuiz();status("أجب عن 10 أسئلة. كل إجابة صحيحة بنقطة.");}
function drawQuiz(){
 const root=board();root.className="arcade-board quiz-board";
 if(quiz.index>=quiz.deck.length){root.innerHTML='<div class="quiz-result"><b>'+quiz.score+' / 10</b><h3>'+(quiz.score>=8?"ممتاز! خبير معلومات 🏆":quiz.score>=5?"نتيجة جيدة!":"حاول مرة أخرى!")+'</h3><p>انتهى التحدي.</p></div>';return}
 const [q,opts,answer]=quiz.deck[quiz.index];
 root.innerHTML='<div class="quiz-progress"><span>السؤال '+(quiz.index+1)+' من 10</span><b>'+quiz.score+' نقاط</b></div><div class="quiz-progress-track"><i style="width:'+quiz.index*10+'%"></i></div><h3 class="quiz-question">'+q+'</h3><div class="quiz-options">'+opts.map((o,i)=>'<button data-answer="'+i+'" '+(quiz.locked?"disabled":"")+'><b>'+String.fromCharCode(65+i)+'</b>'+o+'</button>').join("")+'</div>';
 root.querySelectorAll("[data-answer]").forEach(b=>b.onclick=()=>answerQuiz(Number(b.dataset.answer)));
}
function answerQuiz(i){
 if(quiz.locked)return;quiz.locked=true;const q=quiz.deck[quiz.index],correct=i===q[2];if(correct)quiz.score++;
 const buttons=$("arcade-board").querySelectorAll("[data-answer]");buttons.forEach((b,n)=>{b.disabled=true;if(n===q[2])b.classList.add("correct");else if(n===i)b.classList.add("wrong")});
 status(correct?"إجابة صحيحة!":"إجابة غير صحيحة. الإجابة: "+q[1][q[2]]);
 const next=document.createElement("button");next.className="quiz-next";next.textContent=quiz.index===9?"عرض النتيجة":"السؤال التالي";next.onclick=()=>{quiz.index++;quiz.locked=false;drawQuiz();if(quiz.index>=10)status("انتهى التحدي — نتيجتك "+quiz.score+" من 10.")};$("arcade-board").append(next);
}

const chessGlyph={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
const chessValue={p:100,n:320,b:330,r:500,q:900,k:20000};
const chessStart=()=>["rnbqkbnr","pppppppp","........","........","........","........","PPPPPPPP","RNBQKBNR"].join("").split("").map(x=>x==="."?"":x);
const chessColor=p=>p?(p===p.toUpperCase()?"w":"b"):null;
const chessInside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const chessAt=(b,r,c)=>chessInside(r,c)?b[r*8+c]:"";
function chessAttacked(b,square,by){
 const r=square>>3,c=square&7,pawn=by==="w"?"P":"p",dir=by==="w"?1:-1;
 for(const dc of [-1,1])if(chessAt(b,r+dir,c+dc)===pawn)return true;
 const knight=by==="w"?"N":"n";
 for(const[dr,dc]of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])if(chessAt(b,r+dr,c+dc)===knight)return true;
 const king=by==="w"?"K":"k";
 for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if((dr||dc)&&chessAt(b,r+dr,c+dc)===king)return true;
 for(const[dr,dc,types]of [[-1,0,"rq"],[1,0,"rq"],[0,-1,"rq"],[0,1,"rq"],[-1,-1,"bq"],[-1,1,"bq"],[1,-1,"bq"],[1,1,"bq"]]){
  let nr=r+dr,nc=c+dc;while(chessInside(nr,nc)){const p=chessAt(b,nr,nc);if(p){if(chessColor(p)===by&&types.includes(p.toLowerCase()))return true;break}nr+=dr;nc+=dc}
 }
 return false;
}
function chessKing(b,color){return b.findIndex(p=>p===(color==="w"?"K":"k"))}
function chessInCheck(b,color){const k=chessKing(b,color);return k<0||chessAttacked(b,k,color==="w"?"b":"w")}
function chessPseudo(b,from,rights,ep){
 const p=b[from],color=chessColor(p),r=from>>3,c=from&7,out=[],enemy=color==="w"?"b":"w",add=(rr,cc,extra={})=>{if(chessInside(rr,cc))out.push({from,to:rr*8+cc,...extra})};
 if(!p)return out;
 const type=p.toLowerCase();
 if(type==="p"){
  const d=color==="w"?-1:1,start=color==="w"?6:1,last=color==="w"?0:7;
  if(chessInside(r+d,c)&&!chessAt(b,r+d,c)){add(r+d,c,r+d===last?{promotion:true}:{});if(r===start&&!chessAt(b,r+2*d,c))add(r+2*d,c,{double:true})}
  for(const dc of [-1,1]){const target=chessAt(b,r+d,c+dc);if(target&&chessColor(target)===enemy)add(r+d,c+dc,r+d===last?{promotion:true}:{});else if(ep===((r+d)*8+c+dc))add(r+d,c+dc,{ep:true})}
 }else if(type==="n"){
  for(const[dr,dc]of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]){const t=chessAt(b,r+dr,c+dc);if(chessInside(r+dr,c+dc)&&(!t||chessColor(t)===enemy))add(r+dr,c+dc)}
 }else if(type==="k"){
  for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc){const t=chessAt(b,r+dr,c+dc);if(chessInside(r+dr,c+dc)&&(!t||chessColor(t)===enemy))add(r+dr,c+dc)}
  if(color==="w"&&from===60&&!chessInCheck(b,"w")){
   if(rights.K&&!b[61]&&!b[62]&&b[63]==="R"&&!chessAttacked(b,61,"b")&&!chessAttacked(b,62,"b"))add(6,6,{castle:"K"});
   if(rights.Q&&!b[59]&&!b[58]&&!b[57]&&b[56]==="R"&&!chessAttacked(b,59,"b")&&!chessAttacked(b,58,"b"))add(7,2,{castle:"Q"});
  }
  if(color==="b"&&from===4&&!chessInCheck(b,"b")){
   if(rights.k&&!b[5]&&!b[6]&&b[7]==="r"&&!chessAttacked(b,5,"w")&&!chessAttacked(b,6,"w"))add(0,6,{castle:"k"});
   if(rights.q&&!b[3]&&!b[2]&&!b[1]&&b[0]==="r"&&!chessAttacked(b,3,"w")&&!chessAttacked(b,2,"w"))add(0,2,{castle:"q"});
  }
 }else{
  const dirs=type==="b"?[[-1,-1],[-1,1],[1,-1],[1,1]]:type==="r"?[[-1,0],[1,0],[0,-1],[0,1]]:[[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
  for(const[dr,dc]of dirs){let nr=r+dr,nc=c+dc;while(chessInside(nr,nc)){const t=chessAt(b,nr,nc);if(!t)add(nr,nc);else{if(chessColor(t)===enemy)add(nr,nc);break}nr+=dr;nc+=dc}}
 }
 return out;
}
function chessApply(b,move){
 const next=b.slice(),p=next[move.from],target=next[move.to];next[move.from]="";next[move.to]=move.promotion?(p==="P"?"Q":"q"):p;
 if(move.ep)next[move.to+(p==="P"?8:-8)]="";
 if(move.castle==="K"){next[63]="";next[61]="R"}if(move.castle==="Q"){next[56]="";next[59]="R"}
 if(move.castle==="k"){next[7]="";next[5]="r"}if(move.castle==="q"){next[0]="";next[3]="r"}
 return {board:next,captured:target};
}
function chessLegal(b,color,rights,ep){
 const out=[];for(let i=0;i<64;i++)if(chessColor(b[i])===color)for(const m of chessPseudo(b,i,rights,ep)){const moved=chessApply(b,m);if(!chessInCheck(moved.board,color))out.push(m)}
 return out;
}
function chessEval(b){let v=0;for(let i=0;i<64;i++){const p=b[i];if(!p)continue;const val=chessValue[p.toLowerCase()]||0;v+=(chessColor(p)==="b"?val:-val);if("pnbrq".includes(p.toLowerCase())){const r=i>>3,c=i&7,center=7-Math.abs(3.5-r)-Math.abs(3.5-c);v+=(chessColor(p)==="b"?1:-1)*center*2}}return v}
function chessUpdateRights(rights,m,before){
 const r={...rights},p=before[m.from],captured=before[m.to];
 if(p==="K")r.K=r.Q=false;if(p==="k")r.k=r.q=false;
 if(m.from===63||(m.to===63&&captured==="R"))r.K=false;if(m.from===56||(m.to===56&&captured==="R"))r.Q=false;
 if(m.from===7||(m.to===7&&captured==="r"))r.k=false;if(m.from===0||(m.to===0&&captured==="r"))r.q=false;
 return r;
}
function chessCommit(move){
 const before=chess.board,applied=chessApply(before,move),p=before[move.from];
 chess.rights=chessUpdateRights(chess.rights,move,before);
 chess.ep=p.toLowerCase()==="p"&&Math.abs(move.to-move.from)===16?(move.from+move.to)>>1:null;
 chess.board=applied.board;chess.turn=chess.turn==="w"?"b":"w";chess.selected=-1;chess.moves=[];
 const legal=chessLegal(chess.board,chess.turn,chess.rights,chess.ep),check=chessInCheck(chess.board,chess.turn);
 if(!legal.length){chess.over=true;chess.result=check?(chess.turn==="b"?"🏆 كش مات! فزت بالشطرنج.":"الكمبيوتر فاز بكش مات."):"تعادل — حالة جمود."}
 drawChess();
 if(!chess.over&&chess.turn==="b"){status("الكمبيوتر يفكر…");later(chessCpu,380)}
 else if(!chess.over)status(check?"كش! دورك الأبيض — احمِ الملك.":"دورك الأبيض.");
}
function initChess(){
 chess={board:chessStart(),turn:"w",rights:{K:true,Q:true,k:true,q:true},ep:null,selected:-1,moves:[],over:false,result:""};
 drawChess();status("أنت الأبيض. اختر قطعة ثم خانة قانونية. قواعد الشطرنج الأساسية مفعّلة.");
}
function drawChess(){
 const root=board();root.className="arcade-board chess-board";
 for(let i=0;i<64;i++){const r=i>>3,c=i&7,b=document.createElement("button"),p=chess.board[i];b.className="chess-square "+((r+c)%2?"dark":"light")+(chess.selected===i?" selected":"")+(chess.moves.some(m=>m.to===i)?" legal":"");b.setAttribute("aria-label","خانة "+(r+1)+","+(c+1));if(p){const span=document.createElement("span");span.className="chess-piece "+(chessColor(p)==="w"?"white":"black");span.textContent=chessGlyph[p];b.append(span)}b.disabled=chess.over;b.onclick=()=>chessTap(i);root.append(b)}
 if(chess.over)status(chess.result);
}
function chessTap(i){
 if(chess.over||chess.turn!=="w")return;
 const chosen=chess.moves.find(m=>m.to===i);
 if(chosen){chessCommit(chosen);return}
 if(chessColor(chess.board[i])==="w"){chess.selected=i;chess.moves=chessLegal(chess.board,"w",chess.rights,chess.ep).filter(m=>m.from===i);drawChess();status(chess.moves.length?"اختر خانة مميزة لنقل القطعة.":"لا توجد حركة قانونية لهذه القطعة.");}
 else{chess.selected=-1;chess.moves=[];drawChess()}
}
function chessCpu(){
 if(!chess||chess.over||chess.turn!=="b")return;
 const moves=chessLegal(chess.board,"b",chess.rights,chess.ep);if(!moves.length)return;
 let best=moves[0],bestScore=-Infinity;
 for(const m of moves){
  const first=chessApply(chess.board,m),rights=chessUpdateRights(chess.rights,m,chess.board),ep=chess.board[m.from]?.toLowerCase()==="p"&&Math.abs(m.to-m.from)===16?(m.from+m.to)>>1:null;
  const replies=chessLegal(first.board,"w",rights,ep);let score=replies.length?Infinity:(chessInCheck(first.board,"w")?100000:0);
  for(const reply of replies){const second=chessApply(first.board,reply),v=chessEval(second.board);if(v<score)score=v}
  score+=(first.captured?(chessValue[first.captured.toLowerCase()]||0)*.12:0);
  if(score>bestScore){bestScore=score;best=m}
 }
 chessCommit(best);
}

window.DictatorExtraGames={supports:m=>["chess","checkers","domino","uno","tug","quiz"].includes(m),start,reset,stop};
})();