import { Chess } from "chess.js";

const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winningCell(board,mark){
 for(const line of wins){const cells=line.map(i=>board[i]);if(cells.filter(v=>v===mark).length===2&&cells.includes(""))return line[cells.indexOf("")];}
 return null;
}
function connectWinner(board,mark){
 for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
  let ok=true;for(let k=0;k<4;k++){const y=r+dr*k,x=c+dc*k;if(y<0||y>=6||x<0||x>=7||board[y*7+x]!==mark){ok=false;break;}}
  if(ok)return true;
 }
 return false;
}
export function chooseComputerActions(s){
 const i=s.turn;
 if(s.type==="xo"){
  const win=winningCell(s.board,"O"),block=winningCell(s.board,"X");
  const n=win??block??([4,0,2,6,8,1,3,5,7].find(x=>!s.board[x]));
  return [String(n)];
 }
 if(s.type==="connect4"){
  const valid=Array.from({length:7},(_,c)=>c).filter(c=>!s.board[c]);
  for(const mark of ["🟡","🔴"])for(const c of valid){
   const b=[...s.board];for(let r=5;r>=0;r--)if(!b[r*7+c]){b[r*7+c]=mark;break;}
   if(connectWinner(b,mark))return [String(c)];
  }
  return [String(valid.sort((a,b)=>Math.abs(a-3)-Math.abs(b-3))[0])];
 }
 if(s.type==="chess"){
  const chess=new Chess(s.fen),moves=chess.moves({verbose:true});
  moves.sort((a,b)=>(b.captured?2:0)+(b.promotion?8:0)-(a.captured?2:0)-(a.promotion?8:0));
  const m=moves[0];return m?[m.from,m.to]:[];
 }
 if(s.type==="checkers"){
  const mine=i===0?"r":"b",enemy=i===0?"b":"r",forward=i===0?-1:1,moves=[];
  for(let from=0;from<64;from++)if(s.board[from].toLowerCase()===mine){
   const r=Math.floor(from/8),c=from%8,king=s.board[from]===mine.toUpperCase();
   for(const dr of (king?[-1,1]:[forward]))for(const dc of [-1,1]){
    const nr=r+dr,nc=c+dc;if(nr<0||nr>7||nc<0||nc>7)continue;const to=nr*8+nc;
    if(!s.board[to])moves.push([from,to]);
    else {const jr=r+2*dr,jc=c+2*dc;if(s.board[to].toLowerCase()===enemy&&jr>=0&&jr<8&&jc>=0&&jc<8&&!s.board[jr*8+jc])moves.unshift([from,jr*8+jc]);}
   }
  }
  return moves.length?moves[0].map(String):[];
 }
 if(s.type==="dots"){
  const edges=Array.from({length:24},(_,n)=>n).filter(n=>!s.lines.includes(n));
  const score=e=>{
   const boxes=e<12?[Math.floor(e/3)-1,Math.floor(e/3)].filter(r=>r>=0&&r<3).map(r=>r*3+e%3):
    [Math.floor((e-12)/4)*3+(e-12)%4-1,Math.floor((e-12)/4)*3+(e-12)%4].filter((b)=>b>=0&&b<9&&Math.floor(b/3)===Math.floor((e-12)/4));
   return boxes.reduce((sum,b)=>{const r=Math.floor(b/3),c=b%3,top=r*3+c,bottom=(r+1)*3+c,left=12+r*4+c,right=left+1;const count=[top,bottom,left,right].filter(x=>s.lines.includes(x)).length;return sum+(count===2?3:count===3?100:0);},0);
  };
  return [String(edges.sort((a,b)=>score(a)-score(b))[0])];
 }
 if(s.type==="battleship"){
  const options=s.shots[i].map((v,n)=>!v?n:-1).filter(n=>n>=0);
  return [String(options[Math.floor(Math.random()*options.length)])];
 }
 if(s.type==="snakes")return ["roll"];
 if(s.type==="word"){
  const letters=["ا","ل","م","ن","ر","ت","ي","و","ب","س","ف","ك","ه","د","ع","ق","ح","ج"];
  return [letters.find(ch=>!s.guessed.includes(ch))||"ا"];
 }
 return [];
}
