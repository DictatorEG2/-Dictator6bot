import { Chess } from "chess.js";

export const GAME_TYPES = {
  chess: { name: "الشطرنج ♟️", help: "حرّك قطعك بالتناوب حتى تحقق كش مات. اضغط القطعة ثم مربع النقل." },
  xo: { name: "XO ❌⭕", help: "كوّن ثلاثة رموز متتالية أفقيًا أو رأسيًا أو قطريًا للفوز." },
  connect4: { name: "أربعة على التوالي 🔴🟡", help: "اختر عمودًا لإسقاط قرصك؛ أول من يصنع أربعة متتالية يفوز." },
  checkers: { name: "الداما ⚫🔴", help: "حرّك قطعك قطريًا واقفز فوق قطع الخصم لالتقاطها. التقط كل قطعه للفوز." },
  dots: { name: "النقاط والمربعات ✏️", help: "اختر خطًا بين نقطتين؛ من يُكمل مربعًا يأخذه ويلعب مرة أخرى." },
  battleship: { name: "معركة السفن 🚢", help: "استهدف خانات شبكة خصمك المخفية. أغرق سفنه كلها لتفوز." },
  word: { name: "المشنقة 🔤", help: "خمّن حروف الكلمة من التلميح قبل نفاد محاولاتك." },
  ludo: { name: "لودو 🎲", help: "أخرج قطعك برمية 6، وحرّكها حتى تصل إلى البيت قبل خصمك." },
  mines: { name: "كاسحة الألغام 💣", help: "افتح الخانات الآمنة واستخدم الأرقام لمعرفة أماكن الألغام." },
  mastermind: { name: "فك الشفرة 🧠", help: "اكتشف تسلسل الألوان السري خلال 10 محاولات." },
  memory: { name: "لعبة الذاكرة 🃏", help: "اكشف البطاقات وابحث عن الأزواج المتطابقة." },
  rps: { name: "حجر ورقة مقص ✊", help: "اختر حجرًا أو ورقة أو مقصًا وتغلب على خصمك." },
  penalties: { name: "ضربات الجزاء ⚽", help: "سدّد واختر اتجاه التسديدة، ثم احرس المرمى وتوقع اتجاه خصمك بالأسهم." },
  snakes: { name: "السلم والثعبان 🐍🪜", help: "ارمِ النرد واصعد السلالم؛ احذر الثعابين! أول لاعب يصل إلى 100 يفوز. من 2 إلى 4 لاعبين." }
};

const clone = value => JSON.parse(JSON.stringify(value));
const other = i => 1 - i;

export function activateGame(state) {
  const s=clone(state);
  if (s.type === "snakes" || s.type === "ludo") s.started = true;
  return s;
}

function hasLine(board, mark, needed, rows, cols) {
  for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    for (let r=0; r<rows; r++) for (let c=0; c<cols; c++) {
      let count=0;
      while (count<needed && r+dr*count>=0 && r+dr*count<rows &&
        c+dc*count>=0 && c+dc*count<cols &&
        board[(r+dr*count)*cols+c+dc*count]===mark) count++;
      if (count===needed) return true;
    }
  }
  return false;
}

function makeFleet() {
  const board=Array(25).fill(false);
  for (const length of [3,2,2]) {
    let placed=false, attempts=0;
    while (!placed && attempts++<200) {
      const horizontal=Math.random()<0.5;
      const row=Math.floor(Math.random()*(horizontal?5:6-length+1));
      const col=Math.floor(Math.random()*(horizontal?6-length+1:5));
      const cells=Array.from({length},(_,i)=>(row+(horizontal?0:i))*5+col+(horizontal?i:0));
      if (cells.every(n=>!board[n])) { cells.forEach(n=>board[n]=true); placed=true; }
    }
    if (!placed) throw new Error("تعذر تجهيز أسطول السفن");
  }
  return board;
}

export function newGame(type, p1, p2) {
  const base={type,players:p2?[p1,p2]:[p1],turn:0};
  if(type==="xo") return {...base,board:Array(9).fill("")};
  if(type==="connect4") return {...base,board:Array(42).fill("")};
  if(type==="chess") return {...base,fen:new Chess().fen(),selected:null};
  if(type==="checkers") {
    const board=Array(64).fill("");
    for(let r=0;r<3;r++) for(let c=0;c<8;c++) if((r+c)%2) board[r*8+c]="b";
    for(let r=5;r<8;r++) for(let c=0;c<8;c++) if((r+c)%2) board[r*8+c]="r";
    return {...base,board,selected:null};
  }
  if(type==="dots") return {...base,lines:[],boxOwners:Array(9).fill("")};
  if(type==="battleship") return {...base,ships:[makeFleet(),makeFleet()],shots:[Array(25).fill(false),Array(25).fill(false)],lastShot:null};
  if(type==="snakes") return {...base,positions:[0,0],started:false,lastRoll:null,lastMove:null,
    snakesMap:{16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78},
    ladders:{1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100}};
  if(type==="word") {
    const words=[["قمر","شيء نراه في السماء ليلًا"],["مدرسة","مكان نتعلم فيه"],["مفتاح","نستخدمه لفتح الباب"],["تفاحة","فاكهة قد تكون حمراء"],["حاسوب","جهاز للعمل والتعلم"],["مكتبة","مكان مليء بالكتب"],["طائرة","وسيلة نقل تطير"],["برتقال","فاكهة حمضية"]];
    const [answer,hint]=words[Math.floor(Math.random()*words.length)];
    return {...base,answer,hint,guessed:[],mistakes:0};
  }
  if(type==="ludo") return {...base,tokens:[[-1,-1,-1,-1],[-1,-1,-1,-1]],dice:null,finished:[0,0],trackLength:52,homeLength:6,started:false};
  if(type==="mines") {
    const cells=36,mines=[];
    while(mines.length<6){const n=Math.floor(Math.random()*cells);if(!mines.includes(n))mines.push(n);}
    const counts=Array(cells).fill(0);
    for(const n of mines)for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){const y=Math.floor(n/6)+r,x=n%6+c;if(y>=0&&y<6&&x>=0&&x<6)counts[y*6+x]++;}
    return {...base,mines,counts,opened:[],flags:[],flagMode:false,safeLeft:30};
  }
  if(type==="mastermind") return {...base,secret:Array.from({length:4},()=>Math.floor(Math.random()*6)),draft:[],guesses:[],maxGuesses:10};
  if(type==="memory") {const cards=Array.from({length:12},(_,i)=>i).flatMap(i=>[i,i]);for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}return {...base,cards,revealed:[],matched:[],moves:0};}
  if(type==="domino") {const deck=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)deck.push([a,b]);for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return {...base,hands:[deck.splice(0,7),deck.splice(0,7)],stock:deck,chain:[],passes:0,lastMove:null,selectedTile:null};}
  if(type==="rps") return {...base,choices:[null,null],round:1,wins:[0,0]};
  if(type==="penalties") return {...base,phase:"shoot",round:1,shots:0,scores:[0,0],shotDirection:null,shooter:null,lastShot:null};
  throw new Error("لعبة غير معروفة");
}

function checkersMoves(board, idx, fromOnly=null) {
  const mine=idx===0?"r":"b",enemy=idx===0?"b":"r",forward=idx===0?-1:1;
  const captures=[],moves=[];
  for(let from=0;from<64;from++) {
    if(fromOnly!==null&&from!==fromOnly)continue;
    const piece=board[from];if(!piece||piece.toLowerCase()!==mine)continue;
    const r=Math.floor(from/8),col=from%8,king=piece===piece.toUpperCase();
    for(const dr of (king?[-1,1]:[forward]))for(const dc of [-1,1]) {
      const nr=r+dr,nc=col+dc;if(nr<0||nr>7||nc<0||nc>7)continue;
      const adjacent=nr*8+nc;
      if(board[adjacent]?.toLowerCase()===enemy) {
        const jr=r+2*dr,jc=col+2*dc;
        if(jr>=0&&jr<8&&jc>=0&&jc<8&&!board[jr*8+jc])captures.push([from,jr*8+jc]);
      } else if(!board[adjacent]) moves.push([from,adjacent]);
    }
  }
  return captures.length?captures:moves;
}
function dotsBoxesForEdge(edge) {
  if(edge<12) {
    const r=Math.floor(edge/3),c=edge%3;
    return [r>0?(r-1)*3+c:-1,r<3?r*3+c:-1].filter(n=>n>=0);
  }
  const n=edge-12,r=Math.floor(n/4),c=n%4;
  return [c>0?r*3+c-1:-1,c<3?r*3+c:-1].filter(n=>n>=0);
}

export function applyMove(state, playerId, action) {
  const s=clone(state);
  const idx=s.players.findIndex(p=>String(p.id)===String(playerId));
  if(idx<0 || idx!==s.turn) throw new Error("ليس دورك الآن");
  const mark=idx===0?"X":"O";
  let keepTurn=false;

  if(s.type==="xo") {
    const n=Number(action);
    if(!Number.isInteger(n)||n<0||n>8||s.board[n]) throw new Error("الخانة غير متاحة");
    s.board[n]=mark;
    if(hasLine(s.board,mark,3,3,3)) return {state:s,result:"win",winner:s.players[idx]};
    if(s.board.every(Boolean)) return {state:s,result:"draw"};
  } else if(s.type==="connect4") {
    const col=Number(action);
    if(!Number.isInteger(col)||col<0||col>6) throw new Error("عمود غير صحيح");
    let row=-1;
    for(let r=5;r>=0;r--) if(!s.board[r*7+col]) {row=r;break;}
    if(row<0) throw new Error("العمود ممتلئ");
    const disc=idx===0?"🔴":"🟡";
    s.board[row*7+col]=disc;
    if(hasLine(s.board,disc,4,6,7)) return {state:s,result:"win",winner:s.players[idx]};
    if(s.board.every(Boolean)) return {state:s,result:"draw"};
  } else if(s.type==="chess") {
    const chess=new Chess(s.fen),pieceAt=chess.get(action),ownColor=idx===0?"w":"b";
    if(!s.selected) {
      if(!pieceAt||pieceAt.color!==ownColor) throw new Error("اختر قطعة من قطعك");
      s.selected=action;
      return {state:s};
    }
    if(action===s.selected){s.selected=null;return {state:s,message:"تم إلغاء اختيار القطعة."};}
    if(pieceAt?.color===ownColor){s.selected=action;return {state:s,message:"تم اختيار القطعة الجديدة."};}
    try { chess.move({from:s.selected,to:action,promotion:"q"}); }
    catch { return {state:s,message:"هذه الخانة ليست حركة قانونية. اختر إحدى الخانات المضيئة."}; }
    s.fen=chess.fen();s.selected=null;
    if(chess.isCheckmate()) return {state:s,result:"win",winner:s.players[idx]};
    if(chess.isDraw()) return {state:s,result:"draw"};
  } else if(s.type==="checkers") {
    const to=Number(action);
    if(!Number.isInteger(to)||to<0||to>63) throw new Error("خانة غير صحيحة");
    const available=checkersMoves(s.board,idx,s.selected===null?null:s.selected);
    if(s.selected===null) {
      if(s.board[to]?.toLowerCase()!==(idx===0?"r":"b")) throw new Error("اختر قطعة من قطعك");
      if(!available.some(([from])=>from===to)) throw new Error("هناك أسر إجباري؛ اختر قطعة تستطيع الأسر");
      s.selected=to;return {state:s};
    }
    if(to===s.selected){s.selected=null;return {state:s,message:"تم إلغاء اختيار القطعة."};}
    if(s.board[to]?.toLowerCase()===(idx===0?"r":"b")){
      if(!checkersMoves(s.board,idx).some(([from])=>from===to))throw new Error("هناك أسر إجباري؛ اختر قطعة تستطيع الأسر");
      s.selected=to;return {state:s,message:"تم اختيار قطعة أخرى."};
    }
    const from=s.selected,legal=available.find(([f,t])=>f===from&&t===to);
    if(!legal) throw new Error("نقلة غير قانونية أو يجب إكمال الأسر");
    const fr=Math.floor(from/8),fc=from%8,tr=Math.floor(to/8);
    const piece=s.board[from],wasCapture=Math.abs(tr-fr)===2;
    if(wasCapture)s.board[((fr+tr)/2)*8+(fc+(to%8))/2]="";
    s.board[to]=piece;s.board[from]="";
    if(idx===0&&tr===0)s.board[to]="R";
    if(idx===1&&tr===7)s.board[to]="B";
    if(wasCapture&&checkersMoves(s.board,idx,to).some(([f,t])=>f===to&&Math.abs(Math.floor(t/8)-tr)===2)) {
      s.selected=to;keepTurn=true;
      return {state:s,message:"أكمل الأسر بنفس القطعة."};
    }
    s.selected=null;
    if(!s.board.some(x=>x.toLowerCase()===(idx===0?"b":"r"))) return {state:s,result:"win",winner:s.players[idx]};
    if(checkersMoves(s.board,other(idx)).length===0) return {state:s,result:"win",winner:s.players[idx],message:"لا توجد للخصم حركة قانونية."};
  } else if(s.type==="dots") {
    const edge=Number(action);
    if(!Number.isInteger(edge)||edge<0||edge>23||s.lines.includes(edge)) throw new Error("الخط غير متاح");
    s.lines.push(edge);
    let scored=0;
    for(const box of dotsBoxesForEdge(edge)) if(!s.boxOwners[box]) {
      const r=Math.floor(box/3),c=box%3;
      const top=r*3+c,bottom=(r+1)*3+c,left=12+r*4+c,right=left+1;
      if([top,bottom,left,right].every(e=>s.lines.includes(e))) {s.boxOwners[box]=mark;scored++;}
    }
    if(s.lines.length===24) {
      const x=s.boxOwners.filter(v=>v==="X").length,o=s.boxOwners.filter(v=>v==="O").length;
      return {state:s,result:x===o?"draw":"win",winner:x===o?null:s.players[x>o?0:1]};
    }
    if(scored) keepTurn=true;
  } else if(s.type==="battleship") {
    const cell=Number(action);
    if(!Number.isInteger(cell)||cell<0||cell>24||s.shots[idx][cell]) throw new Error("الخانة غير متاحة أو تم استهدافها من قبل");
    s.shots[idx][cell]=true;
    const enemy=other(idx);
    s.lastShot={player:idx,cell,hit:s.ships[enemy][cell]};
    if(s.ships[enemy].every((occupied,n)=>!occupied||s.shots[idx][n])) return {state:s,result:"win",winner:s.players[idx]};
  } else if(s.type==="snakes") {
    if(!s.started) throw new Error("انتظر حتى يبدأ صاحب التحدي المباراة");
    if(action!=="roll") throw new Error("اضغط زر رمي النرد");
    const roll=1+Math.floor(Math.random()*6),from=s.positions[idx],rawLanding=from+roll;
    let landed=from,transition=null,path=[];
    if(rawLanding<=100){
      path=Array.from({length:roll},(_,step)=>from+step+1);
      landed=rawLanding;
      if(s.ladders[rawLanding]){transition={type:"ladder",from:rawLanding,to:s.ladders[rawLanding]};landed=s.ladders[rawLanding];}
      else if(s.snakesMap[rawLanding]){transition={type:"snake",from:rawLanding,to:s.snakesMap[rawLanding]};landed=s.snakesMap[rawLanding];}
      s.positions[idx]=landed;
    }
    const overshoot=rawLanding>100;
    s.lastRoll={player:idx,roll,from,to:landed,landed:rawLanding<=100?rawLanding:from,overshoot,path,transition};
    if(landed===100)return {state:s,result:"win",winner:s.players[idx]};
  } else if(s.type==="domino") {
    if(action.startsWith("select:")){
      const tileIndex=Number(action.slice(7));
      if(!Number.isInteger(tileIndex)||!s.hands[idx][tileIndex])throw new Error("هذه القطعة غير موجودة");
      s.selectedTile=tileIndex;keepTurn=true;
    } else if(action==="draw") {
      const legal=s.hands[idx].some(([a,b])=>!s.chain.length||a===s.chain[0][0]||b===s.chain[0][0]||a===s.chain.at(-1)[1]||b===s.chain.at(-1)[1]);
      if(legal)throw new Error("لديك قطعة يمكن لعبها");
      if(s.stock.length){s.hands[idx].push(s.stock.pop());s.lastMove={player:idx,type:"draw"};s.selectedTile=null;keepTurn=true;}
      else {s.passes++;s.lastMove={player:idx,type:"pass"};s.selectedTile=null;if(s.passes>=s.players.length){const totals=s.hands.map(hand=>hand.reduce((sum,t)=>sum+t[0]+t[1],0));if(totals[0]===totals[1])return {state:s,result:"draw"};const winnerIndex=totals[0]<totals[1]?0:1;return {state:s,result:"win",winner:s.players[winnerIndex]};}}
    } else {
      const legacy=String(action).match(/^tile:(\d+):(start|left|right)$/),place=String(action).match(/^place:(start|left|right)$/);
      const tileIndex=legacy?Number(legacy[1]):s.selectedTile,side=legacy?legacy[2]:place?.[1],tile=s.hands[idx][tileIndex];
      if(!tile||!side)throw new Error("اختر قطعة من يدك ثم حدد مكان وضعها");
      let oriented=tile.slice();
      if(!s.chain.length){if(side!=="start")throw new Error("ابدأ السلسلة بقطعة");s.chain.push(oriented);}
      else if(side==="left"&&tile.includes(s.chain[0][0])){if(oriented[0]===s.chain[0][0])oriented.reverse();s.chain.unshift(oriented);}
      else if(side==="right"&&tile.includes(s.chain.at(-1)[1])){if(oriented[1]===s.chain.at(-1)[1])oriented.reverse();s.chain.push(oriented);}
      else throw new Error("القطعة لا تطابق الطرف المحدد");
      s.hands[idx].splice(tileIndex,1);s.selectedTile=null;s.passes=0;s.lastMove={player:idx,type:"play"};
      if(!s.hands[idx].length)return {state:s,result:"win",winner:s.players[idx]};
    }
  } else if(s.type==="word") {
    const letter=String(action);
    if([...letter].length!==1||s.guessed.includes(letter)) throw new Error("اختر حرفًا جديدًا");
    s.guessed.push(letter);
    if(!s.answer.includes(letter)) s.mistakes++;
    if([...s.answer].every(ch=>s.guessed.includes(ch))) return {state:s,result:"win",winner:s.players[idx]};
    if(s.mistakes>=6) return {state:s,result:"win",winner:s.players[other(idx)]};
  } else if(s.type==="ludo") {
    if(action==="roll") {
      if(s.dice!==null) throw new Error("حرّك قطعة النرد أولًا");
      s.dice=1+Math.floor(Math.random()*6);
      const can=s.tokens[idx].some(p=>p===-1?s.dice===6:p+s.dice<=57);
      if(!can){s.dice=null;s.turn=(idx+1)%s.players.length;keepTurn=true;}
      else keepTurn=true;
    } else {
      if(s.dice===null) throw new Error("ارمِ النرد أولًا");
      const token=Number(String(action).replace("token:",""));
      if(!Number.isInteger(token)||token<0||token>3)throw new Error("قطعة غير صحيحة");
      const old=s.tokens[idx][token],dice=s.dice;
      if(old===-1&&dice!==6)throw new Error("تحتاج إلى 6 لإخراج القطعة");
      const next=old===-1?0:old+dice;
      if(next>57)throw new Error("تحتاج رقمًا مضبوطًا للوصول إلى البيت");
      s.tokens[idx][token]=next;s.dice=null;
      let captured=false;
      if(next<52){
        const absolute=(next+(idx*13))%52,safe=[0,8,13,21,26,34,39,47];
        if(!safe.includes(absolute))for(let p=0;p<s.players.length;p++)if(p!==idx)for(let t=0;t<4;t++){
          const op=s.tokens[p][t];if(op>=0&&op<52&&(op+(p*13))%52===absolute){s.tokens[p][t]=-1;captured=true;}
        }
      }
      if(s.tokens[idx].every(p=>p===57))return {state:s,result:"win",winner:s.players[idx]};
      if(dice===6||captured)keepTurn=true;
    }
  } else if(s.type==="mines") {
    const [kind,raw]=String(action).split(":");
    if(kind==="mode"){s.flagMode=!s.flagMode;keepTurn=true;}
    else {
      const n=Number(raw);
      if(!Number.isInteger(n)||n<0||n>=36)throw new Error("اختر خانة صحيحة");
      if(kind==="flag"){
        if(s.opened.includes(n))throw new Error("الخانة مفتوحة بالفعل");
        s.flags=s.flags.includes(n)?s.flags.filter(x=>x!==n):[...s.flags,n];keepTurn=true;
      } else if(kind==="open"){
        if(s.opened.includes(n)||s.flags.includes(n))throw new Error("الخانة غير متاحة");
        if(s.mines.includes(n)){s.opened.push(n);return {state:s,result:"loss",loser:s.players[idx],message:"💥 انفجر لغم! انتهت الجولة."};}
        const queue=[n];
        while(queue.length){
          const cell=queue.shift();if(s.opened.includes(cell)||s.mines.includes(cell))continue;
          s.opened.push(cell);
          if(s.counts[cell]===0){const row=Math.floor(cell/6),col=cell%6;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const y=row+dr,x=col+dc,next=y*6+x;if(y>=0&&y<6&&x>=0&&x<6&&!s.opened.includes(next)&&!s.mines.includes(next))queue.push(next);}}
        }
        if(s.opened.length>=30)return {state:s,result:"win",winner:s.players[idx]};
        keepTurn=true;
      } else throw new Error("أمر غير معروف");
    }
  } else if(s.type==="mastermind") {
    const [kind,raw]=String(action).split(":");
    if(kind==="color"){
      const color=Number(raw);if(!Number.isInteger(color)||color<0||color>5)throw new Error("لون غير صحيح");
      if(s.draft.length>=4)throw new Error("اكتملت الشفرة؛ اضغط إرسال");
      s.draft.push(color);keepTurn=true;
    } else if(action==="undo"){s.draft.pop();keepTurn=true;}
    else if(action==="submit"){
      if(s.draft.length!==4)throw new Error("اختر أربعة ألوان أولًا");
      const guess=s.draft.slice(),secret=s.secret.slice();let exact=0,near=0;
      for(let i=0;i<4;i++)if(guess[i]===secret[i]){exact++;secret[i]=-1;guess[i]=-2;}
      for(const n of guess){const j=secret.indexOf(n);if(j>=0){near++;secret[j]=-1;}}
      s.guesses.push({guess:s.draft.slice(),exact,near});s.draft=[];
      if(exact===4)return {state:s,result:"win",winner:s.players[idx]};
      if(s.guesses.length>=s.maxGuesses)return {state:s,result:"loss",loser:s.players[idx],message:"انتهت المحاولات. الشفرة كانت: "+s.secret.map(n=>["🔴","🔵","🟢","🟡","🟣","🟠"][n]).join(" ")};
    } else throw new Error("أمر غير معروف");
  } else if(s.type==="memory") {
    const n=Number(action);if(!Number.isInteger(n)||n<0||n>=24||s.matched.includes(n))throw new Error("بطاقة غير متاحة");
    if(s.revealed.length===2)s.revealed=[];
    if(s.revealed.includes(n))throw new Error("البطاقة مكشوفة بالفعل");
    s.revealed.push(n);s.moves++;
    if(s.revealed.length===2){if(s.cards[s.revealed[0]]===s.cards[s.revealed[1]]){s.matched.push(...s.revealed);s.revealed=[];keepTurn=true;}else keepTurn=false;}else keepTurn=true;
    if(s.matched.length===24)return {state:s,result:"win",winner:s.players[idx]};
  } else if(s.type==="penalties") {
    const direction=String(action);
    if(!["left","center","right"].includes(direction))throw new Error("اختر اتجاهًا من الأسهم");
    if(s.phase==="shoot") {
      s.phase="save";s.shotDirection=direction;s.shooter=idx;s.turn=other(idx);keepTurn=true;
    } else {
      if(s.shooter===null||idx===s.shooter)throw new Error("الآن دور حارس المرمى");
      const saved=direction===s.shotDirection;
      if(!saved)s.scores[s.shooter]++;
      s.lastShot={shooter:s.shooter,keeper:idx,shot:s.shotDirection,save:direction,goal:!saved};
      s.shots++;s.phase="shoot";s.shotDirection=null;s.shooter=null;s.round=Math.floor(s.shots/2)+1;
      s.turn=idx;keepTurn=true;
      if(s.shots>=10) {
        if(s.scores[0]===s.scores[1])return {state:s,result:"draw"};
        const winnerIndex=s.scores[0]>s.scores[1]?0:1;
        return {state:s,result:"win",winner:s.players[winnerIndex]};
      }
    }
  } else if(s.type==="game2048") {
    const dir=String(action);if(!["up","down","left","right"].includes(dir))throw new Error("اتجاه غير صحيح");
    const before=s.board.join(",");
    const lines=[];
    for(let k=0;k<4;k++){
      const ids=Array.from({length:4},(_,j)=>dir==="left"?k*4+j:dir==="right"?k*4+3-j:dir==="up"?j*4+k:(3-j)*4+k);
      const vals=ids.map(i=>s.board[i]).filter(Boolean),merged=[];
      for(let j=0;j<vals.length;j++){if(vals[j]===vals[j+1]){merged.push(vals[j]*2);s.score+=vals[j]*2;j++;}else merged.push(vals[j]);}
      while(merged.length<4)merged.push(0);lines.push([ids,merged]);
    }
    for(const [ids,vals] of lines)ids.forEach((id,j)=>s.board[id]=vals[j]);
    if(before===s.board.join(","))throw new Error("لا توجد حركة في هذا الاتجاه");
    const empty=s.board.map((v,i)=>v? -1:i).filter(i=>i>=0);
    if(empty.length){const n=empty[Math.floor(Math.random()*empty.length)];s.board[n]=Math.random()<0.9?2:4;}
    if(s.board.includes(2048))return {state:s,result:"win",winner:s.players[idx]};
    const canMove=s.board.some(v=>!v)||s.board.some((v,i)=>(i%4<3&&v===s.board[i+1])||(Math.floor(i/4)<3&&v===s.board[i+4]));
    if(!canMove)return {state:s,result:"loss",loser:s.players[idx],message:"لا توجد حركات متاحة. انتهت اللعبة."};
    keepTurn=true;
  } else if(s.type==="rps") {
    const choice=String(action);if(!["rock","paper","scissors"].includes(choice))throw new Error("اختيار غير صحيح");
    if(s.choices[idx])throw new Error("اخترت بالفعل");
    s.choices[idx]=choice;
    if(s.choices.every(Boolean)){
      const [a,b]=s.choices;
      const winnerIndex=a===b?null:(a==="rock"&&b==="scissors")||(a==="paper"&&b==="rock")||(a==="scissors"&&b==="paper")?0:1;
      if(winnerIndex!==null)s.wins[winnerIndex]++;
      s.lastRound={round:s.round,choices:[a,b],winner:winnerIndex,draw:winnerIndex===null};
      if(Math.max(...s.wins)>=3)return {state:s,result:"win",winner:s.players[s.wins[0]>s.wins[1]?0:1]};
      s.choices=[null,null];s.round++;
    }
  } else if(s.type==="word") {
    const letter=String(action);
    if([...letter].length!==1||s.guessed.includes(letter)) throw new Error("اختر حرفًا جديدًا");
    s.guessed.push(letter);
    if(!s.answer.includes(letter)) s.mistakes++;
    if([...s.answer].every(ch=>s.guessed.includes(ch))) return {state:s,result:"win",winner:s.players[idx]};
    if(s.mistakes>=6) return {state:s,result:"loss",loser:s.players[idx],message:"انتهت المحاولات. الكلمة: "+s.answer};
  }
  if(!keepTurn) s.turn=(idx+1)%s.players.length;
  return {state:s};
}


export function createHideSeek(host) {
  return {type:"hide",phase:"lobby",hostId:String(host.id),players:[{id:String(host.id),name:host.name}],boxCount:12,hidden:{},found:[],searched:{},status:"active"};
}
export function joinHideSeek(state,player) {
  const s=clone(state),id=String(player.id);
  if(s.phase!=="lobby"||s.players.some(p=>p.id===id)||s.players.length>=15)throw new Error("لا يمكنك الانضمام إلى هذه الجولة");
  s.players.push({id,name:player.name});return s;
}
export function startHideSeek(state,playerId) {
  const s=clone(state);if(s.phase!=="lobby"||String(playerId)!==s.hostId)throw new Error("صاحب الجولة فقط يمكنه البدء");
  if(s.players.length<2)throw new Error("نحتاج لاعبين على الأقل");
  s.boxCount=Math.max(12,Math.min(30,s.players.length*2));s.phase="hide";return s;
}
export function chooseHideBox(state,playerId,box) {
  const s=clone(state),id=String(playerId);
  if(s.phase!=="hide"||!s.players.some(p=>p.id===id)||s.hidden[id]!==undefined)throw new Error("لا يمكنك اختيار صندوق الآن");
  if(!Number.isInteger(box)||box<1||box>s.boxCount||Object.values(s.hidden).includes(box))throw new Error("الصندوق غير متاح");
  s.hidden[id]=box;if(Object.keys(s.hidden).length===s.players.length)s.phase="search";return s;
}
export function searchHideBox(state,playerId,box) {
  const s=clone(state),id=String(playerId);
  if(s.phase!=="search"||!s.players.some(p=>p.id===id))throw new Error("مرحلة البحث غير متاحة");
  if(!Number.isInteger(box)||box<1||box>s.boxCount||(s.searched[id]||[]).includes(box))throw new Error("بحثت في هذا الصندوق بالفعل أو الرقم غير صحيح");
  (s.searched[id]||=[]).push(box);
  const found=Object.entries(s.hidden).find(([pid,n])=>n===box&&!s.found.includes(pid));
  if(found)s.found.push(found[0]);
  if(s.found.length===s.players.length)s.phase="finished";
  return {state:s,foundPlayer:found?s.players.find(p=>p.id===found[0]):null};
}
export function renderHideSeek(s) {
  const status=s.phase==="lobby"?"انضموا إلى الجولة، ثم يبدأ صاحبها.":s.phase==="hide"?"على الجميع اختيار صندوق مختلف والاختباء.":s.phase==="search"?"بدأ البحث! كل لاعب يستطيع البحث في الصناديق.":"انتهت الجولة.";
  let keyboard=[];
  if(s.phase==="lobby")keyboard=[[{text:"➕ انضمام",callback_data:"hidejoin:"+s.id},{text:"▶️ بدء الاختباء",callback_data:"hidestart:"+s.id}]];
  else if(s.phase==="hide"||s.phase==="search")keyboard=Array.from({length:Math.ceil(s.boxCount/6)},(_,r)=>Array.from({length:Math.min(6,s.boxCount-r*6)},(_,c)=>{const n=r*6+c+1;return {text:"📦 "+n,callback_data:(s.phase==="hide"?"hidebox:":"hidesearch:")+s.id+":"+n};}));
  return {text:"🙈 الاختباء والبحث\nاللاعبون: "+s.players.map(p=>p.name).join("، ")+"\nالمختبئون: "+Object.keys(s.hidden).length+"/"+s.players.length+" | المكتشفون: "+s.found.length+"/"+s.players.length+"\nمن تم العثور عليهم: "+(s.found.map(id=>s.players.find(p=>p.id===id)?.name).filter(Boolean).join("، ")||"لا أحد بعد")+"\n"+status,keyboard};
}

function dominoGlyph(tile){
 const a=Math.min(tile[0],tile[1]),b=Math.max(tile[0],tile[1]);
 const index=6*a-(a*(a-1))/2+b;
 return String.fromCodePoint(0x1F032+index*2);
}
function snakesCellCoordinates(square){
 const band=Math.floor((square-1)/10),offset=(square-1)%10;
 return {row:9-band,col:band%2===0?offset:9-offset};
}
function snakesSquareAt(row,col){
 const band=9-row,offset=band%2===0?col:9-col;
 return band*10+offset+1;
}
export function getSnakesRouteSquares(start,end){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||start>100||end<1||end>100)return [];
 let {row:y,col:x}=snakesCellCoordinates(start);
 const target=snakesCellCoordinates(end),dx=Math.abs(target.col-x),sx=x<target.col?1:-1;
 const dy=-Math.abs(target.row-y),sy=y<target.row?1:-1;
 let error=dx+dy;
 const route=[];
 while(true){
  const square=snakesSquareAt(y,x);
  if(route.at(-1)!==square)route.push(square);
  if(x===target.col&&y===target.row)break;
  const twice=2*error;
  if(twice>=dy){error+=dy;x+=sx;}
  if(twice<=dx){error+=dx;y+=sy;}
 }
 return route;
}
function snakesBoardDecorations(s){
 const marks=new Map();
 const mark=(square,key)=>{
  if(!marks.has(square))marks.set(square,{ladderStart:false,ladderEnd:false,ladderBody:false,snakeHead:false,snakeBody:false});
  marks.get(square)[key]=true;
 };
 for(const [low,high] of Object.entries(s.ladders||{})){
  const route=getSnakesRouteSquares(Number(low),Number(high));
  route.forEach((square,index)=>mark(square,index===0?"ladderStart":index===route.length-1?"ladderEnd":"ladderBody"));
 }
 for(const [head,tail] of Object.entries(s.snakesMap||{})){
  const route=getSnakesRouteSquares(Number(head),Number(tail));
  route.forEach((square,index)=>mark(square,index===0?"snakeHead":index===route.length-1?"snakeTail":"snakeBody"));
 }
 return marks;
}
function snakesSquareLabel(s,square,decorations=snakesBoardDecorations(s)){
 const players=s.positions.map((position,index)=>position===square?["🟢","🔴","🔵","🟡"][index]:"").filter(Boolean).join("");
 const mark=decorations.get(square)||{};
 const symbols=[];
 if(mark.snakeHead)symbols.push("🐍");
 if(mark.snakeBody)symbols.push("〰️");
 if(mark.snakeTail)symbols.push("🔻");
 if(mark.ladderStart)symbols.push("🪜⬇️");
 if(mark.ladderEnd)symbols.push("🪜⬆️");
 if(mark.ladderBody)symbols.push("🪜");
 const snakeSquare=mark.snakeHead||mark.snakeBody||mark.snakeTail;
 return players+(snakeSquare?"":String(square))+symbols.join("");
}
export function renderGame(s) {
  const turn=s.players[s.turn].name;
  if((s.type==="snakes"||s.type==="ludo")&&!s.started) {
    const names=s.players.map((p,i)=>["🟢","🔴","🔵","🟡"][i]+" "+p.name).join("\n");
    return {text:(s.type==="ludo"?"🎲 لوبي لودو":"🐍🪜 لوبي السلم والثعبان")+"\nاللاعبون ("+s.players.length+"/4):\n"+names+"\nيمكن للاعبين الانضمام، أو إضافة الديكتاتور 🤖، ثم يبدأ صاحب التحدي المباراة.",keyboard:[
      [{text:"➕ انضمام لاعب",callback_data:"join"},{text:"🤖 إضافة الديكتاتور",callback_data:"joinbot"}],
      [{text:"▶️ بدء المباراة",callback_data:"begin"}]
    ]};
  }
  if(s.type==="xo") return {
    text:"❌⭕ XO\nالدور: "+turn+"\n"+[0,1,2].map(r=>s.board.slice(r*3,r*3+3).map(v=>v||"▫️").join("")).join("\n"),
    keyboard:[0,1,2].map(r=>s.board.slice(r*3,r*3+3).map((v,c)=>({text:v||"▫️",callback_data:"move:"+(r*3+c)})))
  };
  if(s.type==="connect4") return {
    text:"🔴🟡 أربعة على التوالي\nالدور: "+turn+"\nالأعمدة: 1  2  3  4  5  6  7\n"+[0,1,2,3,4,5].map(r=>s.board.slice(r*7,r*7+7).map(v=>v||"⚪").join("")).join("\n"),
    keyboard:[[0,1,2,3,4,5,6].map(c=>({text:String(c+1),callback_data:"move:"+c}))]
  };
  if(s.type==="chess") {
    const chess=new Chess(s.fen),board=chess.board(),symbols={wp:"♙",wn:"♘",wb:"♗",wr:"♖",wq:"♕",wk:"♔",bp:"♟",bn:"♞",bb:"♝",br:"♜",bq:"♛",bk:"♚"};
    const legal=new Set(s.selected?chess.moves({square:s.selected,verbose:true}).map(move=>move.to):[]);
    const selected=s.selected;
    const keyboard=board.map((row,r)=>row.map((p,c)=>{
      const square=String.fromCharCode(97+c)+(8-r),isSelected=square===selected,isLegal=legal.has(square);
      const piece=p?symbols[p.color+p.type]:"·";
      return {text:isSelected?"🟨"+piece:isLegal?(p?"🎯"+piece:"🟢"):piece,callback_data:"move:"+square};
    }));
    return {text:"♟️ الشطرنج\nالدور: "+turn+(selected?"\n🟨 القطعة المختارة: "+selected+"\n🟢 الخانات المضيئة هي النقلات القانونية. اضغط واحدة لنقل القطعة.\n🎯 يمكنك اختيار قطعة أخرى أو الضغط على القطعة نفسها لإلغاء الاختيار.":"\nاختر إحدى قطعك لعرض حركاتها القانونية."),keyboard};
  }
  if(s.type==="checkers") {
    const legal=new Set(s.selected===null?[]:checkersMoves(s.board,s.turn,s.selected).map(([,to])=>to));
    const keyboard=Array.from({length:8},(_,r)=>s.board.slice(r*8,r*8+8).map((v,c)=>{
      const square=r*8+c,isSelected=square===s.selected,isLegal=legal.has(square),piece=v==="r"?"🔴":v==="R"?"🔴👑":v==="b"?"⚫":v==="B"?"⚫👑":"·";
      return {text:isSelected?"🟨"+piece:isLegal?"🟢":piece,callback_data:"move:"+square};
    }));
    return {text:"⚫🔴 الداما\nالدور: "+turn+(s.selected!==null?"\n🟨 القطعة المختارة: "+(s.selected+1)+"\n🟢 الحركات القانونية مضيئة.":"\nاختر قطعة لعرض حركاتها المتاحة.")+"\n"+Array.from({length:8},(_,r)=>s.board.slice(r*8,r*8+8).map(v=>v==="r"?"🔴":v==="b"?"⚫":v==="R"?"🔴👑":v==="B"?"⚫👑":"▫️").join("")).join("\n"),keyboard};
  }
  if(s.type==="dots") {
    const keyboard=Array.from({length:7},(_,r)=>Array.from({length:7},(_,c)=>{
      if(r%2===0&&c%2===0)return {text:"•",callback_data:"noop"};
      if(r%2===0){const edge=(r/2)*3+Math.floor(c/2);return {text:s.lines.includes(edge)?"━━━━":"─",callback_data:"move:"+edge};}
      if(c%2===0){const edge=12+Math.floor(r/2)*4+Math.floor(c/2);return {text:s.lines.includes(edge)?"┃":"│",callback_data:"move:"+edge};}
      const owner=s.boxOwners[Math.floor(r/2)*3+Math.floor(c/2)];
      return {text:owner==="X"?"🔴":owner==="O"?"🔵":"▫️",callback_data:"noop"};
    }));
    return {text:"✏️ النقاط والمربعات\nالدور: "+turn+"\n🔴 اللاعب الأول | 🔵 اللاعب الثاني\nالمربعات: "+s.boxOwners.filter(Boolean).length+"/9 — الخطوط: "+s.lines.length+"/24\nاضغط على الخط بين النقطتين لإضافته. من يُكمل مربعًا يأخذه ويلعب مرة أخرى.",keyboard};
  }
  if(s.type==="battleship") return {
    text:"🚢 معركة السفن\nالدور: "+turn+"\nاستهدف شبكة اللاعب الآخر:"+(s.lastShot?"\nآخر استهداف بواسطة "+s.players[s.lastShot.player].name+": "+(s.lastShot.hit?"💥 إصابة":"🌊 لم تصب"):""),
    keyboard:Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>({text:s.shots[s.turn][r*5+c]?(s.ships[other(s.turn)][r*5+c]?"💥":"🌊"):"▫️",callback_data:"move:"+(r*5+c)})))
  };
  if(s.type==="snakes") {
    const keyboard=[],decorations=snakesBoardDecorations(s);
    for(let row=0;row<10;row++){
      const cells=Array.from({length:10},(_,col)=>{
        const band=9-row,square=band*10+(band%2===0?col+1:10-col);
        return {text:snakesSquareLabel(s,square,decorations),callback_data:"noop"};
      });
      keyboard.push(cells);
    }
    const status=s.lastRoll?s.players[s.lastRoll.player].name+" رمى "+s.lastRoll.roll+" — "+(s.lastRoll.overshoot?"لم يتحرك، يحتاج رقمًا مضبوطًا":s.lastRoll.transition?(s.lastRoll.transition.type==="ladder"?"صعد السلم من "+s.lastRoll.transition.from+" إلى "+s.lastRoll.transition.to:"نزل مع الثعبان من "+s.lastRoll.transition.from+" إلى "+s.lastRoll.transition.to):"وصل إلى "+s.lastRoll.to):"لم يبدأ الرمي بعد";
    return {text:"🐍🪜 السلم والثعبان — لوحة 100 خانة\n"+s.players.map((p,i)=>(i===s.turn?"➡️ ":"")+["🟢","🔴","🔵","🟡"][i]+" "+p.name+": "+s.positions[i]+"/100").join("\n")+"\n"+status+"\n🐍 رأس الثعبان في الخانة العليا، و🔻 ذيله في الخانة السفلى؛ جسمه ظاهر بينهما.\n🪜 بداية السلم ونهايته موضحتان على اللوحة.\nاضغط زر النرد للعب.",keyboard:keyboard.concat([[{text:"🎲 رمي النرد",callback_data:"move:roll"}]])};
  }
  if(s.type==="word") {
    const letters=["ا","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","ه","و","ي"];
    return {text:"🔤 المشنقة\nالتلميح: "+s.hint+"\nالكلمة: "+[...s.answer].map(ch=>s.guessed.includes(ch)?ch:"＿").join(" ")+"\nالأخطاء: "+s.mistakes+"/6\nالدور: "+turn,keyboard:Array.from({length:4},(_,r)=>letters.slice(r*7,r*7+7).map(ch=>({text:s.guessed.includes(ch)?"·":ch,callback_data:"move:"+ch})))};
  }
  if(s.type==="ludo") {
    const colors=["🟢","🔴","🔵","🟡"];
    const track=Array(52).fill("");
    s.tokens.forEach((row,p)=>row.forEach(progress=>{
      if(progress>=0&&progress<52){const cell=(progress+(p*13))%52;track[cell]+=(colors[p]||"⚪");}
    }));
    const board=Array.from({length:4},(_,r)=>track.slice(r*13,r*13+13).map((v,c)=>({text:v||String(r*13+c+1),callback_data:"noop"})));
    const tokens=s.tokens.map((row,i)=>colors[i]+" "+s.players[i].name+": "+row.map((p,j)=>p===-1?"🏠":p===57?"🏁":String(p)).join(" | ")).join("\n");
    const controls=s.dice===null?[[{text:"🎲 رمي النرد",callback_data:"move:roll"}]]:[[ {text:"🎲 النرد: "+s.dice,callback_data:"noop"} ],s.tokens[s.turn].map((p,i)=>({text:"قطعة "+(i+1)+(p===-1?" 🏠":p===57?" 🏁":" ("+p+")"),callback_data:p===57||(p===-1&&s.dice!==6)?"noop":"move:token:"+i}))];
    return {text:"🎲 لودو — مسار 52 خانة\n"+tokens+"\nالدور: "+turn+(s.dice===null?"\nاضغط رمي النرد، ثم اختر رقم القطعة من الأزرار.":"\nنتيجة النرد: "+s.dice+" — اختر القطعة المناسبة."),keyboard:board.concat(controls)};
  }
  if(s.type==="mines") return {text:"💣 كاسحة الألغام\nافتح الخانات الآمنة. الأرقام تخبرك بعدد الألغام المجاورة.\nالخانات المفتوحة: "+s.opened.length+"/30\nالوضع الحالي: "+(s.flagMode?"🚩 وضع العلامات":"🔍 وضع فتح الخانات")+"\n"+Array.from({length:6},(_,r)=>s.counts.slice(r*6,r*6+6).map((v,c)=>s.opened.includes(r*6+c)?(s.mines.includes(r*6+c)?"💥":v?" "+v+" ":"▫️"):(s.flags.includes(r*6+c)?"🚩":"⬜")).join(" ")).join("\n"),keyboard:[[{text:s.flagMode?"🔍 العودة لوضع الفتح":"🚩 تفعيل وضع العلامات",callback_data:"move:mode"}],...Array.from({length:6},(_,r)=>Array.from({length:6},(_,col)=>{const n=r*6+col,shown=s.opened.includes(n),label=shown?(s.counts[n]||"·"):s.flags.includes(n)?"🚩":"⬜";return {text:label,callback_data:"move:"+(s.flagMode?"flag:":"open:")+n};}))]};
  if(s.type==="mastermind") {
    const colors=["🔴","🔵","🟢","🟡","🟣","🟠"];
    const history=s.guesses.map((g,i)=>(i+1)+". "+g.guess.map(n=>colors[n]).join(" ")+" → "+g.exact+" exactos, "+g.near+" قريب").join("\n");
    return {text:"🧠 فك الشفرة\nاختر أربعة ألوان، ثم اضغط إرسال.\nمحاولات متبقية: "+(s.maxGuesses-s.guesses.length)+"\nاختيارك: "+s.draft.map(n=>colors[n]).join(" ")+"\n"+history,keyboard:[colors.map((v,i)=>({text:v,callback_data:"move:color:"+i})),[{text:"↩️ تراجع",callback_data:"move:undo"},{text:"✅ إرسال التخمين",callback_data:"move:submit"}]]};
  }
  if(s.type==="memory") return {text:"🃏 الذاكرة — 12 زوجًا\nالحركات: "+s.moves+"\nالأزواج المكتشفة: "+(s.matched.length/2)+"/12\nالدور: "+turn+"\n"+(s.revealed.length?"البطاقات المكشوفة: "+s.revealed.map(n=>n+1).join(" و "):"اكشف بطاقتين للبحث عن زوج."),keyboard:Array.from({length:4},(_,r)=>Array.from({length:6},(_,col)=>{const n=r*6+col,shown=s.matched.includes(n)||s.revealed.includes(n);return {text:shown?["🍎","🍋","🍇","🍒","⭐","🌙","⚽","🎈","🌻","🍉","🎯","🧩"][s.cards[n]]:"🂠",callback_data:"move:"+n};}))};
  if(s.type==="domino") {
    const chainRows=[];
    for(let i=0;i<s.chain.length;i+=6)chainRows.push(s.chain.slice(i,i+6).map(tile=>({text:dominoGlyph(tile),callback_data:"noop"})));
    const hand=s.hands[s.turn],handRows=[];
    for(let i=0;i<hand.length;i+=4)handRows.push(hand.slice(i,i+4).map((tile,offset)=>{
      const index=i+offset;
      return {text:(s.selectedTile===index?"☑️ ":"")+"🂠",callback_data:"move:select:"+index};
    }));
    const controls=[];
    if(Number.isInteger(s.selectedTile)&&hand[s.selectedTile]){
      if(!s.chain.length)controls.push([{text:"⬇️ وضع القطعة في بداية السلسلة",callback_data:"move:place:start"}]);
      else {
        const tile=hand[s.selectedTile],canLeft=tile.includes(s.chain[0][0]),canRight=tile.includes(s.chain.at(-1)[1]);
        controls.push([{text:"⬅️ الطرف الأيسر",callback_data:canLeft?"move:place:left":"noop"},{text:"➡️ الطرف الأيمن",callback_data:canRight?"move:place:right":"noop"}]);
      }
    }
    const legal=hand.some(tile=>!s.chain.length||tile.includes(s.chain[0][0])||tile.includes(s.chain.at(-1)[1]));
    if(!legal)controls.push([{text:s.stock.length?"🎴 سحب قطعة":"⏭️ تمرير الدور",callback_data:"move:draw"}]);
    return {text:"🁣 الدومينو — لوحة القطع\n"+(s.chain.length?"السلسلة المرئية بالأعلى":"ابدأ السلسلة باختيار قطعة من يدك.")+"\nقطعك: "+hand.length+" | قطع الخصم: "+s.hands[1-s.turn].length+" | المخزون: "+s.stock.length+"\n"+(Number.isInteger(s.selectedTile)?"تم اختيار قطعة؛ حدد الطرف المناسب لوضعها.":"اضغط على مربع القطعة لاختيارها، ثم حدد مكان وضعها.")+"\nالدور: "+turn,keyboard:[...chainRows,...handRows,...controls]};
  }
  if(s.type==="penalties") {
    const labels={left:"⬅️ يسار",center:"⬆️ وسط",right:"➡️ يمين"};
    const phase=s.phase==="shoot"?"⚽ دور التسديد — اختر اتجاه الكرة":"🧤 دور الحراسة — توقع اتجاه تسديدة الخصم";
    const last=s.lastShot?"\nآخر تسديدة: "+(s.lastShot.goal?"🥅 هدف!":"🧤 تصدٍ ناجح!")+" — التسديد "+labels[s.lastShot.shot]+" | الحارس "+labels[s.lastShot.save]:"";
    return {text:"⚽ ضربات الجزاء\n"+s.players[0].name+" "+s.scores[0]+" - "+s.scores[1]+" "+s.players[1].name+"\nالجولة: "+Math.min(5,s.round)+"/5 — التسديدات: "+s.shots+"/10\n"+phase+last,keyboard:[[{text:"⬅️ يسار",callback_data:"move:left"},{text:"⬆️ وسط",callback_data:"move:center"},{text:"➡️ يمين",callback_data:"move:right"}]]};
  }
  if(s.type==="rps") {
    const labels={rock:"✊ حجر",paper:"✋ ورقة",scissors:"✌️ مقص"};
    const last=s.lastRound?"\nالجولة السابقة: "+labels[s.lastRound.choices[0]]+" — "+labels[s.lastRound.choices[1]]+"\n"+(s.lastRound.draw?"🤝 تعادل في الجولة": "🏅 فاز "+s.players[s.lastRound.winner].name+" بالجولة"):"";
    const waiting=s.choices[s.turn]?"تم تسجيل اختيارك، في انتظار "+s.players[1-s.turn].name+"...":"دور "+turn+" — اختر حركتك.";
    return {text:"✊ حجر ورقة مقص — الأفضل من 5\nالجولة: "+s.round+"\nالنتيجة: "+s.players[0].name+" "+s.wins[0]+" - "+s.wins[1]+" "+s.players[1].name+last+"\n"+waiting+"\nأول لاعب يصل إلى 3 نقاط يفوز بالمباراة.",keyboard:[[{text:"✊ حجر",callback_data:"move:rock"},{text:"✋ ورقة",callback_data:"move:paper"},{text:"✌️ مقص",callback_data:"move:scissors"}]]};
  }
  return {text:"لعبة",keyboard:[]};
}
