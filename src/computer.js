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
  const chess=new Chess(s.fen),moves=chess.moves({verbose:true});if(!moves.length)return [];
  const level=s.difficulty||"medium";if(level==="easy"){const m=moves[Math.floor(Math.random()*moves.length)];return [m.from,m.to];}
  const values={p:100,n:320,b:330,r:500,q:900,k:20000};
  const scoreMove=move=>{const copy=new Chess(s.fen);copy.move({from:move.from,to:move.to,promotion:"q"});let score=(move.captured?(values[move.captured]||0):0)+(move.promotion?800:0)+(copy.isCheckmate()?100000:copy.isCheck()?35:0);
   if(level==="hard"&&!copy.isGameOver()){let worst=0;for(const reply of copy.moves({verbose:true})){const next=new Chess(copy.fen());next.move({from:reply.from,to:reply.to,promotion:"q"});const swing=(reply.captured?(values[reply.captured]||0):0)+(next.isCheckmate()?100000:0);if(swing>worst)worst=swing;}score-=worst*0.85;}return score;};
  const ranked=moves.map(move=>({move,score:scoreMove(move)})).sort((a,b)=>b.score-a.score);
  const pool=level==="medium"?ranked.filter(x=>x.score>=ranked[0].score-35).slice(0,3):ranked.slice(0,1);
  const chosen=pool[Math.floor(Math.random()*pool.length)].move;return [chosen.from,chosen.to];
 }
 if(s.type==="checkers"){
  const mine=i===0?"r":"b",enemy=i===0?"b":"r",forward=i===0?-1:1,moves=[];
  for(let from=0;from<64;from++)if((s.selected===null||from===s.selected)&&s.board[from].toLowerCase()===mine){
   const r=Math.floor(from/8),c=from%8,king=s.board[from]===mine.toUpperCase();
   for(const dr of (king?[-1,1]:[forward]))for(const dc of [-1,1]){
    const nr=r+dr,nc=c+dc;if(nr<0||nr>7||nc<0||nc>7)continue;const to=nr*8+nc;
    if(!s.board[to])moves.push([from,to]);
    else {const jr=r+2*dr,jc=c+2*dc;if(s.board[to].toLowerCase()===enemy&&jr>=0&&jr<8&&jc>=0&&jc<8&&!s.board[jr*8+jc])moves.unshift([from,jr*8+jc]);}
   }
  }
  return moves.length?(s.selected!==null?[String(moves[0][1])]:moves[0].map(String)):[];
 }
 if(s.type==="dots"){
  const edges=Array.from({length:24},(_,n)=>n).filter(n=>!s.lines.includes(n));
  const adjacentBoxes=e=>e<12
   ?[Math.floor(e/3)-1,Math.floor(e/3)].filter(r=>r>=0&&r<3).map(r=>r*3+e%3)
   :(()=>{const n=e-12,r=Math.floor(n/4),c=n%4;return [c>0?r*3+c-1:-1,c<3?r*3+c:-1].filter(b=>b>=0);})();
  const boxEdges=b=>{const r=Math.floor(b/3),c=b%3,left=12+r*4+c;return [r*3+c,(r+1)*3+c,left,left+1];};
  const score=e=>adjacentBoxes(e).reduce((sum,b)=>{
   const count=boxEdges(b).filter(x=>s.lines.includes(x)).length;
   return sum+(count===3?-100:count===2?10:0);
  },0);
  return [String(edges.sort((a,b)=>score(a)-score(b))[0])];
 }
 if(s.type==="battleship"){
  const options=s.shots[i].map((v,n)=>!v?n:-1).filter(n=>n>=0);
  return [String(options[Math.floor(Math.random()*options.length)])];
 }
 if(s.type==="ludo"){
  if(s.dice===null)return ["roll"];
  const valid=s.tokens[i].map((p,n)=>p===-1?(s.dice===6?n:-1):(p+s.dice<=57?n:-1)).filter(n=>n>=0);
  if(!valid.length)return ["roll"];
  valid.sort((a,b)=>{const pa=s.tokens[i][a],pb=s.tokens[i][b];return (pb===-1?100:pb)-(pa===-1?100:pa);});
  return ["token:"+valid[0]];
 }
 if(s.type==="memory") {
  const available=s.cards.map((v,n)=>n).filter(n=>!s.matched.includes(n)&&!s.revealed.includes(n));
  return available.slice(0,2).map(String);
 }
 if(s.type==="penalties")return [["left","center","right"][Math.floor(Math.random()*3)]];
 if(s.type==="domino") {
  const hand=s.hands[i],left=s.chain[0]?.[0],right=s.chain.at(-1)?.[1],moves=[];
  hand.forEach((tile,n)=>{if(!s.chain.length)moves.push({n,side:"start",score:tile[0]+tile[1]});else {if(tile.includes(left))moves.push({n,side:"left",score:tile[0]+tile[1]});if(tile.includes(right))moves.push({n,side:"right",score:tile[0]+tile[1]});}});
  moves.sort((a,b)=>b.score-a.score);const m=moves[0];return m?["tile:"+m.n+":"+m.side]:["draw"];
 }
 if(s.type==="rps")return [["rock","paper","scissors"][Math.floor(Math.random()*3)]];
 if(s.type==="mastermind")return [0,1,2,3].map(()=> "color:"+Math.floor(Math.random()*6)).concat("submit");
 if(s.type==="word"){
  const letters=["ا","ل","م","ن","ر","ت","ي","و","ب","س","ف","ك","ه","د","ع","ق","ح","ج"];
  return [letters.find(ch=>!s.guessed.includes(ch))||"ا"];
 }
 return [];
}
