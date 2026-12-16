import {Chess} from "chess.js";
import test from "node:test";
import assert from "node:assert/strict";
import {newGame,activateGame,applyMove,GAME_TYPES,renderGame,getSnakesRouteSquares} from "../src/games.js";
import {chooseComputerActions} from "../src/computer.js";
import {renderSnakesPng} from "../src/snakes-image.js";
import {encodeGifFrames,renderSnakesGif} from "../src/snakes-gif.js";
import {normalizeArabic,isDictatorTrigger,isCreatorTrigger,isBotTrigger,isWarTrigger,isBragTrigger,isChallengeTrigger} from "../src/normalize.js";
import {createHideSeek,joinHideSeek,startHideSeek,chooseHideBox,searchHideBox,renderHideSeek} from "../src/games.js";
const a={id:"1",name:"A"},b={id:"2",name:"B"};

test("Ultimate XO is removed while classic XO remains",()=>{assert.equal(Object.keys(GAME_TYPES).length,14);assert.ok(GAME_TYPES.xo);assert.ok(!GAME_TYPES.ultimate);assert.ok(!GAME_TYPES.domino);});
test("XO detects a winning row",()=>{
 let s=newGame("xo",a,b);
 s=applyMove(s,"1",0).state;s=applyMove(s,"2",3).state;
 s=applyMove(s,"1",1).state;s=applyMove(s,"2",4).state;
 const r=applyMove(s,"1",2);assert.equal(r.result,"win");assert.equal(r.winner.id,"1");
});
test("XO rejects occupied cells",()=>{
 let s=applyMove(newGame("xo",a,b),"1",0).state;
 assert.throws(()=>applyMove(s,"2",0),/غير متاحة/);
});
test("Connect Four applies gravity and detects vertical win",()=>{
 let s=newGame("connect4",a,b);
 for(const move of [0,1,0,1,0,1]) {const player=s.turn===0?"1":"2";s=applyMove(s,player,move).state;}
 const r=applyMove(s,"1",0);
 assert.equal(r.result,"win");assert.equal(r.winner.id,"1");assert.equal(r.state.board[35],"🔴");
});
test("turn protection rejects a non-current player",()=>{
 assert.throws(()=>applyMove(newGame("xo",a,b),"2",0),/ليس دورك/);
});
test("chess requires selecting then moving a piece",()=>{
 let s=newGame("chess",a,b);
 s=applyMove(s,"1","e2").state;
 assert.equal(s.turn,0);
 s=applyMove(s,"1","e4").state;
 assert.equal(s.turn,1);
});
test("chess highlights only legal destinations after selecting a piece",()=>{
 let s=newGame("chess",a,b);s=applyMove(s,"1","e2").state;
 const view=renderGame(s),buttons=view.keyboard.flat();
 assert.ok(buttons.find(b=>b.callback_data==="move:e2").text.startsWith("🟨"));
 assert.ok(buttons.find(b=>b.callback_data==="move:e3").text.startsWith("🟢"));
 assert.ok(buttons.find(b=>b.callback_data==="move:e4").text.startsWith("🟢"));
 assert.ok(!buttons.find(b=>b.callback_data==="move:e5").text.startsWith("🟢"));
});
test("chess can switch selected pieces and cancel selection without losing the turn",()=>{
 let s=newGame("chess",a,b);
 s=applyMove(s,"1","e2").state;s=applyMove(s,"1","g1").state;
 assert.equal(s.selected,"g1");assert.equal(s.turn,0);
 s=applyMove(s,"1","g1").state;assert.equal(s.selected,null);assert.equal(s.turn,0);
});
test("checkers highlights legal moves for the selected piece",()=>{
 let s=newGame("checkers",a,b);s=applyMove(s,"1",40).state;
 const buttons=renderGame(s).keyboard.flat();
 assert.ok(buttons.find(b=>b.callback_data==="move:33").text.startsWith("🟢"));
 assert.ok(!buttons.find(b=>b.callback_data==="move:35").text.startsWith("🟢"));
 assert.ok(!buttons.find(b=>b.callback_data==="move:42").text.startsWith("🟢"));
});

test("checkers allows a basic diagonal opening move",()=>{
 let s=newGame("checkers",a,b);
 s=applyMove(s,"1",40).state;
 s=applyMove(s,"1",33).state;
 assert.equal(s.board[33],"r");assert.equal(s.turn,1);
});
test("checkers forces a capture even when another piece can move normally",()=>{
 let s=newGame("checkers",a,b);s.board=Array(64).fill("");s.board[42]="r";s.board[46]="r";s.board[33]="b";
 assert.throws(()=>applyMove(s,"1",46),/أسر إجباري/);
 s=applyMove(s,"1",42).state;
 s=applyMove(s,"1",24).state;
 assert.equal(s.board[24],"r");assert.equal(s.board[33],"");
});
test("checkers requires the same piece to complete a multiple jump",()=>{
 let s=newGame("checkers",a,b);s.board=Array(64).fill("");s.board[42]="r";s.board[33]="b";s.board[17]="b";
 s=applyMove(s,"1",42).state;s=applyMove(s,"1",24).state;
 assert.equal(s.turn,0);assert.equal(s.selected,24);
 s=applyMove(s,"1",10);
 assert.equal(s.result,"win");assert.equal(s.winner.id,"1");assert.equal(s.state.board[17],"");assert.equal(s.state.board[10],"r");
});
test("checkers wins when the opponent has no legal move",()=>{
 let s=newGame("checkers",a,b);s.board=Array(64).fill("");s.board[40]="r";s.board[63]="b";
 s=applyMove(s,"1",40).state;const r=applyMove(s,"1",33);
 assert.equal(r.result,"win");assert.equal(r.winner.id,"1");
});
test("dots and boxes awards a completed square and grants another turn",()=>{
 let s=newGame("dots",a,b);
 s=applyMove(s,"1",0).state;
 s=applyMove(s,"2",12).state;
 s=applyMove(s,"1",13).state;
 s=applyMove(s,"2",3).state;
 assert.equal(s.boxOwners[0],"O");assert.equal(s.turn,1);
});
test("battleship creates separate hidden fleets and accepts a shot",()=>{
 let s=newGame("battleship",a,b);
 assert.equal(s.ships.length,2);assert.equal(s.ships[0].filter(Boolean).length,7);assert.equal(s.ships[1].filter(Boolean).length,7);
 const target=s.ships[1].findIndex(Boolean);
 s=applyMove(s,"1",target).state;
 assert.equal(s.shots[0][target],true);assert.equal(s.turn,1);
});
test("word game accepts a new letter and alternates turns",()=>{
 let s=newGame("word",a,b);
 s=applyMove(s,"1",s.answer[0]).state;
 assert.ok(s.guessed.includes(s.answer[0]));assert.equal(s.turn,1);
});
test("every game can render a Telegram keyboard",()=>{
 for(const type of Object.keys(GAME_TYPES)) {
  const view=renderGame(newGame(type,a,b));
  assert.equal(typeof view.text,"string");assert.ok(Array.isArray(view.keyboard));
 }
});

test("Snakes and Ladders supports four players and cycles turns",()=>{
 const players=[a,b,{id:"3",name:"C"},{id:"4",name:"D"}];
 let s=newGame("snakes",a,b);
 s.players.push(...players.slice(2));s.started=true;
 const original=Math.random;Math.random=()=>0;
 try {
  s=applyMove(s,"1","roll").state;
  assert.equal(s.positions[0],38);assert.equal(s.turn,1);
  s=applyMove(s,"2","roll").state;
  assert.equal(s.turn,2);
  s=applyMove(s,"3","roll").state;
  assert.equal(s.turn,3);
 } finally {Math.random=original;}
});
test("Snakes and Ladders requires an exact finish at 100",()=>{
 let s=newGame("snakes",a,b);s.started=true;s.positions[0]=99;
 const original=Math.random;Math.random=()=>0;
 try {const r=applyMove(s,"1","roll");assert.equal(r.result,"win");assert.equal(r.winner.id,"1");}
 finally {Math.random=original;}
});
test("Snakes and Ladders rejects rolling before the lobby starts",()=>{
 const s=newGame("snakes",a,b);
 assert.throws(()=>applyMove(s,"1","roll"),/انتظر/);
});

test("computer chooses an immediate XO win",()=>{
 let s=newGame("xo",a,{id:"computer",name:"الديكتاتور 🤖",isBot:true});
 s.board=["O","O","","X","X","","","",""];s.turn=1;
 assert.deepEqual(chooseComputerActions(s),["2"]);
});
test("chess board renders 32 text-glyph pieces over alternating square tiles",()=>{
 const view=renderGame(newGame("chess",a,b));
 const all=view.keyboard.flat();
 const pieces=all.filter(button=>/[♙♘♗♖♕♔♟♞♝♜♛♚]/u.test(button.text));
 assert.equal(view.keyboard.length,8);
 assert.ok(view.keyboard.every(row=>row.length===8));
 assert.equal(pieces.length,32);
 assert.ok(pieces.every(button=>button.text.includes("\uFE0E")));
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  const text=view.keyboard[r][c].text;
  assert.ok(text.startsWith((r+c)%2===0?"⬜":"⬛"));
 }
});

test("memory can start a fresh second game with a complete shuffled deck",()=>{
 const first=newGame("memory",a,b),second=newGame("memory",a,b);
 assert.equal(first.cards.length,24);
 assert.equal(second.cards.length,24);
 assert.equal(second.revealed.length,0);
 assert.equal(second.matched.length,0);
 assert.equal(second.moves,0);
 assert.deepEqual([...second.cards].sort((x,y)=>x-y),Array.from({length:12},(_,i)=>[i,i]).flat().sort((x,y)=>x-y));
});

test("chess bot can keep replying across repeated turns",()=>{
 const computer={id:"computer",name:"الديكتاتور 🤖",isBot:true};
 let state=newGame("chess",a,computer),humanMoves=0,botMoves=0;
 for(let ply=0;ply<20;ply++){
  const chess=new Chess(state.fen),moves=chess.moves({verbose:true});
  if(!moves.length||chess.isDraw())break;
  if(state.turn===0){
   const move=moves[0];state=applyMove(state,"1",move.from).state;
   state=applyMove(state,"1",move.to).state;humanMoves++;
  }else{
   const actions=chooseComputerActions(state);
   assert.equal(actions.length,2);
   state=applyMove(state,"computer",actions[0]).state;
   state=applyMove(state,"computer",actions[1]).state;botMoves++;
  }
 }
 assert.ok(humanMoves>=5);
 assert.ok(botMoves>=5);
 assert.equal(new Chess(state.fen).turn(),state.turn===0?"w":"b");
});

test("computer can choose a legal chess move after the human turn",()=>{
 const computer={id:"computer",name:"الديكتاتور 🤖",isBot:true};
 let s=newGame("chess",a,computer);
 s=applyMove(s,"1","e2").state;
 s=applyMove(s,"1","e4").state;
 assert.equal(s.turn,1);
 const actions=chooseComputerActions(s);
 assert.equal(actions.length,2);
 const selected=applyMove(s,"computer",actions[0]).state;
 const moved=applyMove(selected,"computer",actions[1]).state;
 assert.equal(moved.turn,0);
});
test("computer rolls the dice in Snakes and Ladders",()=>{
 const s=newGame("snakes",a,{id:"computer",name:"الديكتاتور 🤖",isBot:true});s.started=true;s.turn=1;
 assert.deepEqual(chooseComputerActions(s),["roll"]);
});

test("Dictator completes mandatory multi-jumps with the same checkers piece",()=>{
 const computer={id:"computer",name:"الديكتاتور 🤖",isBot:true};
 let s=newGame("checkers",a,computer);s.board=Array(64).fill("");s.board[17]="b";s.board[16]="b";s.board[26]="r";s.board[44]="r";s.turn=1;
 let actions=chooseComputerActions(s);assert.deepEqual(actions,["17","35"]);
 s=applyMove(s,"computer",actions[0]).state;s=applyMove(s,"computer",actions[1]).state;
 assert.equal(s.selected,35);assert.equal(s.turn,1);
 actions=chooseComputerActions(s);assert.deepEqual(actions,["53"]);
 s=applyMove(s,"computer",actions[0]);
 assert.equal(s.result,"win");assert.equal(s.winner.id,"computer");
});
test("computer can take a legal automatic turn in every multiplayer game",()=>{
 const computer={id:"computer",name:"الديكتاتور 🤖",isBot:true};
 for(const type of Object.keys(GAME_TYPES)){
  if(["mines","memory"].includes(type))continue;
  let s=newGame(type,a,computer),result=null;
  if(type==="snakes"){s.started=true;s.turn=1;}
  if(type==="xo")s=applyMove(s,"1",0).state;
  if(type==="connect4")s=applyMove(s,"1",3).state;
  if(type==="chess"){s=applyMove(s,"1","e2").state;s=applyMove(s,"1","e4").state;}
  if(type==="checkers"){s=applyMove(s,"1",40).state;s=applyMove(s,"1",33).state;}
  if(type==="dots")s=applyMove(s,"1",0).state;
  if(type==="battleship")s=applyMove(s,"1",0).state;
  if(type==="word")s=applyMove(s,"1","ز").state;
  if(type==="ludo"){s.started=true;s.turn=1;s.dice=1;s.tokens[1][0]=0;}
  if(type==="mastermind")s.turn=1;
  if(type==="domino")s=applyMove(s,"1","tile:0:start").state;
  if(type==="rps")s=applyMove(s,"1","rock").state;
  if(type==="penalties")s=applyMove(s,"1","left").state;
  assert.equal(s.turn,1,type+" should pass to the computer");
  for(let guard=0;guard<24&&s.players[s.turn].isBot&&!result;guard++){
   const actions=chooseComputerActions(s);assert.ok(actions.length>0,type+" computer must provide an action");
   for(const action of actions){const move=applyMove(s,"computer",action);s=move.state;if(move.result){result=move;break;}}
  }
  assert.ok(result||s.turn===0,type+" computer must finish its turn or end the game");
 }
});

test("dictator reply triggers only when the standalone word is sent",()=>{
 assert.equal(isDictatorTrigger("الديكتاتور"),true);
 assert.equal(isDictatorTrigger("ديكتاتور"),true);
 assert.equal(isDictatorTrigger("الديكتاتور!"),true);
 assert.equal(isDictatorTrigger("يا ديكتاتور"),false);
 assert.equal(isDictatorTrigger("فين الديكتاتور"),false);
 assert.equal(isDictatorTrigger("الديكتاتور حاضر"),false);
});
test("Arabic command normalization accepts alef hamza, yaa variants and diacritics",()=>{
 assert.equal(normalizeArabic("أَلْعَاب"),"العاب");
 assert.equal(normalizeArabic("إكس أو"),"اكس او");
 assert.equal(normalizeArabic("على"),"علي");
});
test("Ludo requires six to leave the yard and allows a legal token move",()=>{
 const original=Math.random;Math.random=()=>0.999;
 try{
  let s=newGame("ludo",a,b);
  s=applyMove(s,"1","roll").state;assert.equal(s.dice,6);
  s=applyMove(s,"1","token:0").state;assert.equal(s.tokens[0][0],0);assert.equal(s.turn,0);
 }finally{Math.random=original;}
});
test("Minesweeper rejects opening the same cell twice",()=>{
 let s=newGame("mines",a,b);const safe=Array.from({length:36},(_,n)=>n).find(n=>!s.mines.includes(n));
 s=applyMove(s,"1","open:"+safe).state;
 assert.throws(()=>applyMove(s,"1","open:"+safe),/غير متاحة/);
});
test("Mastermind accepts four colors and scores a correct code",()=>{
 let s=newGame("mastermind",a,b);s.secret=[0,1,2,3];
 for(const n of [0,1,2,3])s=applyMove(s,"1","color:"+n).state;
 const r=applyMove(s,"1","submit");assert.equal(r.result,"win");
});
test("Memory reveals both selected cards and keeps matched pairs visible",()=>{
 let s=newGame("memory",a,b);const first=0,second=s.cards.findIndex((v,i)=>i!==first&&v===s.cards[first]);
 s=applyMove(s,"1",first).state;let view=renderGame(s);assert.notEqual(view.keyboard.flat()[first].text,"🂠");
 s=applyMove(s,"1",second).state;view=renderGame(s);assert.notEqual(view.keyboard.flat()[first].text,"🂠");assert.notEqual(view.keyboard.flat()[second].text,"🂠");
 assert.equal(s.matched.length,2);assert.equal(s.revealed.length,0);
});
test("2048 is removed from the available game catalog",()=>{assert.ok(!GAME_TYPES.game2048);assert.throws(()=>newGame("game2048",a,b),/غير معروفة/);});
test("Penalty shootout alternates shooting and goalkeeping using directions",()=>{
 let s=newGame("penalties",a,b);
 assert.equal(s.phase,"shoot");assert.deepEqual(s.scores,[0,0]);
 s=applyMove(s,"1","left").state;assert.equal(s.phase,"save");assert.equal(s.turn,1);
 s=applyMove(s,"2","right").state;assert.deepEqual(s.scores,[1,0]);assert.equal(s.phase,"shoot");assert.equal(s.turn,1);
 s=applyMove(s,"2","center").state;assert.equal(s.turn,0);assert.equal(s.phase,"save");
 s=applyMove(s,"1","center").state;assert.deepEqual(s.scores,[1,0]);assert.equal(s.turn,0);
});
test("Penalty shootout rejects invalid directions and awards a goal when the keeper guesses wrong",()=>{
 let s=newGame("penalties",a,b);assert.throws(()=>applyMove(s,"1","north"),/اتجاه/);
 s=applyMove(s,"1","center").state;const r=applyMove(s,"2","left");assert.equal(r.state.scores[0],1);assert.equal(r.state.lastShot.goal,true);
});
test("Penalty shootout finishes after five kicks per player",()=>{
 let s=newGame("penalties",a,b),result=null;
 for(let i=0;i<10;i++){
  const shooter=s.players[s.turn],direction=i%3===0?"left":i%3===1?"center":"right";
  s=applyMove(s,shooter.id,direction).state;
  const keeper=s.players[s.turn];
  const saveDirection=direction;
  const r=applyMove(s,keeper.id,saveDirection);s=r.state;if(r.result)result=r;
 }
 assert.ok(result);assert.equal(result.result,"draw");assert.equal(s.shots,10);
});

test("Rock Paper Scissors records both choices and shows the round winner",()=>{
 let s=newGame("rps",a,b);s=applyMove(s,"1","rock").state;
 const r=applyMove(s,"2","scissors");assert.equal(r.state.wins[0],1);
 assert.deepEqual(r.state.lastRound,{round:1,choices:["rock","scissors"],winner:0,draw:false});
 assert.match(renderGame(r.state).text,/فاز A بالجولة/);
 assert.match(renderGame(r.state).text,/✊ حجر — ✌️ مقص/);
 assert.equal(r.state.round,2);assert.deepEqual(r.state.choices,[null,null]);
});
test("Rock Paper Scissors records a tied round without awarding a point",()=>{
 let s=newGame("rps",a,b);s=applyMove(s,"1","paper").state;
 const r=applyMove(s,"2","paper");
 assert.deepEqual(r.state.wins,[0,0]);assert.equal(r.state.lastRound.draw,true);
 assert.match(renderGame(r.state).text,/تعادل في الجولة/);
});
test("Rock Paper Scissors ends only when a player reaches three points",()=>{
 let s=newGame("rps",a,b);s.wins=[2,1];s=applyMove(s,"1","rock").state;
 const r=applyMove(s,"2","scissors");assert.equal(r.result,"win");assert.equal(r.winner.id,"1");
 assert.deepEqual(r.state.lastRound.choices,["rock","scissors"]);
});
test("Rock Paper Scissors rejects a second choice in the same turn",()=>{
 let s=applyMove(newGame("rps",a,b),"1","rock").state;
 assert.throws(()=>applyMove(s,"1","paper"),/ليس دورك/);
});

test("Snakes and Ladders uses a single dice control below its rendered image",()=>{
 const s=newGame("snakes",a,b);s.started=true;
 const view=renderGame(s);
 assert.equal(view.text,"\u2060");
 assert.deepEqual(view.keyboard,[[{text:"🎲 رمي النرد",callback_data:"move:roll"}]]);
});
test("Snakes and Ladders and Ludo expose a 2–4 player lobby before starting",()=>{
 for(const type of ["snakes","ludo"]){const s=newGame(type,a,b);assert.equal(s.started,false);const v=renderGame(s);assert.ok(v.keyboard.flat().some(x=>x.callback_data==="join"));assert.ok(v.keyboard.flat().some(x=>x.callback_data==="joinbot"));assert.ok(v.keyboard.flat().some(x=>x.callback_data==="begin"));const started=activateGame(s);assert.equal(started.started,true);}
});
test("Ludo state supports four players with four tokens each",()=>{const s=newGame("ludo",a,b);for(const p of [{id:"3",name:"C"},{id:"4",name:"D"}]){s.players.push(p);s.tokens.push([-1,-1,-1,-1]);}assert.equal(s.tokens.length,4);assert.ok(s.tokens.every(row=>row.length===4));});
test("Ludo board shows colored pieces and actual newline-separated player status",()=>{const s=newGame("ludo",a,b);s.tokens[0][0]=0;s.tokens[1][1]=0;const v=renderGame(s);assert.match(v.text,/🟢/);assert.match(v.text,/🔴/);assert.ok(!v.text.includes("\\\\n"));});


test("Dots and Boxes renders a clear 7x7 interactive dot-and-edge board",()=>{const v=renderGame(newGame("dots",a,b));assert.equal(v.keyboard.length,7);assert.ok(v.keyboard.every(row=>row.length===7));assert.ok(v.text.includes("اضغط على الخط"));});
test("Connect Four labels all seven columns",()=>{const v=renderGame(newGame("connect4",a,b));assert.ok(v.text.includes("1  2  3  4  5  6  7"));assert.deepEqual(v.keyboard[0].map(x=>x.text),["1","2","3","4","5","6","7"]);});
test("Snakes and Ladders player positions are rendered in the PNG board",async()=>{
 const s=newGame("snakes",a,b);s.started=true;s.positions=[1,100];
 const png=await renderSnakesPng(s);
 assert.deepEqual([...png.slice(0,8)],[137,80,78,71,13,10,26,10]);
 assert.equal(new DataView(png.buffer,png.byteOffset,png.byteLength).getUint32(16),720);
 assert.equal(new DataView(png.buffer,png.byteOffset,png.byteLength).getUint32(20),820);
});
test("Snakes and Ladders uses only the dice button; snakes and ladders are drawn on the image",()=>{
 const s=newGame("snakes",a,b);s.started=true;
 const view=renderGame(s);
 assert.deepEqual(view.keyboard,[[{text:"🎲 رمي النرد",callback_data:"move:roll"}]]);
});
test("bot and war callouts trigger only on standalone words",()=>{
 assert.equal(isBotTrigger("بوت"),true);assert.equal(isBotTrigger("بوت!"),true);assert.equal(isBotTrigger("يا بوت"),false);assert.equal(isBotTrigger("البوت"),false);
 assert.equal(isWarTrigger("حرب"),true);assert.equal(isWarTrigger("حرب!"),true);assert.equal(isWarTrigger("عايزين حرب"),false);
});

test("creator trigger recognizes only standalone developer and maker calls",()=>{
 assert.equal(isCreatorTrigger("المطور"),true);
 assert.equal(isCreatorTrigger("المطور!"),true);
 assert.equal(isCreatorTrigger("الصانع"),true);
 assert.equal(isCreatorTrigger("يا مطور"),false);
 assert.equal(isCreatorTrigger("فين المطور"),false);
 assert.equal(isCreatorTrigger("المطور وصل"),false);
});


test("checkers promotes immediately and continues a capture chain as a king",()=>{
 let s=newGame("checkers",a,b);s.board=Array(64).fill("");s.board[16]="r";s.board[9]="b";s.board[11]="b";s.board[54]="b";
 s=applyMove(s,"1",16).state;s=applyMove(s,"1",2).state;
 assert.equal(s.board[2],"R");assert.equal(s.selected,2);assert.equal(s.turn,0);
 s=applyMove(s,"1",20);
 assert.equal(s.state.board[20],"R");assert.equal(s.state.board[11],"");assert.equal(s.state.turn,1);
});
test("checkers kings can capture backwards",()=>{
 let s=newGame("checkers",a,b);s.board=Array(64).fill("");s.board[27]="R";s.board[36]="b";
 s=applyMove(s,"1",27).state;s=applyMove(s,"1",45);
 assert.equal(s.result,"win");assert.equal(s.winner.id,"1");assert.equal(s.state.board[45],"R");
});
test("boast and challenge replies trigger only on clear phrases",()=>{
 assert.equal(isBragTrigger("اسمي احتل نصف العالم ولا تعرفه ديكتاتور"),true);
 assert.equal(isBragTrigger("من انت؟"),true);assert.equal(isBragTrigger("صباح الخير"),false);
 assert.equal(isChallengeTrigger("أنا بتحداك"),true);assert.equal(isChallengeTrigger("واجهني"),true);assert.equal(isChallengeTrigger("عامل ايه"),false);
});

test("dominoes deals double-six hands and renders seven visual tile buttons",()=>{
 let s=newGame("domino",a,b);assert.equal(s.hands[0].length,7);assert.equal(s.hands[1].length,7);assert.equal(s.stock.length,14);
 const view=renderGame(s);assert.match(view.text,/اضغط على مربع القطعة/);assert.equal(view.keyboard.flat().filter(x=>String(x.callback_data).startsWith("move:select:")).length,7);assert.ok(view.keyboard.flat().every(x=>!String(x.text).includes("|")));
});
test("dominoes rejects illegal ends and non-current players",()=>{
 let s=newGame("domino",a,b);s.chain=[[0,0]];s.hands[0]=[[1,2]];
 assert.throws(()=>applyMove(s,"1","tile:0:left"),/لا تطابق/);
 assert.throws(()=>applyMove(s,"2","draw"),/ليس دورك/);
});
test("dominoes wins when a player empties their hand",()=>{
 let s=newGame("domino",a,b);s.chain=[[2,3]];s.hands[0]=[[3,5]];s.hands[1]=[[1,1]];
 const r=applyMove(s,"1","tile:0:right");assert.equal(r.result,"win");assert.equal(r.winner.id,"1");assert.deepEqual(r.state.chain.at(-1),[3,5]);
});
test("hide-and-seek uses unique numbered boxes without showing hiding assignments",()=>{
 let s=startHideSeek(joinHideSeek(createHideSeek(a),b),"1");
 s=chooseHideBox(s,"1",2);s=chooseHideBox(s,"2",5);assert.equal(s.phase,"search");
 assert.throws(()=>chooseHideBox(s,"1",3));
 const view=renderHideSeek(s);assert.ok(!view.text.includes("صندوق 2"));assert.ok(!view.text.includes("صندوق 5"));
 const found=searchHideBox(s,"2",2);assert.equal(found.foundPlayer.id,"1");assert.equal(found.state.found.length,1);
});
test("hide-and-seek ends after every participant is found",()=>{
 let s=startHideSeek(joinHideSeek(createHideSeek(a),b),"1");s=chooseHideBox(s,"1",1);s=chooseHideBox(s,"2",2);
 s=searchHideBox(s,"1",1).state;s=searchHideBox(s,"2",2).state;assert.equal(s.phase,"finished");
});

test("memory alternates turns after a miss but keeps the turn after a pair",()=>{
 let s=newGame("memory",a,b);
 const first=0,miss=s.cards.findIndex((v,i)=>i!==first&&v!==s.cards[first]);
 s=applyMove(s,"1",first).state;s=applyMove(s,"1",miss).state;
 assert.equal(s.turn,1);assert.equal(s.revealed.length,2);
 const pair=s.cards.findIndex((v,i)=>i!==0&&v===s.cards[0]&&!s.matched.includes(i));
 s=applyMove(s,"2",pair).state;
 const mate=s.cards.findIndex((v,i)=>i!==pair&&v===s.cards[pair]&&!s.matched.includes(i));
 s=applyMove(s,"2",mate).state;
 assert.equal(s.turn,1);assert.equal(s.matched.length,2);
});
test("dominoes orients tiles correctly at both ends",()=>{
 let s=newGame("domino",a,b);s.chain=[[2,3]];s.hands[0]=[[2,5],[4,4]];
 s=applyMove(s,"1","tile:0:left").state;assert.deepEqual(s.chain[0],[5,2]);
 s.hands[1]=[[3,6]];s=applyMove(s,"2","tile:0:right").state;assert.deepEqual(s.chain.at(-1),[3,6]);
});

test("dominoes shows actual visual tiles that can be selected to play",()=>{
 const view=renderGame(newGame("domino",a,b));
 assert.ok(view.keyboard.flat().some(x=>x.callback_data==="move:select:0"));
 assert.ok(view.keyboard.flat().every(x=>!String(x.callback_data).startsWith("peek:")));
 assert.ok(view.keyboard.flat().every(x=>!String(x.text).includes("|")));
});

test("dominoes still offers draw or pass when the hand has no legal move",()=>{
 const s=newGame("domino",a,b);s.chain=[[2,2]];s.hands[0]=[[0,0],[1,1]];s.stock=[[2,3]];
 const view=renderGame(s);
 assert.ok(view.keyboard.flat().some(x=>x.callback_data==="move:draw"));
 assert.ok(view.keyboard.flat().some(x=>x.callback_data==="move:select:0"));
});

test("Snakes and Ladders records each step and a ladder transition",()=>{
 let s=newGame("snakes",a,b);s.started=true;
 const original=Math.random;Math.random=()=>0;
 try{
  const r=applyMove(s,"1","roll");
  assert.deepEqual(r.state.lastRoll.path,[1]);
  assert.equal(r.state.lastRoll.landed,1);
  assert.deepEqual(r.state.lastRoll.transition,{type:"ladder",from:1,to:38});
  assert.equal(r.state.positions[0],38);
 }finally{Math.random=original;}
});
test("Snakes and Ladders records ordinary movement squares",()=>{
 let s=newGame("snakes",a,b);s.started=true;
 const original=Math.random;Math.random=()=>0.2;
 try{
  const r=applyMove(s,"1","roll");
  assert.deepEqual(r.state.lastRoll.path,[1,2]);
  assert.equal(r.state.lastRoll.transition,null);
  assert.equal(r.state.positions[0],2);
 }finally{Math.random=original;}
});

test("Snakes and Ladders records a snake descent separately from the rolled path",()=>{
 let s=newGame("snakes",a,b);s.started=true;s.positions[0]=15;
 const original=Math.random;Math.random=()=>0;
 try{
  const r=applyMove(s,"1","roll");
  assert.deepEqual(r.state.lastRoll.path,[16]);
  assert.equal(r.state.lastRoll.landed,16);
  assert.deepEqual(r.state.lastRoll.transition,{type:"snake",from:16,to:6});
  assert.equal(r.state.positions[0],6);
 }finally{Math.random=original;}
});

test("domino draw keeps the turn and adds the drawn tile",()=>{
 let s=newGame("domino",a,b);s.chain=[[2,2]];s.hands[0]=[[0,0]];s.stock=[[2,5]];
 const r=applyMove(s,"1","draw");
 assert.equal(r.state.hands[0].length,2);
 assert.equal(r.state.turn,0);
 assert.equal(r.state.lastMove.type,"draw");
});
test("domino blocked round ends after both players pass with no stock",()=>{
 let s=newGame("domino",a,b);s.chain=[[2,2]];s.hands[0]=[[0,0]];s.hands[1]=[[1,1]];s.stock=[];
 s=applyMove(s,"1","draw").state;
 const r=applyMove(s,"2","draw");
 assert.equal(r.result,"win");
 assert.equal(r.winner.id,"1");
});

test("Minesweeper uses a compact 6-by-6 board and a separate flag-mode control",()=>{
 const view=renderGame(newGame("mines",a));
 assert.equal(view.keyboard.length,7);
 assert.equal(view.keyboard[0][0].callback_data,"move:mode");
 assert.ok(view.keyboard.slice(1).every(row=>row.length===6));
 assert.ok(view.keyboard.slice(1).flat().every(x=>x.callback_data.startsWith("move:open:")));
});
test("Minesweeper flag mode toggles and flags without changing turns",()=>{
 let s=newGame("mines",a);
 s=applyMove(s,"1","mode").state;
 assert.equal(s.flagMode,true);
 s=applyMove(s,"1","flag:0").state;
 assert.deepEqual(s.flags,[0]);
 assert.equal(s.turn,0);
});
test("Checkers board buttons distinguish kings from regular pieces",()=>{
 const s=newGame("checkers",a,b);s.board[40]="R";
 const view=renderGame(s);
 assert.equal(view.keyboard[5][0].text,"🔴👑");
});

test("Dominoes renders selectable visual tiles and no text-only peek controls",()=>{
 const view=renderGame(newGame("domino",a,b));
 assert.equal(view.keyboard.flat().filter(x=>String(x.callback_data).startsWith("move:select:")).length,7);
 assert.ok(view.keyboard.flat().every(x=>!String(x.callback_data).startsWith("peek:")));
 assert.ok(view.keyboard.flat().filter(x=>String(x.callback_data).startsWith("move:select:")).every(x=>x.text==="🂠"));
});
test("Dominoes selects a tile and then places it on the selected end",()=>{
 let s=newGame("domino",a,b);s.chain=[[2,3]];s.hands[0]=[[2,5],[0,0]];
 s=applyMove(s,"1","select:0").state;assert.equal(s.selectedTile,0);assert.equal(s.turn,0);
 assert.ok(renderGame(s).keyboard.flat().some(x=>x.callback_data==="move:place:left"));
 s=applyMove(s,"1","place:left").state;assert.deepEqual(s.chain[0],[5,2]);assert.equal(s.selectedTile,null);assert.equal(s.hands[0].length,1);
});
test("Snakes and Ladders exposes exactly one interactive dice button",()=>{
 const s=newGame("snakes",a,b);s.started=true;s.positions=[5,38];
 const view=renderGame(s);
 assert.deepEqual(view.keyboard,[[{text:"🎲 رمي النرد",callback_data:"move:roll"}]]);
 assert.equal(view.text,"\u2060");
});
test("Snakes routes follow every board square between both endpoints",()=>{
 for(const [start,end] of [[1,38],[28,84],[98,78],[16,6]]){
  const route=getSnakesRouteSquares(start,end);
  assert.equal(route[0],start);assert.equal(route.at(-1),end);
  assert.ok(route.length>=Math.max(1,Math.abs(start-end)/10));
  assert.ok(route.every(n=>Number.isInteger(n)&&n>=1&&n<=100));
 }
});
test("Snakes image renderer returns a valid PNG board",async()=>{
 const s=newGame("snakes",a,b);s.started=true;s.positions=[5,38];
 const png=await renderSnakesPng(s);
 assert.deepEqual([...png.slice(0,8)],[137,80,78,71,13,10,26,10]);
 assert.equal(new DataView(png.buffer,png.byteOffset,png.byteLength).getUint32(16),720);
 assert.equal(new DataView(png.buffer,png.byteOffset,png.byteLength).getUint32(20),820);
});
test("Snakes image changes when a pawn moves",async()=>{
 const s=newGame("snakes",a,b);s.started=true;s.positions=[5,38];
 const before=await renderSnakesPng(s);s.positions[0]=6;
 const after=await renderSnakesPng(s);
 assert.notDeepEqual([...before],[...after]);
});


test("GIF encoder creates a valid GIF89a animation container",()=>{
 const frameA={pixels:Uint8Array.from([255,0,0,255,0,255,0,255,0,0,255,255,255,255,255,255]),delay:10};
 const frameB={pixels:Uint8Array.from([0,0,255,255,255,0,0,255,255,255,255,255,0,255,0,255]),delay:20};
 const gif=encodeGifFrames(2,2,[frameA,frameB]);
 assert.equal(String.fromCharCode(...gif.slice(0,6)),"GIF89a");
 assert.equal(gif.at(-1),0x3B);
 assert.ok(gif.length>40);
});

test("Snakes renderer creates an animated GIF from a board and pawn route",async()=>{
 const state=newGame("snakes",a,b);state.started=true;
 const gif=await renderSnakesGif(state,[{player:0,from:0,to:2,path:[1,2],transition:null}]);
 assert.equal(String.fromCharCode(...gif.slice(0,6)),"GIF89a");
 assert.equal(gif.at(-1),0x3B);
 assert.ok(gif.length>1000);
});
