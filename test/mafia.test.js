import test from "node:test";
import assert from "node:assert/strict";
import { assignRoles } from "../src/mafia/game/roles.js";
import { createGame } from "../src/mafia/game/engine.js";
import { submitNightAction, resolveNight } from "../src/mafia/game/night.js";
import { resolveVote } from "../src/mafia/game/voting.js";

test("role assignment supports every advertised lobby size without duplicates",()=>{
 for(let count=5;count<=10;count++){
  const ids=Array.from({length:count},(_,i)=>String(i+1));
  const roles=assignRoles(ids,()=>0.37);
  assert.equal(Object.keys(roles).length,count);
  assert.equal(new Set(Object.values(roles)).size,count);
 }
});

test("night attack requires a strict majority of living mafia",()=>{
 const game=createGame(["1","2","3","4","5","6"],()=>0.42,1000);
 const mafia=game.players.filter(p=>p.faction==="mafia");
 const target=game.players.find(p=>p.faction==="city");
 assert.ok(mafia.length>=2);
 submitNightAction(game,mafia[0].id,"attack",target.id);
 const result=resolveNight(game);
 assert.equal(result.deaths.includes(target.id),false);
});

test("voting rejects ties and requires a strict majority",()=>{
 assert.equal(resolveVote({a:"x",b:"y"},["a","b","x","y"]).reason,"tie");
 assert.equal(resolveVote({a:"x",b:"x",c:"y"},["a","b","c","x","y"]).eliminated,"x");
});

test("game starts with private-role data only in the game state",()=>{
 const game=createGame(["1","2","3","4","5"],()=>0.22,1000);
 assert.equal(game.phase,"night");
 assert.equal(game.players.length,5);
 assert.ok(game.players.every(p=>p.alive&&p.role&&p.faction));
});
