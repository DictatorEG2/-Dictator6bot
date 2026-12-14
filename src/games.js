import { Chess } from "chess.js";

export const GAME_TYPES = {
 chess:{name:"الشطرنج ♟️",help:"حرّك قطعك بالتناوب حتى تحقق كش مات. اضغط القطعة ثم المربع المطلوب."},
 xo:{name:"XO ❌⭕",help:"ضع ثلاثة رموز متتالية أفقيًا أو رأسيًا أو قطريًا للفوز."},
 connect4:{name:"أربعة على التوالي 🔴🟡",help:"اختر عمودًا لإسقاط قرصك؛ أول من يصنع أربعة متتالية يفوز."},
 checkers:{name:"الداما ⚫🔴",help:"حرّك قطعك قطريًا واقفز فوق قطع الخصم لالتقاطها."},
 dots:{name:"النقاط والمربعات ✏️",help:"ارسم خطًا بين نقطتين؛ من يُكمل مربعًا يأخذه ويلعب مرة أخرى."},
 battleship:{name:"معركة السفن 🚢",help:"اختر خانات شبكة خصمك المخفية وأغرق سفنه لتفوز."},
 word:{name:"تخمين الكلمات 🔤",help:"خمّن حروف الكلمة من التلميح قبل نفاد المحاولات."}
};
const copy=x=>JSON.parse(JSON.stringify(x));
function line(board,mark,n,rows,cols){
 const dirs=[[0,1],[1,0],[1,1],[1,-1]];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(board[r*cols+c]===mark)for(const d of dirs){
  let k=0;while(k<n&&r+d[0]*k>=0&&r+d[0]*k<rows&&c+d[1]*k>=0&&c+d[1]*k<cols&&board[(r+d[0]*k)*cols+c+d[1]*k]===mark)k++;
  if(k>=n)return true;
 }return false;
}
export function newGame(type,p1,p2){
 const base={type,players:[p1,p2],turn:0};
 if(type==="xo")return {...base,board:Array(9).fill("")};
 if(type==="connect4")return {...base,board:Array(42).fill("")};
 if(type==="chess")return {...base,fen:new Chess().fen(),selected:null};
 if(type==="checkers"){const board=Array(64).fill("");for(let r=0;r<3;r++)for(let c=0;c<8;c++)if((r+c)%2)board[r*8+c]="b";for(let r=5;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2)board[r*8+c]="r";return {...base,board,selected:null};}
 if(type==="dots")return {...base,lines:[],boxOwners:Array(9).fill(""),dots:4};
 if(type==="battleship"){const ships=[Array(25).fill(false),Array(25).fill(false)];for(const s of [1,7,13,19,22])ships[0][s]=true;for(const s of [2,8,14,18,23])ships[1][s]=true;return {...base,ships,shots:[Array(25).fill(false),Array(25).fill(false)]};}
 if(type==="word"){const words=[["قمر","شيء نراه في السماء ليلًا"],["مدرسة","مكان نتعلم فيه"],["مفتاح","نستخدمه لفتح الباب"],["تفاحة","فاكهة قد تكون حمراء"],["حاسوب","جهاز للعمل والتعلم"]];const w=words[Math.floor(Math.random()*words.length)];return {...base,answer:w[0],hint:w[1],guessed:[],mistakes:0};}
 throw Error("لعبة غير معروفة");
}
export function applyMove(state,playerId,action){
 const s=copy(state),idx=s.players.findIndex(p=>String(p.id)===String(playerId));
 if(idx<0||idx!==s.turn)throw Error("ليس دورك الآن");
 const mark=idx===0?"X":"O";
 if(s.type==="xo"){
  const n=Number(action);if(!Number.isInteger(n)||n<0||n>8||s.board[n])throw Error("الخانة غير متاحة");s.board[n]=mark;
  if(line(s.board,mark,3,3,3))return {state:s,result:"win",winner:s.players[idx]};
  if(s.board.every(Boolean))return {state:s,result:"draw"};
 }else if(s.type==="connect4"){
  const c=Number(action);if(!Number.isInteger(c)||c<0||c>6)throw Error("عمود غير صحيح");let r=-1;for(let y=5;y>=0;y--)if(!s.board[y*7+c]){r=y;break;}if(r<0)throw Error("العمود ممتلئ");
  s.board[r*7+c]=idx===0?"🔴":"🟡";if(line(s.board,s.board[r*7+c],4,6,7))return {state:s,result:"win",winner:s.players[idx]};if(s.board.every(Boolean))return {state:s,result:"draw"};
 }else if(s.type==="chess"){
  const ch=new Chess(s.fen);if(!s.selected){const p=ch.get(action);if(!p||p.color!==(idx===0?"w":"b"))throw Error("اختر قطعة من قطعك");s.selected=action;return {state:s};}
  try{ch.move({from:s.selected,to:action,promotion:"q"});}catch{s.selected=null;return {state:s,message:"نقلة غير قانونية"};}
  s.fen=ch.fen();s.selected=null;if(ch.isCheckmate())return {state:s,result:"win",winner:s.players[idx]};if(ch.isDraw())return {state:s,result:"draw"};
 }else if(s.type==="checkers"){
  const to=Number(action);if(!Number.isInteger(to)||to<0||to>63)throw Error("خانة غير صحيحة");
  if(s.selected===null){if(s.board[to]!== (idx===0?"r":"b"))throw Error("اختر قطعة من قطعك");s.selected=to;return {state:s};}
  const from=s.selected,fr=Math.floor(from/8),fc=from%8,tr=Math.floor(to/8),tc=to%8,step=idx===0?-1:1,piece=s.board[from];
  if(s.board[to]||Math.abs(tc-fc)!==Math.abs(tr-fr)||Math.abs(tc-fc)>2||Math.abs(tc-fc)<1)throw Error("نقلة غير متاحة");
  if(Math.abs(tr-fr)===2){const mid=((fr+tr)/2)*8+(fc+tc)/2;if(!s.board[mid]||s.board[mid].toLowerCase()===piece.toLowerCase())throw Error("لا توجد قطعة خصم للقفز");s.board[mid]="";}
  else if(tr-fr!==step)throw Error("اتجاه غير صحيح");
  s.board[to]=piece;s.board[from]="";if(idx===0&&tr===0)s.board[to]="R";if(idx===1&&tr===7)s.board[to]="B";s.selected=null;
  if(!s.board.some(x=>x.toLowerCase()===(idx===0?"b":"r")))return {state:s,result:"win",winner:s.players[idx]};
 }else if(s.type==="dots"){
  const [a,b]=String(action).split("-").map(Number);if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b>15||Math.abs(a-b)!==1&&Math.abs(a-b)!==4)throw Error("خط غير صالح");
  const key=[Math.min(a,b),Math.max(a,b)].join("-");if(s.lines.includes(key))throw Error("الخط موجود بالفعل");s.lines.push(key);
  const edges=(r,c)=>[[r*4+c,(r*4+c)+1],[(r+1)*4+c,(r+1)*4+c+1],[r*4+c,(r+1)*4+c],[(r*4+c)+1,(r+1)*4+c+1]];
  let scored=0;for(let r=0;r<3;r++)for(let c=0;c<3;c++){const i=r*3+c;if(!s.boxOwners[i]&&edges(r,c).every(e=>s.lines.includes(e.sort((x,y)=>x-y).join("-")))){s.boxOwners[i]=idx===0?"X":"O";scored++;}}
  if(s.lines.length===24){const x=s.boxOwners.filter(v=>v==="X").length,o=s.boxOwners.filter(v=>v==="O").length;return {state:s,result:x===o?"draw":"win",winner:x===o?null:s.players[x>o?0:1]};}
  if(scored)s.turn=idx; 
 }else if(s.type==="battleship"){
  const n=Number(action);if(!Number.isInteger(n)||n<0||n>24||s.shots[idx][n])throw Error("خانة غير صالحة أو تم استهدافها");s.shots[idx][n]=true;
  const opponent=1-idx;if(s.ships[opponent].every((v,i)=>!v||s.shots[idx][i]))return {state:s,result:"win",winner:s.players[idx]};
 }else if(s.type==="word"){
  const ch=String(action);if([...ch].length!==1||s.guessed.includes(ch))throw Error("اختر حرفًا جديدًا");s.guessed.push(ch);if(!s.answer.includes(ch))s.mistakes++;
  if([...s.answer].every(c=>s.guessed.includes(c)))return {state:s,result:"win",winner:s.players[idx]};
  if(s.mistakes>=6)return {state:s,result:"win",winner:s.players[1-idx]};
 }
 s.turn=1-s.turn;return {state:s};
}
export function renderGame(s){
 const turn=s.players[s.turn].name;
 if(s.type==="xo")return {text:"❌⭕ XO\\nالدور: "+turn+"\\n"+[0,1,2].map(r=>s.board.slice(r*3,r*3+3).map(v=>v||"▫️").join("")).join("\\n"),keyboard:[0,1,2].map(r=>s.board.slice(r*3,r*3+3).map((v,c)=>({text:v||"▫️",callback_data:"move:"+(r*3+c)})))};
 if(s.type==="connect4")return {text:"🔴🟡 أربعة على التوالي\\nالدور: "+turn+"\\n"+[0,1,2,3,4,5].map(r=>s.board.slice(r*7,r*7+7).map(v=>v||"⚪").join("")).join("\\n"),keyboard:[[0,1,2,3,4,5,6].map(c=>({text:String(c+1),callback_data:"move:"+c}))]};
 if(s.type==="chess"){const ch=new Chess(s.fen),b=ch.board(),sym={wp:"♙",wn:"♘",wb:"♗",wr:"♖",wq:"♕",wk:"♔",bp:"♟",bn:"♞",bb:"♝",br:"♜",bq:"♛",bk:"♚"};return {text:"♟️ الشطرنج\\nالدور: "+turn+(s.selected?"\\nالقطعة المختارة: "+s.selected:""),keyboard:b.map((row,r)=>row.map((p,c)=>({text:p?sym[p.color+p.type]:"·",callback_data:"move:"+String.fromCharCode(97+c)+(8-r)})))};}
 if(s.type==="checkers")return {text:"⚫🔴 الداما\\nالدور: "+turn+"\\n"+[0,1,2,3,4,5,6,7].map(r=>s.board.slice(r*8,r*8+8).map(v=>v?"●":"▫️").join("")).join("\\n"),keyboard:Array.from({length:8},(_,r)=>s.board.slice(r*8,r*8+8).map((v,c)=>({text:v?"●":"·",callback_data:"move:"+(r*8+c)})))};
 if(s.type==="dots"){const rows=[];for(let r=0;r<4;r++){rows.push(Array.from({length:4},(_,c)=>({text:"•",callback_data:"noop"})));if(r<3)rows.push(Array.from({length:3},(_,c)=>({text:"─",callback_data:"move:"+(r*4+c)+"-"+(r*4+c+1)})));}return {text:"✏️ النقاط والمربعات\\nالدور: "+turn+"\\nالمربعات: "+s.boxOwners.filter(Boolean).length+"/9",keyboard:rows};}
 if(s.type==="battleship")return {text:"🚢 معركة السفن\\nالدور: "+turn+"\\nاختر خانة لاستهدافها:",keyboard:Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>({text:s.shots[s.turn][r*5+c]?(s.ships[1-s.turn][r*5+c]?"💥":"🌊"):"▫️",callback_data:"move:"+(r*5+c)})))};
 if(s.type==="word"){const letters=["ا","ب","ت","ث","ج","ح","خ","د","ر","س","ش","ص","ع","ف","ق","ك","ل","م","ن","ه","و","ي"];return {text:"🔤 تخمين الكلمات\\nالتلميح: "+s.hint+"\\nالكلمة: "+[...s.answer].map(c=>s.guessed.includes(c)?c:"＿").join(" ")+"\\nالأخطاء: "+s.mistakes+"/6\\nالدور: "+turn,keyboard:Array.from({length:3},(_,r)=>letters.slice(r*8,r*8+8).map(c=>({text:s.guessed.includes(c)?"·":c,callback_data:"move:"+c}))) };}
 return {text:"لعبة",keyboard:[]};
}