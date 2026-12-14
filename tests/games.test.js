import test from "node:test";
import assert from "node:assert/strict";
import {newGame,applyMove,GAME_TYPES} from "../src/games.js";
const a={id:"1",name:"A"},b={id:"2",name:"B"};
test("seven games registered",()=>assert.equal(Object.keys(GAME_TYPES).length,7));
test("XO win",()=>{let s=newGame("xo",a,b);s=applyMove(s,"1",0).state;s=applyMove(s,"2",3).state;s=applyMove(s,"1",1).state;s=applyMove(s,"2",4).state;const r=applyMove(s,"1",2);assert.equal(r.result,"win");});
test("Connect Four gravity",()=>{const s=applyMove(newGame("connect4",a,b),"1",0).state;assert.equal(s.board[35],"🔴");});
test("turn protection",()=>assert.throws(()=>applyMove(newGame("xo",a,b),"2",0),/ليس دورك/));
test("invalid XO cell",()=>assert.throws(()=>applyMove(newGame("xo",a,b),"1",9)));