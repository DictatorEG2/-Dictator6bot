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

function dropDisc(board,col,mark){
 const next=[...board];for(let r=5;r>=0;r--)if(!next[r*7+col]){next[r*7+col]=mark;return next;}return null;
}
function connectEvaluation(board,aiMark="🟡"){
 const human=aiMark==="🟡"?"🔴":"🟡";let score=0;
 for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
  const cells=[];for(let k=0;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=6||cc<0||cc>=7)break;cells.push(board[rr*7+cc]);}
  if(cells.length!==4)continue;
  const mine=cells.filter(x=>x===aiMark).length,op=cells.filter(x=>x===human).length,empty=4-mine-op;
  if(mine&&op)continue;
  if(mine===4)return 100000;
  if(op===4)return -100000;
  const weights=[0,2,12,90,100000];
  if(mine)score+=weights[mine]*(empty===1?1:0.7);
  if(op)score-=weights[op]*(empty===1?1:0.7);
 }
 for(let r=0;r<6;r++)if(board[r*7+3]===aiMark)score+=3;
 return score;
}
function minimaxConnect(board,depth,alpha,beta,maximizing,aiMark){
 const score=connectEvaluation(board,aiMark);
 if(depth===0||Math.abs(score)>=100000||board.every(Boolean))return score;
 const mark=maximizing?aiMark:(aiMark==="🟡"?"🔴":"🟡");
 const valid=Array.from({length:7},(_,c)=>c).filter(c=>!board[c]).sort((a,b)=>Math.abs(a-3)-Math.abs(b-3));
 if(maximizing){let best=-Infinity;for(const col of valid){const next=dropDisc(board,col,mark);if(!next)continue;best=Math.max(best,minimaxConnect(next,depth-1,alpha,beta,false,aiMark));alpha=Math.max(alpha,best);if(beta<=alpha)break;}return best;}
 let best=Infinity;for(const col of valid){const next=dropDisc(board,col,mark);if(!next)continue;best=Math.min(best,minimaxConnect(next,depth-1,alpha,beta,true,aiMark));beta=Math.min(beta,best);if(beta<=alpha)break;}return best;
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
  const aiMark=i===0?"🔴":"🟡";
  for(const mark of [aiMark,aiMark==="🟡"?"🔴":"🟡"])for(const c of valid){const next=dropDisc(s.board,c,mark);if(next&&connectWinner(next,mark))return [String(c)];}
  let best=-Infinity,choice=valid[0];
  for(const col of valid){const next=dropDisc(s.board,col,aiMark);if(!next)continue;const score=minimaxConnect(next,3,-Infinity,Infinity,false,aiMark);if(score>best){best=score;choice=col;}}
  return [String(choice)];
 }
 if(s.type==="chess"){
  const chess=new Chess(s.fen),moves=chess.moves({verbose:true}),values={p:100,n:320,b:335,r:500,q:900,k:20000};
  const scored=moves.map(move=>{const trial=new Chess(s.fen);trial.move(move);let score=(move.captured?values[move.captured]||0:0)+(move.promotion?values[move.promotion]||0:0)+(trial.isCheckmate()?100000:trial.isCheck()?35:0);const to=move.to.charCodeAt(0)-97,rank=Number(move.to[1]);score+=Math.max(0,3-Math.abs(3.5-to))*3+Math.max(0,4-Math.abs(4.5-rank))*2;return {move,score:score+(Math.random()*0.4)};}).sort((a,b)=>b.score-a.score);
  const best=scored[0]?.move;return best?[best.from,best.to]:[];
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
  const captures=moves.filter(move=>Math.abs(move[0]-move[1])===18||Math.abs(move[0]-move[1])===14);const best=captures[0]||moves[0];return moves.length?(s.selected!==null?[String(best[1])]:best.map(String)):[];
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
 if(s.type==="snakes")return ["roll"];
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
