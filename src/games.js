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
  game2048: { name: "2048 🔢", help: "ادمج الأرقام المتساوية باستخدام الأسهم حتى تصل إلى 2048." },
  ultimate: { name: "Ultimate XO ❌⭕", help: "اربح اللوحات الصغيرة لتفوز باللوحة الكبيرة." },
  rps: { name: "حجر ورقة مقص ✊", help: "اختر حجرًا أو ورقة أو مقصًا وتغلب على خصمك." },
  snakes: { name: "السلم والثعبان 🐍🪜", help: "ارمِ النرد واصعد السلالم؛ احذر الثعابين! أول لاعب يصل إلى 100 يفوز. من 2 إلى 4 لاعبين." }
};

const clone = value => JSON.parse(JSON.stringify(value));
const other = i => 1 - i;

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
  const base={type,players:[p1,p2],turn:0};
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
  if(type==="ludo") return {...base,tokens:[[-1,-1,-1,-1],[-1,-1,-1,-1]],dice:null,finished:[0,0],trackLength:52,homeLength:6};
  if(type==="mines") {
    const cells=36,mines=[];
    while(mines.length<6){const n=Math.floor(Math.random()*cells);if(!mines.includes(n))mines.push(n);}
    const counts=Array(cells).fill(0);
    for(const n of mines)for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){const y=Math.floor(n/6)+r,x=n%6+c;if(y>=0&&y<6&&x>=0&&x<6)counts[y*6+x]++;}
    return {...base,mines,counts,opened:[],flags:[],safeLeft:30};
  }
  if(type==="mastermind") return {...base,secret:Array.from({length:4},()=>Math.floor(Math.random()*6)),draft:[],guesses:[],maxGuesses:10};
  if(type==="memory") {const cards=[0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7];for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}return {...base,cards,revealed:[],matched:[],moves:0};}
  if(type==="game2048") {const board=Array(16).fill(0);for(let i=0;i<2;i++){let n=Math.floor(Math.random()*16);while(board[n])n=Math.floor(Math.random()*16);board[n]=Math.random()<0.9?2:4;}return {...base,board,score:0};}
  if(type==="ultimate") return {...base,board:Array(81).fill(""),small:Array(9).fill(""),active:null};
  if(type==="rps") return {...base,choices:[null,null],round:1,wins:[0,0]};
  throw new Error("لعبة غير معروفة");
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
    const chess=new Chess(s.fen);
    if(!s.selected) {
      const piece=chess.get(action);
      if(!piece||piece.color!==(idx===0?"w":"b")) throw new Error("اختر قطعة من قطعك");
      s.selected=action;
      return {state:s};
    }
    try { chess.move({from:s.selected,to:action,promotion:"q"}); }
    catch { s.selected=null; return {state:s,message:"النقلة غير قانونية، اختر قطعة من جديد"}; }
    s.fen=chess.fen();s.selected=null;
    if(chess.isCheckmate()) return {state:s,result:"win",winner:s.players[idx]};
    if(chess.isDraw()) return {state:s,result:"draw"};
  } else if(s.type==="checkers") {
    const to=Number(action);
    if(!Number.isInteger(to)||to<0||to>63) throw new Error("خانة غير صحيحة");
    if(s.selected===null) {
      if(s.board[to]?.toLowerCase()!==(idx===0?"r":"b")) throw new Error("اختر قطعة من قطعك");
      s.selected=to;return {state:s};
    }
    const from=s.selected,fr=Math.floor(from/8),fc=from%8,tr=Math.floor(to/8),tc=to%8;
    const piece=s.board[from],king=piece===piece.toUpperCase();
    const dr=tr-fr,dc=tc-fc,forward=idx===0?-1:1;
    if(s.board[to]||Math.abs(dr)!==Math.abs(dc)||![1,2].includes(Math.abs(dr))) throw new Error("نقلة غير متاحة");
    if(!king&&Math.sign(dr)!==forward) throw new Error("لا تتحرك للخلف إلا بالملك");
    if(Math.abs(dr)===2) {
      const mid=((fr+tr)/2)*8+(fc+tc)/2;
      if(!s.board[mid]||s.board[mid].toLowerCase()===piece.toLowerCase()) throw new Error("لا توجد قطعة خصم للقفز");
      s.board[mid]="";
    }
    s.board[to]=piece;s.board[from]="";
    if(idx===0&&tr===0)s.board[to]="R";
    if(idx===1&&tr===7)s.board[to]="B";
    s.selected=null;
    if(!s.board.some(x=>x.toLowerCase()===(idx===0?"b":"r"))) return {state:s,result:"win",winner:s.players[idx]};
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
    const roll=1+Math.floor(Math.random()*6),from=s.positions[idx];
    let to=from+roll;
    if(to<=100) {
      if(s.ladders[to]) to=s.ladders[to];
      else if(s.snakesMap[to]) to=s.snakesMap[to];
      s.positions[idx]=to;
    } else to=from;
    s.lastRoll={player:idx,roll,from,to,overshoot:from+roll>100};
    if(to===100) return {state:s,result:"win",winner:s.players[idx]};
  } else if(s.type==="word") {
    const letter=String(action);
    if([...letter].length!==1||s.guessed.includes(letter)) throw new Error("اختر حرفًا جديدًا");
    s.guessed.push(letter);
    if(!s.answer.includes(letter)) s.mistakes++;
    if([...s.answer].every(ch=>s.guessed.includes(ch))) return {state:s,result:"win",winner:s.players[idx]};
    if(s.mistakes>=6) return {state:s,result:"win",winner:s.players[other(idx)]};
  }
  if(!keepTurn) s.turn=(idx+1)%s.players.length;
  return {state:s};
}

export function renderGame(s) {
  const turn=s.players[s.turn].name;
  if(s.type==="xo") return {
    text:"❌⭕ XO\nالدور: "+turn+"\n"+[0,1,2].map(r=>s.board.slice(r*3,r*3+3).map(v=>v||"▫️").join("")).join("\n"),
    keyboard:[0,1,2].map(r=>s.board.slice(r*3,r*3+3).map((v,c)=>({text:v||"▫️",callback_data:"move:"+(r*3+c)})))
  };
  if(s.type==="connect4") return {
    text:"🔴🟡 أربعة على التوالي\nالدور: "+turn+"\n"+[0,1,2,3,4,5].map(r=>s.board.slice(r*7,r*7+7).map(v=>v||"⚪").join("")).join("\n"),
    keyboard:[[0,1,2,3,4,5,6].map(c=>({text:String(c+1),callback_data:"move:"+c}))]
  };
  if(s.type==="chess") {
    const chess=new Chess(s.fen),board=chess.board(),symbols={wp:"♙",wn:"♘",wb:"♗",wr:"♖",wq:"♕",wk:"♔",bp:"♟",bn:"♞",bb:"♝",br:"♜",bq:"♛",bk:"♚"};
    return {text:"♟️ الشطرنج\nالدور: "+turn+(s.selected?"\nالقطعة المختارة: "+s.selected:""),keyboard:board.map((row,r)=>row.map((p,c)=>({text:p?symbols[p.color+p.type]:"·",callback_data:"move:"+String.fromCharCode(97+c)+(8-r)})))};
  }
  if(s.type==="checkers") return {
    text:"⚫🔴 الداما\nالدور: "+turn+"\n"+Array.from({length:8},(_,r)=>s.board.slice(r*8,r*8+8).map(v=>v==="r"?"🔴":v==="b"?"⚫":v==="R"?"🔴👑":v==="B"?"⚫👑":"▫️").join("")).join("\n"),
    keyboard:Array.from({length:8},(_,r)=>s.board.slice(r*8,r*8+8).map((v,c)=>({text:v?(v.toLowerCase()==="r"?"🔴":"⚫"):"·",callback_data:"move:"+(r*8+c)})))
  };
  if(s.type==="dots") {
    const keyboard=[];
    for(let i=0;i<24;i+=4) keyboard.push(Array.from({length:4},(_,j)=>({text:s.lines.includes(i+j)?"━":(i+j<12?"─":"│"),callback_data:"move:"+(i+j)})));
    return {text:"✏️ النقاط والمربعات\nالدور: "+turn+"\nالمربعات المكتملة: "+s.boxOwners.filter(Boolean).length+"/9\nالخطوط المرسومة: "+s.lines.length+"/24\nالأزرار: الخطوط الأفقية أولًا من أعلى لأسفل، ثم الخطوط الرأسية.",keyboard};
  }
  if(s.type==="battleship") return {
    text:"🚢 معركة السفن\nالدور: "+turn+"\nاستهدف شبكة اللاعب الآخر:"+(s.lastShot?"\nآخر استهداف بواسطة "+s.players[s.lastShot.player].name+": "+(s.lastShot.hit?"💥 إصابة":"🌊 لم تصب"):""),
    keyboard:Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>({text:s.shots[s.turn][r*5+c]?(s.ships[other(s.turn)][r*5+c]?"💥":"🌊"):"▫️",callback_data:"move:"+(r*5+c)})))
  };
  if(s.type==="snakes") {
    const board=[];
    for(let row=9;row>=0;row--) {
      const nums=Array.from({length:10},(_,i)=>row*10+i+1);
      if(row%2===1) nums.reverse();
      board.push(nums.map(n=>{
        const occupants=s.positions.map((p,i)=>p===n?"●"+(i+1):"").filter(Boolean).join("/");
        return occupants||String(n).padStart(3," ");
      }).join(" "));
    }
    const status=s.lastRoll?("\\n"+s.players[s.lastRoll.player].name+" رمى "+s.lastRoll.roll+" وانتقل من "+s.lastRoll.from+" إلى "+s.lastRoll.to+(s.lastRoll.overshoot?" (تحتاج رقمًا مضبوطًا للوصول إلى 100)":"")):"";
    if(!s.started) return {text:"🐍🪜 السلم والثعبان\\nاللاعبون: "+s.players.map((p,i)=>"●"+(i+1)+" "+p.name).join(" | ")+" ("+s.players.length+"/4)\\nينضم اللاعبون أولًا، ثم يبدأ صاحب التحدي."+status,
      keyboard:[[{text:"➕ انضمام للمباراة",callback_data:"join:game"},{text:"🤖 أضف الكمبيوتر",callback_data:"joinbot:game"}],[{text:"▶️ ابدأ اللعب",callback_data:"begin:game"}]]};
    return {text:"🐍🪜 السلم والثعبان\\n"+s.players.map((p,i)=>(i===s.turn?"➡️ ":"●"+(i+1)+" ")+p.name+": "+s.positions[i]+"/100").join("\\n")+status+"\\n\\n"+board.join("\\n")+"\\n\\nالدور: "+turn,
      keyboard:[[{text:"🎲 ارْمِ النرد",callback_data:"move:roll"}]]};
  }
  if(s.type==="word") {
    const letters=["ا","ب","ت","ث","ج","ح","خ","د","ر","س","ش","ص","ع","ف","ق","ك","ل","م","ن","ه","و","ي"];
    return {text:"🔤 تخمين الكلمات\nالتلميح: "+s.hint+"\nالكلمة: "+[...s.answer].map(ch=>s.guessed.includes(ch)?ch:"＿").join(" ")+"\nالأخطاء: "+s.mistakes+"/6\nالدور: "+turn,keyboard:Array.from({length:3},(_,r)=>letters.slice(r*8,r*8+8).map(ch=>({text:s.guessed.includes(ch)?"·":ch,callback_data:"move:"+ch})))};
  }
  return {text:"لعبة",keyboard:[]};
}
