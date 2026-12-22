import {GAME_TYPES,newGame,activateGame,applyMove,renderGame} from "./games.js";
const types=["xo","chess","connect4","checkers","dots","memory"];
const api=async(env,method,body)=>{const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});return r.json();};
const answer=(env,q,text)=>api(env,"answerCallbackQuery",{callback_query_id:q.id,text});
const schema=env=>env.DB.prepare("CREATE TABLE IF NOT EXISTS doctor_games (id TEXT NOT NULL, host_id TEXT NOT NULL, type TEXT NOT NULL, inline_id TEXT PRIMARY KEY, state TEXT NOT NULL, status TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
const edit=(env,id,view)=>api(env,"editMessageText",{inline_message_id:id,text:view.text,reply_markup:{inline_keyboard:view.keyboard}});
const name=u=>[u.first_name,u.last_name].filter(Boolean).join(" ")||u.username||String(u.id);
const button=(text,callback_data)=>({text,callback_data});
export function doctorResults(q){
 const term=String(q.query||"").replace(/^(doctor\s*game|دكتور\s*جيم|game)\s*/i,"").trim().toLowerCase();
 const nonce=crypto.randomUUID().replaceAll("-","").slice(0,12);
 return types.filter(t=>!term||t.includes(term)||GAME_TYPES[t].name.includes(term)).map(type=>{
  const id=nonce+"_"+type, data="dg:j:"+id+":"+q.from.id;
  return {type:"article",id,title:GAME_TYPES[type].name,description:"دعوة صديق للعب في المحادثة",input_message_content:{message_text:"🎮 Doctor Game — "+GAME_TYPES[type].name+"\nاضغط انضمام لقبول التحدي."},reply_markup:{inline_keyboard:[[button("🤝 انضمام",data)],[button("إلغاء","dg:c:"+id+":"+q.from.id)]]}};
 });
}
export async function doctorCallback(env,q){
 if(!q.inline_message_id)return answer(env,q,"استخدم اللعبة من قائمة الإنلاين.");
 const [,act,id,host]=String(q.data).split(":");
 if(!id||!/^([a-f0-9]{12})_([a-z0-9]+)$/.test(id)||(["j","c"].includes(act)&&!/^\d+$/.test(host||"")))return answer(env,q,"دعوة غير صالحة.");
 if(act==="n")return answer(env,q,"");
 const type=id.split("_")[1];if(!types.includes(type))return answer(env,q,"اللعبة غير متاحة.");
 await schema(env);
 const user=String(q.from.id);
 let row=await env.DB.prepare("SELECT id,host_id,type,inline_id,state,status,version FROM doctor_games WHERE id=? AND inline_id=?").bind(id,q.inline_message_id).first();
 if(row&&row.inline_id!==q.inline_message_id)return answer(env,q,"هذه الدعوة غير صالحة.");
 if(act==="c"){
  if(user!==host||row&&row.host_id!==user)return answer(env,q,"الإلغاء لصاحب الدعوة فقط.");
  if(row)return answer(env,q,"المباراة بدأت بالفعل.");
  const r=await env.DB.prepare("INSERT OR IGNORE INTO doctor_games(id,host_id,type,inline_id,state,status) VALUES(?,?,?,?,?,'cancelled')").bind(id,host,type,q.inline_message_id,"{}").run();
  if(!r.meta?.changes)return answer(env,q,"تغيرت المباراة، حاول مجددًا.");
  await answer(env,q,"تم الإلغاء");return edit(env,q.inline_message_id,{text:"🚪 أُلغيت الدعوة.",keyboard:[]});
 }
 if(act==="j"){
  if(user===host)return answer(env,q,"انتظر قبول صديقك.");
  if(row)return answer(env,q,"الدعوة لم تعد متاحة.");
  const p1={id:host,name:"اللاعب الأول"},p2={id:user,name:name(q.from)};
  const state=activateGame(newGame(type,p1,p2));
  const r=await env.DB.prepare("INSERT OR IGNORE INTO doctor_games(id,host_id,type,inline_id,state,status) VALUES(?,?,?,?,?,'active')").bind(id,host,type,q.inline_message_id,JSON.stringify(state)).run();
  if(!r.meta?.changes)return answer(env,q,"تم قبول الدعوة بالفعل.");
  await answer(env,q,"بدأت المباراة");return edit(env,q.inline_message_id,viewGame(state,id));
 }
 if(!row)return answer(env,q,"المباراة غير متاحة.");
 const state=JSON.parse(row.state);
 if(!state.players.some(p=>String(p.id)===user))return answer(env,q,"هذه المباراة للاعبين فقط.");
 if(act==="r"){
  if(row.status!=="finished")return answer(env,q,"المباراة لم تنتهِ.");
  const fresh=activateGame(newGame(type,state.players[0],state.players[1]));
  const r=await env.DB.prepare("UPDATE doctor_games SET state=?,status='active',version=version+1 WHERE id=? AND inline_id=? AND version=? AND status='finished'").bind(JSON.stringify(fresh),id,q.inline_message_id,row.version).run();
  if(!r.meta?.changes)return answer(env,q,"تغيرت المباراة، حاول مجددًا.");
  await answer(env,q,"بدأت جولة جديدة");return edit(env,q.inline_message_id,viewGame(fresh,id));
 }
 if(row.status!=="active")return answer(env,q,"المباراة غير متاحة.");
 if(act==="x"){
  const r=await env.DB.prepare("UPDATE doctor_games SET status='cancelled',version=version+1 WHERE id=? AND inline_id=? AND version=? AND status='active'").bind(id,q.inline_message_id,row.version).run();
  if(!r.meta?.changes)return answer(env,q,"تغيرت المباراة، حاول مجددًا.");
  await answer(env,q,"تم إنهاء المباراة");return edit(env,q.inline_message_id,{text:"🚪 انتهت المباراة.",keyboard:[]});
 }
 if(act!=="m")return answer(env,q,"أمر غير معروف.");
 let result;try{result=applyMove(state,user,decodeURIComponent(host||""));}catch(e){return answer(env,q,e.message||"حركة غير صالحة");}
 const status=result.result?"finished":"active";
 const r=await env.DB.prepare("UPDATE doctor_games SET state=?,status=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND inline_id=? AND version=? AND status='active'").bind(JSON.stringify(result.state),status,id,q.inline_message_id,row.version).run();
 if(!r.meta?.changes)return answer(env,q,"تغيرت المباراة، حاول مجددًا.");
 await answer(env,q,result.message||"تم");
 const view=viewGame(result.state,id);
 if(result.result){view.text+="\n🏁 "+(result.result==="draw"?"تعادل":"الفائز: "+(result.winner?.name||""));view.keyboard=[[button("🔄 إعادة اللعب","dg:r:"+id+":0")]];}
 return edit(env,q.inline_message_id,view);
}
function viewGame(state,id){
 const view=renderGame(state);
 view.keyboard=view.keyboard.map(row=>row.map(b=>({...b,callback_data:b.callback_data==="noop"?"dg:n:"+id+":0":"dg:m:"+id+":"+encodeURIComponent(b.callback_data.replace(/^move:/,""))})));
 view.keyboard.push([button("🚪 إنهاء","dg:x:"+id+":0")]);
 return view;
}
