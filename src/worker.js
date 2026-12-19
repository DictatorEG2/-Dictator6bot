import {GAME_TYPES,newGame,activateGame,applyMove,renderGame,createHideSeek,joinHideSeek,startHideSeek,chooseHideBox,searchHideBox,renderHideSeek} from "./games.js";
import {chooseComputerActions} from "./computer.js";
import {Chess} from "chess.js";
import {normalizeArabic,isDictatorTrigger,isCreatorTrigger,isBotTrigger,isWarTrigger,isBragTrigger,isChallengeTrigger} from "./normalize.js";
import {AI_MODEL,parseTrainingCommand,extractAiPrompt,buildAiMessages,getUnitedNationsLaw,getGreetingReply,getKnownReply} from "./ai.js";
import {parseGroupMemoryCommand,formatGroupMemory,parseReminderAmount,reminderDueAt,cairoPeriodRange} from "./group_features.js";
const api=async(env,method,body)=>{
 const response=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
 if(method.startsWith("send")){
  const outgoingText=String(body?.text??body?.caption??"").trimStart();
  if(outgoingText.startsWith("- قائمة الأوامر الرئيسية")){
   const payload=await response.clone().json().catch(()=>({ok:false}));
   const messageId=Number(payload.result?.message_id);
   if(payload.ok&&messageId&&body?.chat_id){
    try{
     const removed=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/deleteMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:body.chat_id,message_id:messageId})});
     const result=await removed.json().catch(()=>({ok:false}));
     if(!result.ok)console.error("Outgoing unwanted message deletion failed:",result.description||result.error_code);
    }catch(error){console.error("Outgoing unwanted message deletion error:",error);}
   }
  }
 }
 return response;
};
const send=(env,chat_id,text,keyboard,replyToMessageId)=>api(env,"sendMessage",{chat_id,text,...(keyboard?.length?{reply_markup:{inline_keyboard:keyboard}}:{}),...(replyToMessageId?{reply_parameters:{message_id:replyToMessageId,allow_sending_without_reply:true}}:{})});

const DICTATOR_WELCOME="<b>🤖 بوت الديكتاتور | DICTATOR BOT</b>\n━━━━━━━━━━━━━━━━━━\n\nمنظومة متكاملة لإدارة المجموعات وحمايتها، تجمع بين قوة التحكم ومتعة التفاعل.\n\n⚔️ <b>حماية وإدارة متقدمة</b>\n🎮 ألعاب تفاعلية الأولى من نوعها، مدمجة مع أوامر البوت في تجربة فريدة داخل تيليجرام.\n\n<i>لسنا مجرد بوت أوامر... نحن تجربة مختلفة.</i>\n━━━━━━━━━━━━━━━━━━\n<b>للتحكم:</b> اكتب «الأوامر»\n<b>للذكاء الاصطناعي:</b> اكتب ديك + سؤال\n<b>لاكتشاف عالم الألعاب:</b> اكتب «الألعاب»";
const COMMAND_SECTIONS={
 protection:"🛡️ أوامر الحماية\n\nقفل ، فتح ← الأمر\nتستطيع قفل حماية كما يلي:\n\nالإنجليزية\nالدردشة\nالإشعارات\nالتثبيت\nالكل\nالتكرار\nالروابط\nالتاك\nالألعاب\nالبوتات",
 group:"⚙️ أوامر إعدادات المجموعة\n\nإعدادات المضاد\nإعدادات الميوزك\nإعدادات التسليه\nإعدادات الألعاب\nإعدادات الايدي\nإعدادات الترحيب\nإعدادات الرتب\nإعدادات المالك\nإعدادات المسح\nالإعدادات أو الحماية\nإعدادات السبام\nإعدادات التحكم\nإعدادات السوبر\nإعدادات الهمسة\nترند\nلقبي\nيوت\nرتبتي\nالتفاعل\nرسائلي\nسحكاتي\nانذار\nتحكم\nطرد\nكتم\nحظر\nالغاء حظر\nالغاء كتم\nتقييد\nالغاء تقييد\nتنزيل الكل\nكشف القيود\nرفع القيود\nتثبيت\nالمجموعه\nانشاء رابط\nترتيب الأوامر\nالغاء تثبيت الكل\nكشف البوتات\nايدي المجموعه\nاضف لقب + بالرد\nمنع / الغاء منع + الكلمه",
 activation:"🔛 أوامر التفعيل والتعطيل\n\nاستخدم «تفعيل» أو «تعطيل» مع كل أمر مما يلي:\n\nالتاك\nالاهداء\nالرفع\nالحظر\nالاذكار\nالايدي\nالتفاعل\nالالعاب\nاطردني\nنزلني\nالرابط\nكول\nالتحذير\nالترحيب\nالترحيب الثانوي\nقبول الطلبات\nتحديد الجنس\nوضع حسابي\nالثنائي\nاليوتيوب\nردود البوت\nردود المدير\nالوضع الليلي",
 deletion:"🧹 أوامر المسح\n\nمسح امر\nمسح الرابط\nمسح الايدي\nمسح + رقم\nمسح الوصف\nمسح القوانين\nمسح الترحيب\nمسح قائمه المنع\nمسح ردود المدير\nمسح الردود المتعدده\nمسح الاوامر المضافه\nمسح التاكات\nمسح رد متعدد",
 basic:"📌 أوامر أساسية\n\nاوامر التنظيف\nنقل ملكيه\nتصفير الترند\nكتم عام\nالغاء كتم عام\nالمكتومين عام\nحظر عام\nالغاء حظر عام\nالمحضورين عام\nتغيير رمز السورس\nالاوامر المضافه\nالتاكات\nالقوانين\nقائمه المنع\nالمنشئين الاساسيين\nالمنشئين\nالمدراء\nالادمنيه\nالمميزين\nالمقيدين\nالمكتومين\nالمحظورين\nالمالكين\nالمطورين\nالمحظورين عام\nالمكتومين عام\nالمطورين الثانويين\nالمميزين عام\nالمطورين الاساسيين"
};
async function sendDictatorWelcome(env,chatId){
 const keyboard=[[{text:"➕ أضفني للمجموعة",url:"https://t.me/Dictator6bot?startgroup=true"},{text:"👨‍💻 المطور",url:"https://t.me/Dictator_EG"}],[{text:"📢 قناة التحديث",url:"https://t.me/Dictator_channel2"},{text:"🎮 الألعاب",callback_data:"welcomegames:open"}]];
 let photo=null;
 try{const row=await env.DB.prepare("SELECT value FROM bot_assets WHERE key='command_photo'").first();photo=row?.value||null;}catch(e){console.error("Welcome photo lookup failed:",e);}
 if(photo){
  const response=await api(env,"sendPhoto",{chat_id:chatId,photo,caption:DICTATOR_WELCOME,parse_mode:"HTML",reply_markup:{inline_keyboard:keyboard}});
  const data=await response.json().catch(()=>({ok:false}));
  if(data.ok)return response;
  console.error("Welcome sendPhoto failed:",data.description||data.error_code);
 }
 return api(env,"sendMessage",{chat_id:chatId,text:DICTATOR_WELCOME,parse_mode:"HTML",reply_markup:{inline_keyboard:keyboard}});
}
const commandHomeText="أهلاً بك عزيزي في لوحة أوامر السورس. اضغط على أي قسم لعرض أوامره بالتفصيل:";
const commandHomeKeyboard=[
 [{text:"🛡️ أوامر الحماية",callback_data:"cmdmenu:protection"}],
 [{text:"⚙️ أوامر إعدادات المجموعة",callback_data:"cmdmenu:group"}],
 [{text:"🔛 أوامر التفعيل والتعطيل",callback_data:"cmdmenu:activation"}],
 [{text:"🧹 أوامر المسح",callback_data:"cmdmenu:deletion"}],
 [{text:"📌 أوامر أساسية",callback_data:"cmdmenu:basic"}]
];
async function currentBotPhoto(env){
 try{
  const saved=await env.DB.prepare("SELECT value FROM bot_assets WHERE key='command_photo'").first().catch(()=>null);
  if(saved?.value)return saved.value;
 }catch{}
 try{
  const username=String(env.BOT_USERNAME||"Dictator6bot").replace(/^@/,"");
  const chatResponse=await api(env,"getChat",{chat_id:"@"+username});
  const chatData=await chatResponse.json().catch(()=>({ok:false}));
  const chatPhoto=chatData.result?.photo?.big_file_id||chatData.result?.photo?.small_file_id;
  if(chatData.ok&&chatPhoto)return chatPhoto;
  const meResponse=await api(env,"getMe",{});
  const me=await meResponse.json().catch(()=>({ok:false}));
  if(!me.ok)return null;
  const photosResponse=await api(env,"getUserProfilePhotos",{user_id:me.result.id,limit:1});
  const photos=await photosResponse.json().catch(()=>({ok:false}));
  const first=photos.result?.photos?.[0];
  return photos.ok&&first?.length?first[first.length-1].file_id:null;
 }catch(e){console.error("currentBotPhoto failed",e);return null;}
}
async function sendCommandsCard(env,chatId){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_command_cards(chat_id TEXT PRIMARY KEY,message_id INTEGER NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 const previous=await env.DB.prepare("SELECT message_id FROM bot_command_cards WHERE chat_id=?").bind(String(chatId)).first();
 if(previous?.message_id){
  const removed=await api(env,"deleteMessage",{chat_id:chatId,message_id:Number(previous.message_id)});
  const result=await removed.json().catch(()=>({ok:false}));
  if(!result.ok)console.error("Previous command card could not be deleted:",result.description||result.error_code);
 }
 const photo=await currentBotPhoto(env);
 let result=null;
 if(photo){
  const r=await api(env,"sendPhoto",{chat_id:chatId,photo,caption:commandHomeText,parse_mode:"HTML",reply_markup:{inline_keyboard:commandHomeKeyboard}});
  const d=await r.json().catch(()=>({ok:false}));
  if(d.ok)result=d.result;else console.error("sendPhoto failed:",d.description||d.error_code);
 }
 if(!result){
  const r=await api(env,"sendMessage",{chat_id:chatId,text:commandHomeText,reply_markup:{inline_keyboard:commandHomeKeyboard}});
  const d=await r.json().catch(()=>({ok:false}));
  if(d.ok)result=d.result;else console.error("sendMessage command fallback failed:",d.description||d.error_code);
 }
 if(result?.message_id)await env.DB.prepare("INSERT INTO bot_command_cards(chat_id,message_id,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(chat_id) DO UPDATE SET message_id=excluded.message_id,updated_at=CURRENT_TIMESTAMP").bind(String(chatId),Number(result.message_id)).run();
 return result;
}

async function showCommandMenu(env,q,section){
 const chat=q.message.chat.id,id=q.message.message_id;
 if(section==="home"){if(q.message.photo)return api(env,"editMessageCaption",{chat_id:chat,message_id:id,caption:commandHomeText,reply_markup:{inline_keyboard:commandHomeKeyboard}});return edit(env,chat,id,{text:commandHomeText,keyboard:commandHomeKeyboard});}
 const text=COMMAND_SECTIONS[section];if(!text)return answer(env,q.id,"قسم غير معروف.");
 const keyboard=[[{text:"↩️ الرجوع للقائمة الرئيسية",callback_data:"cmdmenu:home"}]];
 if(q.message.photo)return api(env,"editMessageCaption",{chat_id:chat,message_id:id,caption:text,reply_markup:{inline_keyboard:keyboard}});
 return edit(env,chat,id,{text,keyboard});
}

const answer=(env,id,text)=>api(env,"answerCallbackQuery",{callback_query_id:id,text});
const dominoFace=tile=>{const a=Math.min(tile[0],tile[1]),b=Math.max(tile[0],tile[1]),index=6*a-(a*(a-1))/2+b;return String.fromCodePoint(0x1F032+index*2);};
const edit=(env,chat_id,message_id,v)=>api(env,"editMessageText",{chat_id,message_id,text:v.text,reply_markup:{inline_keyboard:v.keyboard}});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const editGame=async(env,chat_id,message_id,state,view=renderGame(state))=>{
 for(let attempt=0;attempt<3;attempt++){
  const response=await edit(env,chat_id,message_id,view),payload=await response.json();
  if(payload.ok||/message is not modified/i.test(payload.description||""))return response;
  if(payload.error_code===429&&attempt<2){await pause(((payload.parameters?.retry_after)||1)*1000+150);continue;}
  throw new Error(payload.description||"تعذر تحديث لوحة اللعبة.");
 }
 throw new Error("تعذر تحديث لوحة اللعبة بعد إعادة المحاولة.");
};
const uid=()=>crypto.randomUUID().replaceAll("-","").slice(0,12);
async function activeGameForPlayer(env,chatId,userId,exceptGameId=null){
 const rows=await env.DB.prepare("SELECT id,state_json FROM games WHERE chat_id=? AND status='active' ORDER BY updated_at DESC LIMIT 40").bind(String(chatId)).all();
 for(const row of rows.results||[]){
  if(exceptGameId&&row.id===exceptGameId)continue;
  try{const state=JSON.parse(row.state_json||"{}");if((state.players||[]).some(player=>String(player?.id)===String(userId)))return row;}catch{}
 }
 return null;
}
async function promptActiveGame(env,chatId,userId,active){
 let state={};try{state=JSON.parse(active?.state_json||"{}");}catch{}
 const name=GAME_TYPES[state.type]?.name||(state.type==="hide"?"الاختباء والبحث":"المباراة الحالية");
 return send(env,chatId,"⚠️ أنت تلعب حاليًا: "+name+"\nتحب تعمل إيه؟",[
  [{text:"🛑 إنهاء المباراة الحالية",callback_data:"busyend:"+active.id}],
  [{text:"▶️ إكمال المباراة الحالية",callback_data:"busycontinue:"+active.id}]
 ]);
}
async function finishActiveGameForPrompt(env,q,id){
 const game=await env.DB.prepare("SELECT * FROM games WHERE id=? AND status='active'").bind(id).first();
 if(!game)return answer(env,q.id,"المباراة انتهت بالفعل.");
 let state={};try{state=JSON.parse(game.state_json||"{}");}catch{}
 if(!(state.players||[]).some(player=>String(player?.id)===String(q.from.id)))return answer(env,q.id,"هذا الخيار متاح للاعب المشارك فقط.");
 const changed=await env.DB.prepare("UPDATE games SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='active'").bind(id).run();
 if(!changed.meta?.changes)return answer(env,q.id,"المباراة انتهت بالفعل.");
 const views=(await env.DB.prepare("SELECT chat_id,message_id FROM game_views WHERE game_id=?").bind(id).all()).results||[];
 const targets=views.length?views:[{chat_id:game.chat_id,message_id:game.message_id}];
 for(const target of targets){await send(env,target.chat_id,"🚪 انتهت المباراة بناءً على اختيار اللاعب.",[]);await deleteGameMessage(env,target.chat_id,target.message_id,"🚪 انتهت المباراة.");}
 await env.DB.prepare("DELETE FROM game_views WHERE game_id=?").bind(id).run();
 await answer(env,q.id,"انتهت المباراة الحالية. ارجع واختر اللعبة الجديدة التي تريدها.");
 return edit(env,q.message.chat.id,q.message.message_id,{text:"✅ انتهت المباراة الحالية. يمكنك الآن اختيار لعبة جديدة من القائمة.",keyboard:[]});
}
const gameViewWithCancel=(view,gameId)=>{
 const keyboard=(view.keyboard||[]).map(row=>[...row]);
 keyboard.push([{text:"❌ إلغاء المباراة",callback_data:"exit:"+gameId}]);
 return {...view,keyboard};
};
async function deleteGameMessage(env,chatId,messageId,fallbackText="انتهت المباراة."){
 const removed=await api(env,"deleteMessage",{chat_id:chatId,message_id:messageId});
 const payload=await removed.json().catch(()=>({ok:false}));
 if(payload.ok)return true;
 try{await edit(env,chatId,messageId,{text:fallbackText,keyboard:[]});}catch{}
 return false;
}
let privateChallengeSchemaReady=false;
async function ensurePrivateChallengeSchema(env){
 if(privateChallengeSchemaReady)return;
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_users(user_id TEXT PRIMARY KEY,username TEXT,first_name TEXT,last_name TEXT,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_bot_users_username ON bot_users(username)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS private_invite_drafts(user_id TEXT PRIMARY KEY,game_type TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS game_views(game_id TEXT NOT NULL,user_id TEXT NOT NULL,chat_id TEXT NOT NULL,message_id INTEGER NOT NULL,PRIMARY KEY(game_id,user_id),UNIQUE(chat_id,message_id))").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_game_views_message ON game_views(chat_id,message_id)").run();
 privateChallengeSchemaReady=true;
}
async function startPrivateGame(env,inv){
 await ensurePrivateChallengeSchema(env);
 const pairKey="private:"+[String(inv.challenger_id),String(inv.opponent_id)].sort().join(":");
 const challengerActive=await activeGameForPlayer(env,pairKey,inv.challenger_id);
 if(challengerActive){await promptActiveGame(env,inv.challenger_id,inv.challenger_id,challengerActive);throw new Error("لديك مباراة خاصة نشطة. اختر إنهاءها أو إكمالها ثم أرسل الدعوة مجددًا.");}
 const opponentActive=await activeGameForPlayer(env,pairKey,inv.opponent_id);
 if(opponentActive){await promptActiveGame(env,inv.opponent_id,inv.opponent_id,opponentActive);throw new Error("لدى صديقك مباراة خاصة نشطة. أرسل الدعوة مجددًا بعد أن ينهيها.");}
 const p1={id:String(inv.challenger_id),name:inv.challenger_name},p2={id:String(inv.opponent_id),name:inv.opponent_name},gameId=uid();
 let state,view;
 if(inv.game_type==="hide"){
  state=createHideSeek(p1);state.id=gameId;state=joinHideSeek(state,p2);
  view=gameViewWithCancel(renderHideSeek(state),gameId);
  view.keyboard=view.keyboard.map(row=>row.filter(button=>button.callback_data!=="hidejoin")).filter(row=>row.length);
 }else{
  state=activateGame(newGame(inv.game_type,p1,p2));
  view=gameViewWithCancel(renderGame(state),gameId);
 }
 const sentViews=[];
 for(const player of [p1,p2]){
  const response=await api(env,"sendMessage",{chat_id:player.id,text:"⚔️ مباراة خاصة بين "+p1.name+" و"+p2.name+"\n"+view.text,reply_markup:{inline_keyboard:view.keyboard}});
  const payload=await response.json();
  if(!payload.ok||!payload.result?.message_id){
   for(const sent of sentViews)await deleteGameMessage(env,sent.chat_id,sent.message_id,"تعذر تجهيز المباراة للطرفين.");
   throw new Error("تعذر إرسال لوحة اللعبة إلى أحد اللاعبين. تأكد أن الطرفين فتحا البوت.");
  }
  sentViews.push({user_id:player.id,chat_id:player.id,message_id:payload.result.message_id});
 }
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(gameId,pairKey,sentViews[0].message_id,inv.game_type,p1.id,p1.name,p2.id,p2.name,p1.id,JSON.stringify(state)).run();
 for(const viewRow of sentViews)await env.DB.prepare("INSERT INTO game_views(game_id,user_id,chat_id,message_id) VALUES(?,?,?,?)").bind(gameId,viewRow.user_id,viewRow.chat_id,viewRow.message_id).run();
}
async function editGameForAllViews(env,game,view){
 const rows=await env.DB.prepare("SELECT chat_id,message_id FROM game_views WHERE game_id=?").bind(game.id).all();
 const targets=rows.results?.length?rows.results:[{chat_id:game.chat_id,message_id:game.message_id}];
 for(const target of targets)await editGame(env,target.chat_id,target.message_id,{},view);
 return targets;
}
async function sendPrivateInvite(env,m,username,gameType){
 await ensurePrivateChallengeSchema(env);
 const clean=String(username||"").trim().replace(/^@/,"").toLowerCase();
 if(!/^[a-z0-9_]{5,32}$/.test(clean))return send(env,m.chat.id,"اكتب اسم مستخدم صحيحًا يبدأ بـ @، مثل @username.",[]);
 if(clean===String(m.from.username||"").toLowerCase())return send(env,m.chat.id,"لا يمكنك دعوة نفسك 🙂",[]);
 const target=await env.DB.prepare("SELECT user_id,username,first_name,last_name FROM bot_users WHERE username=?").bind(clean).first();
 if(!target)return send(env,m.chat.id,"لم أجد هذا الحساب ضمن من بدأوا البوت. اطلب من صديقك فتح البوت والضغط على Start مرة واحدة، ثم أعد إرسال الدعوة.",[]);
 const pairKey="private:"+[String(m.from.id),String(target.user_id)].sort().join(":");
 const senderActive=await activeGameForPlayer(env,pairKey,m.from.id);
 if(senderActive)return promptActiveGame(env,m.chat.id,m.from.id,senderActive);
 const targetActive=await activeGameForPlayer(env,pairKey,target.user_id);
 if(targetActive)return promptActiveGame(env,target.user_id,target.user_id,targetActive);
 const inviteId=uid(),targetName=[target.first_name,target.last_name].filter(Boolean).join(" ")||target.username,gameLabel=GAME_TYPES[gameType]?.name||(gameType==="hide"?"الاختباء والبحث":gameType);
 await env.DB.prepare("INSERT INTO invitations(id,chat_id,game_type,challenger_id,challenger_name,opponent_id,opponent_name) VALUES(?,?,?,?,?,?,?)").bind(inviteId,pairKey,gameType,String(m.from.id),uname(m.from),String(target.user_id),targetName).run();
 const response=await api(env,"sendMessage",{chat_id:target.user_id,text:"🎮 وصلك تحدٍّ خاص من "+uname(m.from)+"\nاللعبة: "+gameLabel+"\n"+(GAME_TYPES[gameType]?.help||"") +"\nهل تقبل اللعب؟",reply_markup:{inline_keyboard:[[{text:"✅ قبول التحدي",callback_data:"accept:"+inviteId},{text:"❌ رفض",callback_data:"decline:"+inviteId}]]}});
 const payload=await response.json();
 if(!payload.ok){await env.DB.prepare("UPDATE invitations SET status='expired' WHERE id=?").bind(inviteId).run();return send(env,m.chat.id,"تعذر إرسال الدعوة. تأكد أن صديقك فتح البوت ولم يحظرك.",[]);}
 await env.DB.prepare("UPDATE invitations SET message_id=? WHERE id=?").bind(payload.result.message_id,inviteId).run();
 await env.DB.prepare("DELETE FROM private_invite_drafts WHERE user_id=?").bind(String(m.from.id)).run();
 return send(env,m.chat.id,"📨 أرسلت دعوة "+gameLabel+" إلى @"+clean+". سأخبرك عند قبولها.",[]);
}

const FAKE_QUESTION_LIST = [
 "إيه أكتر موقف بسيط ممكن يغيّر يومك للأحسن؟",
 "لو تقدر تسافر يوم واحد لأي مكان، هتروح فين وليه؟",
 "إيه الحاجة اللي الناس غالبًا بتفهمها عنك غلط؟",
 "لو يومك اتحوّل لفيلم، هيكون اسمه إيه؟",
 "إيه قرار صغير أخدته وفرق معاك؟",
 "إيه أكتر حاجة بتضحكك حتى لو مزاجك مش أحسن حاجة؟",
 "لو عندك ساعة فاضية من غير موبايل، هتعمل إيه؟",
 "إيه صفة بتقدّرها جدًا في أصحابك؟"
];
async function ensureGroupFeaturesSchema(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS group_memories(id INTEGER PRIMARY KEY AUTOINCREMENT,chat_id TEXT NOT NULL,message_id TEXT NOT NULL,author_id TEXT NOT NULL,author_name TEXT NOT NULL,saved_by TEXT NOT NULL,text_content TEXT NOT NULL DEFAULT '',media_type TEXT,media_file_id TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(chat_id,message_id))").run();
 const memoryColumns=await env.DB.prepare("PRAGMA table_info(group_memories)").all();
 const existingMemoryColumns=new Set((memoryColumns.results||[]).map(column=>column.name));
 if(!existingMemoryColumns.has("saved_by_name"))await env.DB.prepare("ALTER TABLE group_memories ADD COLUMN saved_by_name TEXT NOT NULL DEFAULT 'غير معروف'").run();
 if(!existingMemoryColumns.has("message_date"))await env.DB.prepare("ALTER TABLE group_memories ADD COLUMN message_date TEXT").run();
 await env.DB.prepare("UPDATE group_memories SET message_date=created_at WHERE message_date IS NULL OR message_date=''").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_group_memories_chat_date ON group_memories(chat_id,created_at DESC,id DESC)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS fake_rounds(id TEXT PRIMARY KEY,chat_id TEXT NOT NULL,host_id TEXT NOT NULL,host_name TEXT NOT NULL,question TEXT NOT NULL,real_answer TEXT,options_json TEXT,status TEXT NOT NULL DEFAULT 'waiting_answer',message_id TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_fake_rounds_chat_status ON fake_rounds(chat_id,status,created_at DESC)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS fake_votes(round_id TEXT NOT NULL,user_id TEXT NOT NULL,choice INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(round_id,user_id))").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS fake_style_optins(user_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS fake_style_samples(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL,answer TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS memory_quizzes(id TEXT PRIMARY KEY,chat_id TEXT NOT NULL,memory_id INTEGER NOT NULL,correct_author TEXT NOT NULL,options_json TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS memory_quiz_votes(quiz_id TEXT NOT NULL,user_id TEXT NOT NULL,choice INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(quiz_id,user_id))").run();
}
const shortId=()=>crypto.randomUUID().replaceAll("-","").slice(0,12);
const groupSend=async(env,chat,text,keyboard)=>{
 const response=await send(env,chat,text,keyboard||[]);
 const payload=await response.json().catch(()=>({ok:false,description:"تعذر قراءة رد Telegram"}));
 if(!payload.ok){
  console.error("Group feature Telegram send failed:",payload.description||payload.error_code);
  if(String(text).length>3500){
   return send(env,chat,"النتيجة طويلة؛ قلّل عدد النتائج أو استخدم البحث لتضييق المحفوظات.",[]);
  }
  return send(env,chat,"حصل خطأ أثناء إرسال النتيجة. جرّب الأمر مرة أخرى بعد قليل.",[]);
 }
 return response;
};
async function handleMemoryCommand(env,m,cmd){
 await ensureGroupFeaturesSchema(env);
 if(cmd.type==="save"){
  const source=m.reply_to_message;
  if(!source)return groupSend(env,m.chat.id,"ردّ على الرسالة التي تريد حفظها واكتب /save.");
  if(source.from?.is_bot)return groupSend(env,m.chat.id,"احفظ ذكريات الأعضاء، مش رسائل البوت 🙂");
  const text=String(source.text||source.caption||"").trim().slice(0,3500);
  let mediaType=null,mediaFileId=null;
  if(source.photo?.length){mediaType="photo";mediaFileId=source.photo[source.photo.length-1].file_id;}
  else if(source.video?.file_id){mediaType="video";mediaFileId=source.video.file_id;}
  else if(source.document?.file_id){mediaType="document";mediaFileId=source.document.file_id;}
  else if(source.animation?.file_id){mediaType="animation";mediaFileId=source.animation.file_id;}
  if(!text&&!mediaFileId)return groupSend(env,m.chat.id,"الرسالة دي مفيهاش نص أو مرفق أقدر أحفظه.");
  try{
   const messageDate=source.date?new Date(Number(source.date)*1000).toISOString():new Date().toISOString();
   const result=await env.DB.prepare("INSERT INTO group_memories(chat_id,message_id,author_id,author_name,saved_by,saved_by_name,text_content,media_type,media_file_id,message_date) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(String(m.chat.id),String(source.message_id),String(source.from?.id||"unknown"),uname(source.from||{}),String(m.from.id),uname(m.from),text,mediaType,mediaFileId,messageDate).run();
   // Delete the member's «حفظ» command only after the memory is safely stored.
   try{
    const removed=await api(env,"deleteMessage",{chat_id:m.chat.id,message_id:m.message_id});
    const removedPayload=await removed.json().catch(()=>({ok:false}));
    if(!removedPayload.ok)console.error("Memory save trigger cleanup failed:",removedPayload.description||removedPayload.error_code);
   }catch(error){console.error("Memory save trigger cleanup exception:",error);}
   const confirmation=await send(env,m.chat.id,"📌 اتحفظت الذكرى #"+result.meta.last_row_id+" — بواسطة "+uname(m.from)+".\nللعرض: /memories",[]);
   const confirmationPayload=await confirmation.json().catch(()=>({ok:false}));
   if(!confirmationPayload.ok){console.error("Memory save confirmation failed:",confirmationPayload.description||confirmationPayload.error_code);return;}
   const confirmationId=Number(confirmationPayload.result?.message_id);
   if(confirmationId){
    await pause(3000);
    try{
     const removed=await api(env,"deleteMessage",{chat_id:m.chat.id,message_id:confirmationId});
     const removedPayload=await removed.json().catch(()=>({ok:false}));
     if(!removedPayload.ok)console.error("Memory save confirmation cleanup failed:",removedPayload.description||removedPayload.error_code);
    }catch(error){console.error("Memory save confirmation cleanup exception:",error);}
   }
   return;
  }catch(error){
   if(/unique/i.test(String(error)))return groupSend(env,m.chat.id,"الرسالة دي محفوظة بالفعل في أرشيف المجموعة.");
   throw error;
  }
 }
 if(cmd.type==="list"||cmd.type==="search"||cmd.type==="month"||cmd.type==="today"){
  let rows;
  const columns="id,author_name,saved_by_name,text_content,media_type,media_file_id,created_at,message_date";
  if(cmd.type==="search")rows=await env.DB.prepare("SELECT "+columns+" FROM group_memories WHERE chat_id=? AND (text_content LIKE ? OR author_name LIKE ? OR saved_by_name LIKE ?) ORDER BY id DESC LIMIT 6").bind(String(m.chat.id),"%"+cmd.query+"%","%"+cmd.query+"%","%"+cmd.query+"%").all();
  else if(cmd.type==="month")rows=await env.DB.prepare("SELECT "+columns+" FROM group_memories WHERE chat_id=? AND date(created_at)>=date('now','start of month') ORDER BY created_at DESC,id DESC LIMIT 6").bind(String(m.chat.id)).all();
  else if(cmd.type==="today")rows=await env.DB.prepare("SELECT "+columns+" FROM group_memories WHERE chat_id=? AND date(created_at)=date('now') ORDER BY created_at DESC,id DESC LIMIT 6").bind(String(m.chat.id)).all();
  else rows=await env.DB.prepare("SELECT "+columns+" FROM group_memories WHERE chat_id=? ORDER BY id DESC LIMIT 6").bind(String(m.chat.id)).all();
  const items=rows.results||[];
  const heading=cmd.type==="search"?"🔎 نتائج البحث":cmd.type==="month"?"🗓 ذكريات الشهر":cmd.type==="today"?"📅 ذكريات اليوم":"📚 محفوظات المجموعة";
  if(!items.length){await groupSend(env,m.chat.id,heading+"\n\nمفيش ذكريات محفوظة في الفترة دي.");return;}
  let page=heading;
  for(const item of items){
   const entry=formatGroupMemory(item);
   if((page+"\n\n"+entry).length>3500){
    await groupSend(env,m.chat.id,page);
    page=heading+" (تكملة)\n\n"+entry;
   }else page+="\n\n"+entry;
  }
  if(page)await groupSend(env,m.chat.id,page);
  for(const r of items){if(!r.media_file_id)continue;const method={photo:"sendPhoto",video:"sendVideo",document:"sendDocument",animation:"sendAnimation"}[r.media_type];if(method)await api(env,method,{chat_id:m.chat.id,[r.media_type]:r.media_file_id,caption:"ذكرى #"+r.id+" — "+r.author_name+" — "+r.created_at});}
  return;
 }
 if(cmd.type==="delete"){
  const row=await env.DB.prepare("SELECT author_id,saved_by FROM group_memories WHERE id=? AND chat_id=?").bind(cmd.id,String(m.chat.id)).first();
  if(!row)return groupSend(env,m.chat.id,"مش لاقي الذكرى دي في أرشيف المجموعة.");
  if(String(m.from.id)!==String(row.author_id)&&String(m.from.id)!==String(row.saved_by))return groupSend(env,m.chat.id,"حذف الذكرى متاح لصاحب الرسالة أو الشخص اللي حفظها فقط.");
  await env.DB.prepare("DELETE FROM group_memories WHERE id=? AND chat_id=?").bind(cmd.id,String(m.chat.id)).run();
  return groupSend(env,m.chat.id,"🗑 اتحذفت الذكرى #"+cmd.id+" من أرشيف المجموعة.");
 }
}

async function startMemoryQuiz(env,m){
 await ensureGroupFeaturesSchema(env);
 const memory=await env.DB.prepare("SELECT id,author_id,author_name,text_content FROM group_memories WHERE chat_id=? AND text_content<>'' ORDER BY RANDOM() LIMIT 1").bind(String(m.chat.id)).first();
 if(!memory)return groupSend(env,m.chat.id,"احفظوا شوية ذكريات نصية الأول باستخدام /save.");
 const others=await env.DB.prepare("SELECT author_id,MAX(author_name) AS author_name FROM group_memories WHERE chat_id=? AND author_id<>? GROUP BY author_id ORDER BY RANDOM() LIMIT 2").bind(String(m.chat.id),String(memory.author_id)).all();
 if((others.results||[]).length<2)return groupSend(env,m.chat.id,"محتاج 3 أعضاء على الأقل عندهم ذكريات محفوظة عشان نبدأ التحدي.");
 const options=[memory.author_name,...others.results.map(x=>x.author_name)];
 for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
 const id=shortId();
 await env.DB.prepare("INSERT INTO memory_quizzes(id,chat_id,memory_id,correct_author,options_json) VALUES(?,?,?,?,?)").bind(id,String(m.chat.id),memory.id,memory.author_name,JSON.stringify(options)).run();
 return groupSend(env,m.chat.id,"🕵️ مين قال كده؟\n\n«"+memory.text_content.slice(0,260)+"»\n\nاختار صاحب الذكرى:",options.map((name,index)=>[{text:name,callback_data:"memoryquiz:"+id+":"+index}]));
}
async function handleMemoryQuizCallback(env,q,id,choice){
 await ensureGroupFeaturesSchema(env);
 const quiz=await env.DB.prepare("SELECT * FROM memory_quizzes WHERE id=? AND chat_id=? AND status='open'").bind(id,String(q.message.chat.id)).first();
 if(!quiz)return answer(env,q.id,"التحدي انتهى.");
 const existing=await env.DB.prepare("SELECT 1 AS yes FROM memory_quiz_votes WHERE quiz_id=? AND user_id=?").bind(id,String(q.from.id)).first();
 if(existing)return answer(env,q.id,"جاوبت على التحدي ده بالفعل.");
 const options=JSON.parse(quiz.options_json||"[]");
 if(!Number.isInteger(choice)||choice<0||choice>=options.length)return answer(env,q.id,"اختيار غير صالح.");
 const saved=await env.DB.prepare("INSERT OR IGNORE INTO memory_quiz_votes(quiz_id,user_id,choice) VALUES(?,?,?)").bind(id,String(q.from.id),choice).run();
 if(!saved.meta?.changes)return answer(env,q.id,"جاوبت على التحدي ده بالفعل.");
 return answer(env,q.id,options[choice]===quiz.correct_author?"إجابة صحيحة! 👏":"مش هي دي؛ صاحب الذكرى هو "+quiz.correct_author+".");
}

async function startFakeRound(env,m){
 if(m.chat.type==="private")return groupSend(env,m.chat.id,"اللعبة دي بتبدأ من داخل مجموعة.");
 await ensureGroupFeaturesSchema(env);
 const active=await env.DB.prepare("SELECT id FROM fake_rounds WHERE chat_id=? AND status IN ('waiting_answer','voting') ORDER BY created_at DESC LIMIT 1").bind(String(m.chat.id)).first();
 if(active)return groupSend(env,m.chat.id,"في جولة «مين المزيّف؟» شغالة بالفعل في المجموعة. خلّصوها الأول.");
 const id=shortId(),question=FAKE_QUESTION_LIST[Math.floor(Math.random()*FAKE_QUESTION_LIST.length)];
 await env.DB.prepare("INSERT INTO fake_rounds(id,chat_id,host_id,host_name,question,status) VALUES(?,?,?,?,?,'waiting_answer')").bind(id,String(m.chat.id),String(m.from.id),uname(m.from),question).run();
 const dm=await api(env,"sendMessage",{chat_id:m.from.id,text:"🎭 مين المزيّف؟\nالسؤال: "+question+"\n\nجاوب في الخاص بإجابة طبيعية من عندك. إجابتك وحدها هتظهر ضمن 3 اختيارات في المجموعة."});
 const payload=await dm.json();
 if(!payload.ok){await env.DB.prepare("UPDATE fake_rounds SET status='cancelled' WHERE id=?").bind(id).run();return groupSend(env,m.chat.id,"مش قادر أبعتلك في الخاص. افتح البوت واضغط Start، وبعدها ابدأ الجولة تاني.");}
 return groupSend(env,m.chat.id,"🎭 بدأت جولة «مين المزيّف؟»!\nبعتّ السؤال لـ "+uname(m.from)+" في الخاص. استنوا إجابته، وبعدها صوّتوا لاكتشاف الرد الحقيقي.");
}
function parseAiFakeAnswers(raw){
 const text=String(raw||"").trim();
 const start=text.indexOf("["),end=text.lastIndexOf("]");
 if(start<0||end<=start)return null;
 try{
  const value=JSON.parse(text.slice(start,end+1));
  if(!Array.isArray(value)||value.length<2)return null;
  const answers=value.slice(0,2).map(x=>String(typeof x==="string"?x:x?.answer||"").trim()).filter(x=>x.length>=3&&x.length<=500);
  return answers.length===2&&answers[0]!==answers[1]?answers:null;
 }catch{return null;}
}
async function submitFakeAnswer(env,m,round,answerText){
 if(!env.AI){await env.DB.prepare("UPDATE fake_rounds SET status='cancelled' WHERE id=?").bind(round.id).run();return send(env,m.chat.id,"الذكاء الاصطناعي مش متاح دلوقتي؛ اتلغت الجولة من غير حفظ إجابتك.");}
 const profile=await env.DB.prepare("SELECT answer FROM fake_style_samples WHERE user_id=? ORDER BY id DESC LIMIT 5").bind(String(m.from.id)).all();
 const style=profile.results?.length?profile.results.map((x,i)=>(i+1)+". "+x.answer).join("\n"):"لا توجد أمثلة أسلوب محفوظة بموافقة اللاعب.";
 const prompt="اكتب إجابتين بديلتين مضللتين للسؤال التالي، قريبتين من أسلوب صاحب الإجابة الحقيقية لكن ليستا نسخًا منها. لا تغيّر الموضوع ولا تذكر أنها مزيفة. لا تستنتج معلومات شخصية غير موجودة. أخرج JSON array فقط من عنصرين نصيين.\nالسؤال: "+round.question+"\nالإجابة الحقيقية: "+answerText+"\nأمثلة أسلوب وافق اللاعب على حفظها (إن وجدت):\n"+style;
 let fakes;
 try{const result=await env.AI.run(AI_MODEL,{messages:[{role:"system",content:"أنت مولّد خيارات للعبة اجتماعية. لا تكتب سوى JSON صالح."},{role:"user",content:prompt}],max_tokens:220,temperature:0.85});fakes=parseAiFakeAnswers(result?.response||result?.output_text);}catch(error){console.error("Fake game AI failed",error);}
 if(!fakes){await env.DB.prepare("UPDATE fake_rounds SET status='cancelled' WHERE id=?").bind(round.id).run();return send(env,m.chat.id,"ملحقتش أجهز الاختيارات المضللة بسبب مشكلة في الذكاء الاصطناعي. اتلغت الجولة، وإجابتك مش هتظهر.");}
 const options=[{text:answerText,real:true},{text:fakes[0],real:false},{text:fakes[1],real:false}];
 for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
 options.forEach((o,i)=>o.index=i);
 await env.DB.prepare("UPDATE fake_rounds SET real_answer=?,options_json=?,status='voting' WHERE id=? AND status='waiting_answer'").bind(answerText,JSON.stringify(options),round.id).run();
 const posted=await api(env,"sendMessage",{chat_id:round.chat_id,text:"🎭 مين المزيّف؟\nالسؤال: "+round.question+"\n\nاختار الإجابة الحقيقية من بين الثلاثة:",reply_markup:{inline_keyboard:options.map(o=>[{text:String.fromCharCode(65+o.index)+". "+o.text.slice(0,45),callback_data:"fakevote:"+round.id+":"+o.index}]).concat([[{text:"🏁 كشف الإجابة",callback_data:"fakeclose:"+round.id}]])}});
 const postedPayload=await posted.json();
 if(!postedPayload.ok){await env.DB.prepare("UPDATE fake_rounds SET status='cancelled' WHERE id=?").bind(round.id).run();return send(env,m.chat.id,"تعذر نشر لوحة التصويت؛ اتلغت الجولة.");}
 await env.DB.prepare("UPDATE fake_rounds SET message_id=? WHERE id=? AND status='voting'").bind(String(postedPayload.result.message_id),round.id).run();
 await send(env,m.chat.id,"وصلت الإجابة للمجموعة. التصويت مفتوح لحد ما صاحب الجولة يكشف النتيجة.",[]);
 return send(env,m.from.id,"هل تسمح بحفظ إجابتك كنموذج لأسلوبك في الجولات القادمة؟ الحفظ اختياري، وتقدر ترفض من غير أي تأثير على اللعبة.",[[{text:"أوافق على الحفظ",callback_data:"fakeconsent:yes:"+round.id},{text:"لا، بدون حفظ",callback_data:"fakeconsent:no:"+round.id}]]);
}
async function handleFakePrivateMessage(env,m){
 if(m.chat.type!=="private"||!m.text||String(m.text).startsWith("/"))return false;
 await ensureGroupFeaturesSchema(env);
 const round=await env.DB.prepare("SELECT * FROM fake_rounds WHERE host_id=? AND status='waiting_answer' AND created_at>=datetime('now','-15 minutes') ORDER BY created_at DESC LIMIT 1").bind(String(m.from.id)).first();
 if(!round)return false;
 const answerText=String(m.text).trim().slice(0,500);
 if(answerText.length<3)return send(env,m.chat.id,"اكتب إجابة أطول شوية (3 أحرف على الأقل)."),true;
 await submitFakeAnswer(env,m,round,answerText);
 return true;
}

function memoryMenuKeyboard(){
 return [
  [{text:"📅 ذكريات اليوم",callback_data:"mem:today:0"},{text:"🗓 هذا الأسبوع",callback_data:"mem:week:0"}],
  [{text:"📆 هذا الشهر",callback_data:"mem:month:0"},{text:"📚 كل المحفوظات",callback_data:"mem:all:0"}],
  [{text:"🔎 البحث في الذكريات",callback_data:"mem:search"}]
 ];
}
async function showMemoryPage(env,chatId,category="all",page=0,messageId=null){
 const labels={all:"📚 كل المحفوظات",today:"📅 ذكريات اليوم",week:"🗓 ذكريات الأسبوع",month:"📆 ذكريات الشهر"};
 if(!labels[category]||!Number.isInteger(page)||page<0||page>10000)return groupSend(env,chatId,"طلب عرض غير صالح.");
 const columns="id,author_name,saved_by_name,text_content,media_type,media_file_id,created_at,message_date";
 const range=category==="all"?null:cairoPeriodRange(Date.now(),category);
 let query="SELECT "+columns+" FROM group_memories WHERE chat_id=?";
 const args=[String(chatId)];
 if(range){query+=" AND strftime('%s',created_at)>=? AND strftime('%s',created_at)<?";args.push(String(Math.floor(range.start/1000)),String(Math.floor(range.end/1000)));}
 query+=" ORDER BY created_at DESC,id DESC LIMIT 7 OFFSET ?";
 args.push(page*6);
 const result=await env.DB.prepare(query).bind(...args).all();
 const rows=result.results||[],items=rows.slice(0,6);
 let body=labels[category]+"\n";
 if(!items.length)body+="\nمفيش ذكريات محفوظة في الفترة دي.";
 else body+="\n"+items.map(item=>formatGroupMemory(item)).join("\n\n");
 const keyboard=[];
 const nav=[];
 if(page>0)nav.push({text:"⬅️ السابق",callback_data:"mem:"+category+":"+(page-1)});
 if(rows.length>6)nav.push({text:"التالي ➡️",callback_data:"mem:"+category+":"+(page+1)});
 if(nav.length)keyboard.push(nav);
 keyboard.push([{text:"↩️ قائمة المحفوظات",callback_data:"mem:home"}]);
 let response;
 if(messageId){
  response=await edit(env,chatId,messageId,{text:body.slice(0,3900),keyboard});
  const payload=await response.json().catch(()=>({ok:false}));
  if(!payload.ok&&!/message is not modified/i.test(payload.description||""))return groupSend(env,chatId,"تعذر تحديث قائمة الذكريات. جرّب مرة أخرى.");
 }else response=await groupSend(env,chatId,body.slice(0,3900),keyboard);
 for(const item of items){
  if(!item.media_file_id)continue;
  const method={photo:"sendPhoto",video:"sendVideo",document:"sendDocument",animation:"sendAnimation"}[item.media_type];
  if(method)await api(env,method,{chat_id:chatId,[item.media_type]:item.media_file_id,caption:"ذكرى #"+item.id+" — "+item.author_name});
 }
 return response;
}
async function showMemoryMenu(env,chatId,messageId=null){
 const text="📚 أرشيف ذكريات المجموعة\nاختار الفترة اللي تحب تشوف محفوظاتها:";
 if(messageId)return edit(env,chatId,messageId,{text,keyboard:memoryMenuKeyboard()});
 return groupSend(env,chatId,text,memoryMenuKeyboard());
}
async function handleMemoryCallback(env,q,parts){
 const chatId=String(q.message.chat.id),action=parts[1];
 if(action==="home"){await answer(env,q.id,"");return showMemoryMenu(env,chatId,q.message.message_id);}
 if(action==="search"){await answer(env,q.id,"استخدم أمر البحث مع كلمة أو عبارة.");return edit(env,chatId,q.message.message_id,{text:"🔎 للبحث اكتب في المجموعة:\n/memory_search كلمة البحث",keyboard:[[ {text:"↩️ رجوع",callback_data:"mem:home"} ]]});}
 const page=Number(parts[2]||0);
 if(!["all","today","week","month"].includes(action)||!Number.isInteger(page)||page<0)return answer(env,q.id,"اختيار غير صالح.");
 await answer(env,q.id,"");
 return showMemoryPage(env,chatId,action,page,q.message.message_id);
}
async function ensureReminderSchema(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS group_reminders(id INTEGER PRIMARY KEY AUTOINCREMENT,chat_id TEXT NOT NULL,source_message_id TEXT,source_author_name TEXT NOT NULL,created_by_id TEXT NOT NULL,created_by_name TEXT NOT NULL,text_content TEXT NOT NULL,due_at INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,sent_at TEXT,anonymous INTEGER NOT NULL DEFAULT 0)").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_group_reminders_due ON group_reminders(status,due_at)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS reminder_drafts(chat_id TEXT NOT NULL,user_id TEXT NOT NULL,source_message_id TEXT,source_author_name TEXT NOT NULL,text_content TEXT NOT NULL,amount INTEGER,due_at INTEGER,stage TEXT NOT NULL,bot_message_ids TEXT NOT NULL DEFAULT '[]',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,anonymous INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(chat_id,user_id))").run();
 const reminderColumns=await env.DB.prepare("PRAGMA table_info(group_reminders)").all();
 if(!(reminderColumns.results||[]).some(column=>column.name==="anonymous"))await env.DB.prepare("ALTER TABLE group_reminders ADD COLUMN anonymous INTEGER NOT NULL DEFAULT 0").run();
 const draftColumns=await env.DB.prepare("PRAGMA table_info(reminder_drafts)").all();
 if(!(draftColumns.results||[]).some(column=>column.name==="bot_message_ids"))await env.DB.prepare("ALTER TABLE reminder_drafts ADD COLUMN bot_message_ids TEXT NOT NULL DEFAULT '[]'").run();
 if(!(draftColumns.results||[]).some(column=>column.name==="trigger_message_id"))await env.DB.prepare("ALTER TABLE reminder_drafts ADD COLUMN trigger_message_id INTEGER").run();
 if(!(draftColumns.results||[]).some(column=>column.name==="anonymous"))await env.DB.prepare("ALTER TABLE reminder_drafts ADD COLUMN anonymous INTEGER NOT NULL DEFAULT 0").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS reminder_handoffs(token TEXT PRIMARY KEY,user_id TEXT NOT NULL,chat_id TEXT NOT NULL,message_id INTEGER NOT NULL,expires_at INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_reminder_handoffs_expiry ON reminder_handoffs(expires_at)").run();
}
async function sendReminderStep(env,chatId,userId,text,keyboard){
 const response=await send(env,chatId,text,keyboard||[]);
 const payload=await response.json().catch(()=>({ok:false,description:"تعذر قراءة رد Telegram"}));
 if(!payload.ok){console.error("Reminder setup message failed:",payload.description||payload.error_code);return null;}
 const messageId=payload.result?.message_id;
 if(messageId){
  const draft=await env.DB.prepare("SELECT bot_message_ids FROM reminder_drafts WHERE chat_id=? AND user_id=?").bind(String(chatId),String(userId)).first();
  let ids=[];try{ids=JSON.parse(draft?.bot_message_ids||"[]");}catch{}
  if(!ids.includes(Number(messageId)))ids.push(Number(messageId));
  await env.DB.prepare("UPDATE reminder_drafts SET bot_message_ids=? WHERE chat_id=? AND user_id=?").bind(JSON.stringify(ids),String(chatId),String(userId)).run();
 }
 return messageId;}
async function startReminder(env,m){
 await ensureReminderSchema(env);
 const source=m.reply_to_message;
 if(!source)return groupSend(env,m.chat.id,"ردّ على الرسالة اللي عايز تفتكروا بيها واكتب «تذكير».");
 const text=String(source.text||source.caption||"").trim().slice(0,2500);
 if(!text)return groupSend(env,m.chat.id,"لازم الرسالة اللي بترد عليها تحتوي على نص عشان أقدر أذكّر المجموعة بيه.");
 await env.DB.prepare("INSERT INTO reminder_drafts(chat_id,user_id,source_message_id,source_author_name,text_content,stage,trigger_message_id) VALUES(?,?,?,?,?,'destination',?) ON CONFLICT(chat_id,user_id) DO UPDATE SET source_message_id=excluded.source_message_id,source_author_name=excluded.source_author_name,text_content=excluded.text_content,amount=NULL,due_at=NULL,stage='destination',bot_message_ids='[]',trigger_message_id=excluded.trigger_message_id,created_at=CURRENT_TIMESTAMP").bind(String(m.chat.id),String(m.from.id),String(source.message_id),uname(source.from||{}),text,Number(m.message_id)).run();
 return sendReminderStep(env,m.chat.id,m.from.id,"⏰ تحب التذكير يوصلك فين؟",[
  [{text:"👥 في المجموعة",callback_data:"rdest:group"},{text:"✉️ في الخاص",callback_data:"rdest:private"}],
  [{text:"❌ إلغاء",callback_data:"rcancel"}]
 ]);
}
function googleCalendarUrl(text,dueAt){
 const start=new Date(Number(dueAt));
 if(!Number.isFinite(start.getTime()))return null;
 const end=new Date(start.getTime()+30*60*1000);
 const stamp=value=>value.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
 const params=new URLSearchParams({action:"TEMPLATE",text:String(text||"تذكير").slice(0,180),dates:stamp(start)+"/"+stamp(end),details:"تم إنشاء هذا الموعد من خلال Dictator6bot."});
 return "https://calendar.google.com/calendar/render?"+params.toString();
}
function reminderCalendarButton(text,dueAt){
 const url=googleCalendarUrl(text,dueAt);
 return url?{text:"📅 إضافة إلى Google Calendar",url}:null;
}
async function prepareReminderConfirmation(env,q,dueAt,label){
 const chatId=String(q.message.chat.id),userId=String(q.from.id);
 const result=await env.DB.prepare("UPDATE reminder_drafts SET due_at=?,stage='confirm' WHERE chat_id=? AND user_id=? AND created_at>=datetime('now','-30 minutes')").bind(dueAt,chatId,userId).run();
 if(!result.meta?.changes)return answer(env,q.id,"انتهت جلسة إعداد التذكير. ابدأ من جديد بالرد على الرسالة.");
 await answer(env,q.id,"تم اختيار الموعد");
 const when=new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",dateStyle:"medium",timeStyle:"short"}).format(new Date(dueAt));
 return edit(env,chatId,q.message.message_id,{text:"⏰ تأكيد التذكير\nالموعد: "+label+"\nالتاريخ: "+when+" بتوقيت القاهرة\n\nهل أحفظ التذكير؟",keyboard:[[{text:"✅ تأكيد وحفظ",callback_data:"rconfirm"},{text:"❌ إلغاء",callback_data:"rcancel"}]]});
}
async function handleReminderCallback(env,q,act,key){
 await ensureReminderSchema(env);
 const chatId=String(q.message.chat.id),userId=String(q.from.id);
 if(act==="rdest"){
  const draft=await env.DB.prepare("SELECT * FROM reminder_drafts WHERE chat_id=? AND user_id=? AND stage='destination' AND created_at>=datetime('now','-30 minutes')").bind(chatId,userId).first();
  if(!draft)return answer(env,q.id,"انتهت جلسة إعداد التذكير. ابدأ من جديد بالرد على الرسالة.");
  if(key==="group"){
   await env.DB.prepare("UPDATE reminder_drafts SET stage='privacy',anonymous=0 WHERE chat_id=? AND user_id=?").bind(chatId,userId).run();
   await answer(env,q.id,"اختار طريقة ظهور اسمك.");
   return edit(env,chatId,q.message.message_id,{text:"👤 تحب يظهر اسمك مع التذكير ولا ترسله متخفي؟",keyboard:[
    [{text:"👤 إظهار اسمي",callback_data:"rprivacy:visible"},{text:"🕶️ إرسال متخفي",callback_data:"rprivacy:hidden"}],
    [{text:"❌ إلغاء",callback_data:"rcancel"}]
   ]});
  }
  if(key==="private"){
   await ensurePrivateReminderSchema(env);
   await env.DB.prepare("INSERT INTO private_reminder_drafts(user_id,text_content,stage) VALUES(?,?,'choice') ON CONFLICT(user_id) DO UPDATE SET text_content=excluded.text_content,amount=NULL,due_at=NULL,stage='choice',bot_message_ids='[]',created_at=CURRENT_TIMESTAMP").bind(userId,draft.text_content).run();
   const token=crypto.randomUUID().replaceAll("-","").slice(0,16);
   const messageId=Number(q.message.message_id);
   await env.DB.prepare("INSERT INTO reminder_handoffs(token,user_id,chat_id,message_id,expires_at) VALUES(?,?,?,?,?)").bind(token,userId,chatId,messageId,Date.now()+30000).run();
   await env.DB.prepare("DELETE FROM reminder_drafts WHERE chat_id=? AND user_id=?").bind(chatId,userId).run();
   await answer(env,q.id,"اضغط الزر لفتح الخاص واستكمال الإعداد.");
   const botUsername=String(env.BOT_USERNAME||"Dictator6bot").replace(/^@/,"");
   const response=await edit(env,chatId,messageId,{text:"✉️ افتح الخاص مع البوت لاستكمال إعداد التذكير.\n\nلو ما دخلتش، الرسالة دي هتتحذف تلقائيًا بعد شوية.",keyboard:[
    [{text:"🚀 استكمال في الخاص",url:"https://t.me/"+botUsername+"?start=remind_"+token}]
   ]});
   const payload=await response.json().catch(()=>({ok:false,description:"تعذر قراءة رد Telegram"}));
   if(!payload.ok){
    console.error("Reminder handoff notice failed:",payload.description||payload.error_code);
    await env.DB.prepare("DELETE FROM reminder_handoffs WHERE token=?").bind(token).run();
    await env.DB.prepare("DELETE FROM private_reminder_drafts WHERE user_id=?").bind(userId).run();
    return;
   }
   return;
  }
  return answer(env,q.id,"اختيار غير صالح.");
 }
 if(act==="rprivacy"){
  if(!["visible","hidden"].includes(key))return answer(env,q.id,"اختيار غير صالح.");
  const anonymous=key==="hidden"?1:0;
  const changed=await env.DB.prepare("UPDATE reminder_drafts SET anonymous=?,stage='choice' WHERE chat_id=? AND user_id=? AND stage='privacy'").bind(anonymous,chatId,userId).run();
  if(!changed.meta?.changes)return answer(env,q.id,"انتهت جلسة إعداد التذكير. ابدأ من جديد بالرد على الرسالة.");
  await answer(env,q.id,anonymous?"سيظهر التذكير باسم البوت دون إظهار اسمك.":"سيظهر اسمك مع التذكير.");
  return edit(env,chatId,q.message.message_id,{text:"⏰ إمتى تحب أذكّر المجموعة بالرسالة دي؟",keyboard:[
   [{text:"بعد دقيقة",callback_data:"rquick:60"},{text:"بعد 10 دقائق",callback_data:"rquick:600"}],
   [{text:"بعد ساعة",callback_data:"rquick:3600"},{text:"بعد يوم",callback_data:"rquick:86400"}],
   [{text:"بعد أسبوع",callback_data:"rquick:604800"},{text:"بعد شهر",callback_data:"rquick:2592000"}],
   [{text:"✍️ وقت مخصص",callback_data:"rcustom"},{text:"إلغاء",callback_data:"rcancel"}]
  ]});
 }
 if(act==="rcancel"){
  await env.DB.prepare("DELETE FROM reminder_drafts WHERE chat_id=? AND user_id=?").bind(chatId,userId).run();
  return answer(env,q.id,"تم إلغاء إعداد التذكير.");
 }
 if(act==="rquick"){
  const seconds=Number(key);
  if(![60,600,3600,86400,604800,2592000].includes(seconds))return answer(env,q.id,"مدة غير صالحة.");
  const draft=await env.DB.prepare("SELECT 1 AS yes FROM reminder_drafts WHERE chat_id=? AND user_id=? AND stage='choice' AND created_at>=datetime('now','-30 minutes')").bind(chatId,userId).first();
  if(!draft)return answer(env,q.id,"ابدأ إعداد التذكير من جديد بالرد على الرسالة.");
  const dueAt=Date.now()+seconds*1000;
  const labels={60:"بعد دقيقة",600:"بعد 10 دقائق",3600:"بعد ساعة",86400:"بعد يوم",604800:"بعد أسبوع",2592000:"بعد شهر"};
  return prepareReminderConfirmation(env,q,dueAt,labels[seconds]);
 }
 if(act==="rcustom"){
  const draft=await env.DB.prepare("UPDATE reminder_drafts SET stage='number' WHERE chat_id=? AND user_id=? AND stage='choice'").bind(chatId,userId).run();
  if(!draft.meta?.changes)return answer(env,q.id,"ابدأ إعداد التذكير من جديد بالرد على الرسالة.");
  await answer(env,q.id,"");
  return edit(env,chatId,q.message.message_id,{text:"✍️ اكتب رقم المدة في رسالة، مثل 1 أو 12. الحد الأقصى 100000.",keyboard:[[ {text:"إلغاء",callback_data:"rcancel"} ]]});
 }
 if(act==="runit"){
  const units={minute:"دقيقة",hour:"ساعة",day:"يوم",week:"أسبوع",month:"شهر"};
  if(!units[key])return answer(env,q.id,"وحدة زمنية غير صالحة.");
  const draft=await env.DB.prepare("SELECT amount FROM reminder_drafts WHERE chat_id=? AND user_id=? AND stage='unit' AND created_at>=datetime('now','-30 minutes')").bind(chatId,userId).first();
  if(!draft)return answer(env,q.id,"ابدأ إعداد التذكير من جديد.");
  const dueAt=reminderDueAt(Date.now(),Number(draft.amount),key);
  if(!dueAt)return answer(env,q.id,"المدة غير صالحة.");
  return prepareReminderConfirmation(env,q,dueAt,"بعد "+draft.amount+" "+units[key]);
 }
 if(act==="rconfirm"){
  const draft=await env.DB.prepare("SELECT * FROM reminder_drafts WHERE chat_id=? AND user_id=? AND stage='confirm' AND due_at>? AND created_at>=datetime('now','-30 minutes')").bind(chatId,userId,Date.now()).first();
  if(!draft)return answer(env,q.id,"انتهت جلسة التذكير أو الموعد غير صالح. ابدأ من جديد.");
  const saved=await env.DB.prepare("INSERT INTO group_reminders(chat_id,source_message_id,source_author_name,created_by_id,created_by_name,text_content,due_at,anonymous) VALUES(?,?,?,?,?,?,?,?)").bind(chatId,draft.source_message_id,draft.source_author_name,userId,uname(q.from),draft.text_content,draft.due_at,Number(draft.anonymous||0)).run();
  let setupMessageIds=[];try{setupMessageIds=JSON.parse(draft.bot_message_ids||"[]");}catch{}
  // Confirmation is an edited copy of the original setup prompt; include it explicitly.
  setupMessageIds.push(Number(q.message.message_id));
  await env.DB.prepare("DELETE FROM reminder_drafts WHERE chat_id=? AND user_id=?").bind(chatId,userId).run();
  await answer(env,q.id,"تم حفظ التذكير.");
  for(const messageId of [...new Set(setupMessageIds.filter(Number.isFinite))]){
   try{
    const deleted=await api(env,"deleteMessage",{chat_id:chatId,message_id:messageId});
    if(deleted?.ok===false)console.error("Reminder setup message was not deleted:",deleted.description||deleted.error_code);
   }catch(error){console.error("Reminder setup message cleanup failed:",error);}
  }
  // Delete only the member's «تذكير» trigger, never the replied-to source message.
  if(Number(draft.trigger_message_id)>0){
   try{
    const removed=await api(env,"deleteMessage",{chat_id:chatId,message_id:Number(draft.trigger_message_id)});
    const result=await removed.json().catch(()=>({ok:false}));
    if(!result.ok)console.error("Reminder trigger message cleanup failed:",result.description||result.error_code);
   }catch(error){console.error("Reminder trigger message cleanup exception:",error);}
  }
  const calendarButton=reminderCalendarButton(draft.text_content,draft.due_at);
  try{
   const confirmation=await send(env,chatId,"🙃✅ تم حفظ التذكير في المجموعة.",calendarButton?[[calendarButton]]:[]);
   const payload=await confirmation.json().catch(()=>({ok:false}));
   const confirmationId=Number(payload.result?.message_id);
   if(payload.ok&&confirmationId){
    const removed=await api(env,"deleteMessage",{chat_id:chatId,message_id:confirmationId});
    const result=await removed.json().catch(()=>({ok:false}));
    if(!result.ok)console.error("Reminder save confirmation cleanup failed:",result.description||result.error_code);
   }else console.error("Reminder save confirmation was not sent:",payload.description||payload.error_code);
  }catch(error){console.error("Reminder save confirmation cleanup exception:",error);}
  return;
 }
 if(act==="rcancelid"){
  const id=Number(key);
  if(!Number.isInteger(id)||id<1)return answer(env,q.id,"رقم تذكير غير صالح.");
  const result=await env.DB.prepare("UPDATE group_reminders SET status='cancelled' WHERE id=? AND chat_id=? AND created_by_id=? AND status='pending'").bind(id,chatId,userId).run();
  return answer(env,q.id,result.meta?.changes?"تم إلغاء التذكير.":"التذكير غير موجود أو لا تملك صلاحية إلغاءه.");
 }
 return answer(env,q.id,"اختيار غير معروف.");
}
async function showPendingReminders(env,m){
 await ensureReminderSchema(env);
 const rows=await env.DB.prepare("SELECT id,created_by_name,text_content,due_at,anonymous FROM group_reminders WHERE chat_id=? AND status='pending' ORDER BY due_at ASC LIMIT 10").bind(String(m.chat.id)).all();
 if(!rows.results?.length)return groupSend(env,m.chat.id,"مفيش تذكيرات معلقة في المجموعة.");
 const keyboard=rows.results.map(row=>{const calendarButton=reminderCalendarButton(row.text_content,row.due_at);return [...(calendarButton?[calendarButton]:[]),{text:"❌ إلغاء التذكير #"+row.id,callback_data:"rcancelid:"+row.id}];});
 const body=rows.results.map(row=>{const when=new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",dateStyle:"short",timeStyle:"short"}).format(new Date(row.due_at));const creator=Number(row.anonymous)?"عضو متخفٍ":row.created_by_name;return "#"+row.id+" — "+creator+" — "+when+"\n"+row.text_content.slice(0,100);}).join("\n\n");
 return groupSend(env,m.chat.id,"⏰ التذكيرات القادمة\n\n"+body,keyboard);
}
async function handleReminderDraftMessage(env,m){
 await ensureReminderSchema(env);
 const draft=await env.DB.prepare("SELECT stage FROM reminder_drafts WHERE chat_id=? AND user_id=? AND created_at>=datetime('now','-30 minutes')").bind(String(m.chat.id),String(m.from.id)).first();
 if(!draft)return false;
 const raw=String(m.text||"").trim();
 if(draft.stage==="number"){
  const amount=parseReminderAmount(raw);
  if(!amount){await groupSend(env,m.chat.id,"اكتب رقمًا صحيحًا أكبر من صفر، مثل 1 أو 12.");return true;}
  await env.DB.prepare("UPDATE reminder_drafts SET amount=?,stage='unit' WHERE chat_id=? AND user_id=?").bind(amount,String(m.chat.id),String(m.from.id)).run();
  await sendReminderStep(env,m.chat.id,m.from.id,"اختار الوحدة:",[[{text:"دقيقة",callback_data:"runit:minute"},{text:"ساعة",callback_data:"runit:hour"}],[{text:"يوم",callback_data:"runit:day"},{text:"أسبوع",callback_data:"runit:week"},{text:"شهر",callback_data:"runit:month"}],[{text:"إلغاء",callback_data:"rcancel"}]]);
  return true;
 }
 if(draft.stage==="unit"){await groupSend(env,m.chat.id,"اختار الوحدة من الأزرار اللي ظهرت فوق.");return true;}
 if(draft.stage==="choice"||draft.stage==="confirm")return false;
 return false;
}

async function deliverDuePrivateReminders(env){
 await ensurePrivateReminderSchema(env);
 const now=Date.now(),cleanupTasks=[];
 const due=await env.DB.prepare("SELECT id,user_id,created_by_name,text_content FROM private_reminders WHERE status='pending' AND due_at<=? ORDER BY due_at ASC LIMIT 40").bind(now).all();
 for(const reminder of due.results||[]){
  const claimed=await env.DB.prepare("UPDATE private_reminders SET status='sending' WHERE id=? AND status='pending' AND due_at<=?").bind(reminder.id,now).run();
  if(!claimed.meta?.changes)continue;
  try{
   const response=await api(env,"sendMessage",{chat_id:reminder.user_id,text:"⏰ تذكيرك\n👤 "+reminder.created_by_name+"، ده التذكير اللي طلبته:\n\n«"+String(reminder.text_content||"").slice(0,2800)+"»"});
   const payload=await response.json();
   if(payload.ok){
    await env.DB.prepare("UPDATE private_reminders SET status='sent',sent_at=CURRENT_TIMESTAMP WHERE id=? AND status='sending'").bind(reminder.id).run();
    const messageId=Number(payload.result?.message_id);
    if(messageId)cleanupTasks.push((async()=>{await pause(5000);const removed=await api(env,"deleteMessage",{chat_id:reminder.user_id,message_id:messageId});const result=await removed.json().catch(()=>({ok:false}));if(!result.ok)console.error("Private reminder auto-delete failed:",result.description||result.error_code);})());
   }else{console.error("Private reminder delivery failed:",payload.description||payload.error_code);await env.DB.prepare("UPDATE private_reminders SET status='pending' WHERE id=? AND status='sending'").bind(reminder.id).run();}
  }catch(error){console.error("Private reminder delivery exception:",error);await env.DB.prepare("UPDATE private_reminders SET status='pending' WHERE id=? AND status='sending'").bind(reminder.id).run();}
 }
 await Promise.allSettled(cleanupTasks);
}
async function cleanupExpiredReminderHandoffs(env){
 await ensureReminderSchema(env);
 const now=Date.now();
 const rows=await env.DB.prepare("SELECT token,chat_id,message_id FROM reminder_handoffs WHERE expires_at<=? ORDER BY expires_at ASC LIMIT 50").bind(now).all();
 for(const row of rows.results||[]){
  try{
   const response=await api(env,"deleteMessage",{chat_id:row.chat_id,message_id:Number(row.message_id)});
   const payload=await response.json().catch(()=>({ok:false}));
   if(!payload.ok)console.error("Expired reminder handoff cleanup failed:",payload.description||payload.error_code);
  }catch(error){console.error("Expired reminder handoff cleanup exception:",error);}
  await env.DB.prepare("DELETE FROM reminder_handoffs WHERE token=?").bind(row.token).run();
 }
}
async function resumeReminderHandoff(env,m,token){
 await ensureReminderSchema(env);
 await ensurePrivateReminderSchema(env);
 const row=await env.DB.prepare("SELECT token,user_id,chat_id,message_id,expires_at FROM reminder_handoffs WHERE token=?").bind(token).first();
 if(!row)return send(env,m.chat.id,"الرابط غير صالح أو انتهت صلاحيته. ارجع للمجموعة وابدأ إعداد تذكير جديد.");
 if(String(row.user_id)!==String(m.from.id))return send(env,m.chat.id,"الرابط ده مخصص للشخص اللي بدأ إعداد التذكير في المجموعة.");
 if(Number(row.expires_at)<=Date.now()){
  try{await api(env,"deleteMessage",{chat_id:row.chat_id,message_id:Number(row.message_id)});}catch{}
  await env.DB.prepare("DELETE FROM reminder_handoffs WHERE token=?").bind(token).run();
  await env.DB.prepare("DELETE FROM private_reminder_drafts WHERE user_id=?").bind(String(m.from.id)).run();
  return send(env,m.chat.id,"انتهت مهلة استكمال التذكير. ارجع للمجموعة وابدأ من جديد.");
 }
 const draft=await env.DB.prepare("SELECT 1 AS ready FROM private_reminder_drafts WHERE user_id=? AND stage='choice' AND created_at>=datetime('now','-30 minutes')").bind(String(m.from.id)).first();
 if(!draft)return send(env,m.chat.id,"جلسة التذكير انتهت. ارجع للمجموعة وابدأ من جديد.");
 try{
  const removed=await api(env,"deleteMessage",{chat_id:row.chat_id,message_id:Number(row.message_id)});
  const result=await removed.json().catch(()=>({ok:false}));
  if(!result.ok)console.error("Reminder handoff notice deletion failed:",result.description||result.error_code);
 }catch(error){console.error("Reminder handoff notice deletion exception:",error);}
 await env.DB.prepare("DELETE FROM reminder_handoffs WHERE token=?").bind(token).run();
 return privateReminderStep(env,m.from.id,"✉️ وصلت للخاص! اختار موعد إرسال التذكير:",[
  [{text:"بعد دقيقة",callback_data:"prquick:60"},{text:"بعد 10 دقائق",callback_data:"prquick:600"}],
  [{text:"بعد ساعة",callback_data:"prquick:3600"},{text:"بعد يوم",callback_data:"prquick:86400"}],
  [{text:"بعد أسبوع",callback_data:"prquick:604800"},{text:"بعد شهر",callback_data:"prquick:2592000"}],
  [{text:"✍️ وقت مخصص",callback_data:"prcustom"},{text:"إلغاء",callback_data:"prcancel"}]
 ]);
}

async function deliverDueReminders(env){
 await ensureReminderSchema(env);
 const now=Date.now();
 const due=await env.DB.prepare("SELECT id,chat_id,source_message_id,created_by_name,text_content,anonymous FROM group_reminders WHERE status='pending' AND due_at<=? ORDER BY due_at ASC LIMIT 40").bind(now).all();
 for(const reminder of due.results||[]){
  const claimed=await env.DB.prepare("UPDATE group_reminders SET status='sending' WHERE id=? AND status='pending' AND due_at<=?").bind(reminder.id,now).run();
  if(!claimed.meta?.changes)continue;
  const text=Number(reminder.anonymous)?"⏰ تذكير جديد\n\n«"+String(reminder.text_content||"").slice(0,2800)+"»":"⏰ تذكير جديد\n👤 "+reminder.created_by_name+" يذكّركم بـ:\n\n«"+String(reminder.text_content||"").slice(0,2800)+"»";
  try{
   const response=await api(env,"sendMessage",{chat_id:reminder.chat_id,text,...(reminder.source_message_id?{reply_parameters:{message_id:Number(reminder.source_message_id),allow_sending_without_reply:true}}:{})});
   const payload=await response.json();
   if(payload.ok)await env.DB.prepare("UPDATE group_reminders SET status='sent',sent_at=CURRENT_TIMESTAMP WHERE id=? AND status='sending'").bind(reminder.id).run();
   else{
    console.error("Reminder delivery failed:",payload.description||payload.error_code);
    await env.DB.prepare("UPDATE group_reminders SET status='pending' WHERE id=? AND status='sending'").bind(reminder.id).run();
   }
  }catch(error){
   console.error("Reminder delivery exception:",error);
   await env.DB.prepare("UPDATE group_reminders SET status='pending' WHERE id=? AND status='sending'").bind(reminder.id).run();
  }
 }
}


// Private reminders are independent of group reminders and are delivered to the user's DM.
async function ensurePrivateReminderSchema(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS private_reminders(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL,created_by_name TEXT NOT NULL,text_content TEXT NOT NULL,due_at INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,sent_at TEXT)").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_private_reminders_due ON private_reminders(status,due_at)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS private_reminder_drafts(user_id TEXT PRIMARY KEY,text_content TEXT,amount INTEGER,due_at INTEGER,stage TEXT NOT NULL,bot_message_ids TEXT NOT NULL DEFAULT '[]',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
}
async function privateReminderStep(env,userId,text,keyboard){
 const response=await send(env,userId,text,keyboard||[]);
 const payload=await response.json().catch(()=>({ok:false}));
 if(!payload.ok){console.error("Private reminder prompt failed:",payload.description||payload.error_code);return null;}
 const id=payload.result?.message_id;
 if(id){
  const draft=await env.DB.prepare("SELECT bot_message_ids FROM private_reminder_drafts WHERE user_id=?").bind(String(userId)).first();
  let ids=[];try{ids=JSON.parse(draft?.bot_message_ids||"[]");}catch{}
  if(!ids.includes(Number(id)))ids.push(Number(id));
  await env.DB.prepare("UPDATE private_reminder_drafts SET bot_message_ids=? WHERE user_id=?").bind(JSON.stringify(ids),String(userId)).run();
 }
 return id;
}
async function startPrivateReminder(env,m){
 await ensurePrivateReminderSchema(env);
 await env.DB.prepare("INSERT INTO private_reminder_drafts(user_id,stage) VALUES(?,'text') ON CONFLICT(user_id) DO UPDATE SET text_content=NULL,amount=NULL,due_at=NULL,stage='text',bot_message_ids='[]',created_at=CURRENT_TIMESTAMP").bind(String(m.from.id)).run();
 return privateReminderStep(env,m.from.id,"⏰ اكتب نص التذكير الذي تريد أن أرسله لك في الخاص لاحقًا.",[[{text:"إلغاء",callback_data:"prcancel"}]]);
}
async function preparePrivateReminderConfirmation(env,q,dueAt,label){
 const userId=String(q.from.id);
 const result=await env.DB.prepare("UPDATE private_reminder_drafts SET due_at=?,stage='confirm' WHERE user_id=? AND created_at>=datetime('now','-30 minutes')").bind(dueAt,userId).run();
 if(!result.meta?.changes)return answer(env,q.id,"انتهت جلسة التذكير. ابدأ من جديد باستخدام /remind.");
 await answer(env,q.id,"تم اختيار الموعد");
 const when=new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",dateStyle:"medium",timeStyle:"short"}).format(new Date(dueAt));
 return edit(env,userId,q.message.message_id,{text:"⏰ تأكيد التذكير\nالموعد: "+label+"\nالتاريخ: "+when+" بتوقيت القاهرة\n\nهل أحفظه وأرسله لك في الخاص؟",keyboard:[[{text:"✅ تأكيد وحفظ",callback_data:"prconfirm"},{text:"❌ إلغاء",callback_data:"prcancel"}]]});
}
async function handlePrivateReminderCallback(env,q,act,key){
 await ensurePrivateReminderSchema(env);
 const userId=String(q.from.id);
 if(act==="prcancel"){
  await env.DB.prepare("DELETE FROM private_reminder_drafts WHERE user_id=?").bind(userId).run();
  return answer(env,q.id,"تم إلغاء إعداد التذكير.");
 }
 if(act==="prquick"){
  const seconds=Number(key);
  if(![60,600,3600,86400,604800,2592000].includes(seconds))return answer(env,q.id,"مدة غير صالحة.");
  const draft=await env.DB.prepare("SELECT 1 AS yes FROM private_reminder_drafts WHERE user_id=? AND stage='choice' AND created_at>=datetime('now','-30 minutes')").bind(userId).first();
  if(!draft)return answer(env,q.id,"ابدأ من جديد باستخدام /remind.");
  const labels={60:"بعد دقيقة",600:"بعد 10 دقائق",3600:"بعد ساعة",86400:"بعد يوم",604800:"بعد أسبوع",2592000:"بعد شهر"};
  return preparePrivateReminderConfirmation(env,q,Date.now()+seconds*1000,labels[seconds]);
 }
 if(act==="prcustom"){
  const result=await env.DB.prepare("UPDATE private_reminder_drafts SET stage='number' WHERE user_id=? AND stage='choice'").bind(userId).run();
  if(!result.meta?.changes)return answer(env,q.id,"ابدأ إعداد التذكير من جديد.");
  await answer(env,q.id,"");
  return edit(env,userId,q.message.message_id,{text:"✍️ اكتب رقم المدة، مثل 1 أو 12. الحد الأقصى 100000.",keyboard:[[{text:"إلغاء",callback_data:"prcancel"}]]});
 }
 if(act==="prunit"){
  const units={minute:"دقيقة",hour:"ساعة",day:"يوم",week:"أسبوع",month:"شهر"};
  if(!units[key])return answer(env,q.id,"وحدة زمنية غير صالحة.");
  const draft=await env.DB.prepare("SELECT amount FROM private_reminder_drafts WHERE user_id=? AND stage='unit' AND created_at>=datetime('now','-30 minutes')").bind(userId).first();
  if(!draft)return answer(env,q.id,"ابدأ إعداد التذكير من جديد.");
  const dueAt=reminderDueAt(Date.now(),Number(draft.amount),key);
  if(!dueAt)return answer(env,q.id,"المدة غير صالحة.");
  return preparePrivateReminderConfirmation(env,q,dueAt,"بعد "+draft.amount+" "+units[key]);
 }
 if(act==="prconfirm"){
  const draft=await env.DB.prepare("SELECT * FROM private_reminder_drafts WHERE user_id=? AND stage='confirm' AND due_at>? AND created_at>=datetime('now','-30 minutes')").bind(userId,Date.now()).first();
  if(!draft)return answer(env,q.id,"انتهت جلسة التذكير أو الموعد غير صالح. ابدأ من جديد.");
  await env.DB.prepare("INSERT INTO private_reminders(user_id,created_by_name,text_content,due_at) VALUES(?,?,?,?)").bind(userId,uname(q.from),draft.text_content,draft.due_at).run();
  let ids=[];try{ids=JSON.parse(draft.bot_message_ids||"[]");}catch{}ids.push(Number(q.message.message_id));
  await env.DB.prepare("DELETE FROM private_reminder_drafts WHERE user_id=?").bind(userId).run();
  await answer(env,q.id,"تم حفظ التذكير.");
  for(const id of [...new Set(ids.filter(Number.isFinite))])try{await api(env,"deleteMessage",{chat_id:userId,message_id:id});}catch(error){console.error("Private reminder cleanup failed:",error);}
  const calendarButton=reminderCalendarButton(draft.text_content,draft.due_at);
   await send(env,userId,"✅ تم حفظ تذكيرك الخاص.",calendarButton?[[calendarButton]]:[]);
  return;
 }
 if(act==="prcancelid"){
  const id=Number(key);
  if(!Number.isInteger(id)||id<1)return answer(env,q.id,"رقم تذكير غير صالح.");
  const result=await env.DB.prepare("UPDATE private_reminders SET status='cancelled' WHERE id=? AND user_id=? AND status='pending'").bind(id,userId).run();
  return answer(env,q.id,result.meta?.changes?"تم إلغاء التذكير.":"التذكير غير موجود.");
 }
 return answer(env,q.id,"اختيار غير معروف.");
}
async function handlePrivateReminderDraftMessage(env,m){
 await ensurePrivateReminderSchema(env);
 const userId=String(m.from.id);
 const draft=await env.DB.prepare("SELECT stage FROM private_reminder_drafts WHERE user_id=? AND created_at>=datetime('now','-30 minutes')").bind(userId).first();
 if(!draft)return false;
 const raw=String(m.text||"").trim();
 if(draft.stage==="text"){
  if(!raw){await privateReminderStep(env,userId,"اكتب نصًا للتذكير من فضلك.");return true;}
  await env.DB.prepare("UPDATE private_reminder_drafts SET text_content=?,stage='choice' WHERE user_id=?").bind(raw.slice(0,2500),userId).run();
  await privateReminderStep(env,userId,"⏰ إمتى تحب أبعت لك التذكير ده في الخاص؟",[
   [{text:"بعد دقيقة",callback_data:"prquick:60"},{text:"بعد 10 دقائق",callback_data:"prquick:600"}],
   [{text:"بعد ساعة",callback_data:"prquick:3600"},{text:"بعد يوم",callback_data:"prquick:86400"}],
   [{text:"بعد أسبوع",callback_data:"prquick:604800"},{text:"بعد شهر",callback_data:"prquick:2592000"}],
   [{text:"✍️ وقت مخصص",callback_data:"prcustom"},{text:"إلغاء",callback_data:"prcancel"}]
  ]);
  return true;
 }
 if(draft.stage==="number"){
  const amount=parseReminderAmount(raw);
  if(!amount){await privateReminderStep(env,userId,"اكتب رقمًا صحيحًا أكبر من صفر، مثل 1 أو 12.");return true;}
  await env.DB.prepare("UPDATE private_reminder_drafts SET amount=?,stage='unit' WHERE user_id=?").bind(amount,userId).run();
  await privateReminderStep(env,userId,"اختار الوحدة:",[[{text:"دقيقة",callback_data:"prunit:minute"},{text:"ساعة",callback_data:"prunit:hour"}],[{text:"يوم",callback_data:"prunit:day"},{text:"أسبوع",callback_data:"prunit:week"},{text:"شهر",callback_data:"prunit:month"}],[{text:"إلغاء",callback_data:"prcancel"}]]);
  return true;
 }
 if(draft.stage==="unit"){await privateReminderStep(env,userId,"اختار الوحدة من الأزرار اللي ظهرت فوق.");return true;}
 return false;
}
async function showPrivateReminders(env,m){
 await ensurePrivateReminderSchema(env);
 const userId=String(m.from.id);
 const rows=await env.DB.prepare("SELECT id,text_content,due_at FROM private_reminders WHERE user_id=? AND status='pending' ORDER BY due_at ASC LIMIT 10").bind(userId).all();
 if(!rows.results?.length)return send(env,userId,"مفيش تذكيرات خاصة معلقة حاليًا.",[]);
 const keyboard=rows.results.map(row=>{const calendarButton=reminderCalendarButton(row.text_content,row.due_at);return [...(calendarButton?[calendarButton]:[]),{text:"❌ إلغاء التذكير #"+row.id,callback_data:"prcancelid:"+row.id}];});
 const body=rows.results.map(row=>{const when=new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",dateStyle:"short",timeStyle:"short"}).format(new Date(row.due_at));return "#"+row.id+" — "+when+"\n"+row.text_content.slice(0,120);}).join("\n\n");
 return send(env,userId,"⏰ تذكيراتك الخاصة القادمة\n\n"+body,keyboard);
}

async function showMemoryById(env,m,id){
 await ensureGroupFeaturesSchema(env);
 const memory=await env.DB.prepare("SELECT text_content,media_type,media_file_id FROM group_memories WHERE id=? AND chat_id=?").bind(id,String(m.chat.id)).first();
 if(!memory)return groupSend(env,m.chat.id,"مش لاقي الذكرى رقم "+id+" في أرشيف المجموعة.");
 const text=String(memory.text_content||"").trim();
 if(text)return groupSend(env,m.chat.id,text);
 const method={photo:"sendPhoto",video:"sendVideo",document:"sendDocument",animation:"sendAnimation"}[memory.media_type];
 if(method&&memory.media_file_id)return api(env,method,{chat_id:m.chat.id,[memory.media_type]:memory.media_file_id});
 return groupSend(env,m.chat.id,"الذكرى دي مفيهاش نص محفوظ.");
}
async function handleGroupFeatures(env,m){
 const raw=String(m.text||"").trim();
 const normalized=normalizeArabic(raw.replace(/^\/(?:remind|تذكير)(?:@\S+)?$/iu,"تذكير"));
 if(normalized==="تذكير"||normalized==="/remind"){await startReminder(env,m);return true;}
 if(/^\/reminders(?:@\S+)?$/iu.test(raw)||normalized==="التذكيرات"){await showPendingReminders(env,m);return true;}
 if(await handleReminderDraftMessage(env,m))return true;
 const cmd=parseGroupMemoryCommand(raw);
 if(!cmd)return false;
 if(cmd.type==="recall"){await showMemoryById(env,m,cmd.id);return true;}
 if(cmd.type==="list"){await showMemoryMenu(env,m.chat.id);return true;}
 if(cmd.type==="today"){await showMemoryPage(env,m.chat.id,"today",0);return true;}
 if(cmd.type==="month"){await showMemoryPage(env,m.chat.id,"month",0);return true;}
 if(cmd.type==="fake_start"){await startFakeRound(env,m);return true;}
 if(cmd.type==="quiz"){await startMemoryQuiz(env,m);return true;}
 if(cmd.type==="fake_close"){
  await ensureGroupFeaturesSchema(env);
  const round=await env.DB.prepare("SELECT id FROM fake_rounds WHERE chat_id=? AND status='voting' ORDER BY created_at DESC LIMIT 1").bind(String(m.chat.id)).first();
  if(!round)return groupSend(env,m.chat.id,"مفيش جولة تصويت مفتوحة دلوقتي.");
  await closeFakeRound(env,m,round.id);
  return true;
 }
 try{
  await handleMemoryCommand(env,m,cmd);
 }catch(error){
  console.error("Group memory command failed:",error);
  await groupSend(env,m.chat.id,"⚠️ حصل خطأ أثناء قراءة المحفوظات. لم يتم حذف أو تعديل أي ذكرى؛ جرّب الأمر مرة أخرى.");
 }
 return true;
}
async function closeFakeRound(env,m,id,callbackQuery){
 await ensureGroupFeaturesSchema(env);
 const round=await env.DB.prepare("SELECT * FROM fake_rounds WHERE id=? AND chat_id=? AND status='voting'").bind(id,String(m.chat.id)).first();
 if(!round)return callbackQuery?answer(env,callbackQuery.id,"الجولة انتهت بالفعل."):groupSend(env,m.chat.id,"الجولة انتهت بالفعل.");
 if(String(m.from.id)!==String(round.host_id))return callbackQuery?answer(env,callbackQuery.id,"صاحب الجولة فقط يقدر يكشف النتيجة."):groupSend(env,m.chat.id,"صاحب الجولة فقط يقدر يكشف النتيجة.");
 const options=JSON.parse(round.options_json||"[]");
 const votes=await env.DB.prepare("SELECT choice,COUNT(*) AS total FROM fake_votes WHERE round_id=? GROUP BY choice").bind(id).all();
 const counts=Object.fromEntries((votes.results||[]).map(v=>[v.choice,v.total]));
 const real=options.find(o=>o.real);
 const lines=options.map(o=>(o.real?"✅ ":"▫️ ")+String.fromCharCode(65+o.index)+". "+o.text+" — "+(counts[o.index]||0)+" صوت").join("\n");
 await env.DB.prepare("UPDATE fake_rounds SET status='revealed' WHERE id=? AND status='voting'").bind(id).run();
 await api(env,"editMessageText",{chat_id:m.chat.id,message_id:Number(round.message_id),text:"🎭 النتيجة — مين المزيّف؟\nالسؤال: "+round.question+"\n\n"+lines+"\n\nالإجابة الحقيقية: "+(real?.text||round.real_answer)+"\nصاحب الإجابة: "+round.host_name,reply_markup:{inline_keyboard:[]}});
 return callbackQuery?answer(env,callbackQuery.id,"تم كشف الإجابة."):undefined;
}
async function handleFakeCallback(env,q,act,parts){
 await ensureGroupFeaturesSchema(env);
 if(act==="fakeconsent"){
  const choice=parts[1],id=parts[2];
  const round=await env.DB.prepare("SELECT host_id,real_answer FROM fake_rounds WHERE id=?").bind(id).first();
  if(!round||String(round.host_id)!==String(q.from.id))return answer(env,q.id,"الموافقة دي مش مرتبطة بجولتك.");
  if(choice==="yes"){
   await env.DB.prepare("INSERT INTO fake_style_optins(user_id,enabled) VALUES(?,1) ON CONFLICT(user_id) DO UPDATE SET enabled=1,updated_at=CURRENT_TIMESTAMP").bind(String(q.from.id)).run();
   await env.DB.prepare("INSERT INTO fake_style_samples(user_id,answer) VALUES(?,?)").bind(String(q.from.id),String(round.real_answer||"").slice(0,500)).run();
   await env.DB.prepare("DELETE FROM fake_style_samples WHERE user_id=? AND id NOT IN (SELECT id FROM fake_style_samples WHERE user_id=? ORDER BY id DESC LIMIT 10)").bind(String(q.from.id),String(q.from.id)).run();
   return answer(env,q.id,"تم حفظ موافقتك وإجابتك كنموذج أسلوب للجولات القادمة.");
  }
  await env.DB.prepare("DELETE FROM fake_style_optins WHERE user_id=?").bind(String(q.from.id)).run();
  await env.DB.prepare("DELETE FROM fake_style_samples WHERE user_id=?").bind(String(q.from.id)).run();
  return answer(env,q.id,"تمام، لن أحفظ إجابتك كنموذج أسلوب.");
 }
 if(act==="fakeclose")return closeFakeRound(env,q.message,parts[1],q);
 const id=parts[1],choice=Number(parts[2]);
 const round=await env.DB.prepare("SELECT * FROM fake_rounds WHERE id=? AND chat_id=? AND status='voting'").bind(id,String(q.message.chat.id)).first();
 if(!round)return answer(env,q.id,"التصويت انتهى.");
 if(String(q.from.id)===String(round.host_id))return answer(env,q.id,"صاحب الإجابة ما يصوّتش في جولته.");
 if(!Number.isInteger(choice)||choice<0||choice>2)return answer(env,q.id,"اختيار غير صالح.");
 const exists=await env.DB.prepare("SELECT 1 AS yes FROM fake_votes WHERE round_id=? AND user_id=?").bind(id,String(q.from.id)).first();
 if(exists)return answer(env,q.id,"صوتك اتسجل بالفعل.");
 const saved=await env.DB.prepare("INSERT OR IGNORE INTO fake_votes(round_id,user_id,choice) VALUES(?,?,?)").bind(id,String(q.from.id),choice).run();
 if(!saved.meta?.changes)return answer(env,q.id,"صوتك اتسجل بالفعل.");
 return answer(env,q.id,"اتسجل صوتك. استنى كشف النتيجة 🙂");
}

async function ensureAiSchema(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS ai_training(id INTEGER PRIMARY KEY AUTOINCREMENT,question TEXT NOT NULL,answer TEXT NOT NULL,created_by TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS ai_history(id INTEGER PRIMARY KEY AUTOINCREMENT,chat_id TEXT NOT NULL,user_id TEXT NOT NULL,role TEXT NOT NULL,content TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_ai_history_context ON ai_history(chat_id,user_id,id DESC)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS ai_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
}
async function handleAiTraining(env,m){
 const raw=String(m.text||"").trim(),creator=String(m.from.username||"").replace(/^@/,"").toLowerCase();
 if(creator!==String(env.CREATOR_USERNAME||"Dictator_EG").replace(/^@/,"").toLowerCase())return false;
 const parsed=parseTrainingCommand(raw);
 if(parsed?.type==="teach"){
  await ensureAiSchema(env);
  const result=await env.DB.prepare("INSERT INTO ai_training(question,answer,created_by) VALUES(?,?,?)").bind(parsed.question.slice(0,1200),parsed.answer.slice(0,1800),String(m.from.id)).run();
  await send(env,m.chat.id,"تم حفظ المثال التدريبي رقم #"+result.meta.last_row_id+" 🙂\nسأستخدمه لتعلّم أسلوب الديكتاتور، دون تعديل أوزان النموذج.",[],m.message_id);return true;
 }
 if(parsed?.type==="delete"){
  await ensureAiSchema(env);const result=await env.DB.prepare("DELETE FROM ai_training WHERE id=?").bind(parsed.id).run();
  await send(env,m.chat.id,result.meta?.changes?"تم حذف المثال التدريبي #"+parsed.id+".":"لم أجد هذا المثال.",[],m.message_id);return true;
 }
 if(parsed?.type==="persona"){
  await ensureAiSchema(env);await env.DB.prepare("INSERT INTO ai_settings(key,value) VALUES('persona_extra',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(parsed.value.slice(0,2500)).run();
  await send(env,m.chat.id,"تم تحديث تعليمات شخصية الديكتاتور 🙂",[],m.message_id);return true;
 }
 if(parsed?.type==="reset_persona"){
  await ensureAiSchema(env);await env.DB.prepare("DELETE FROM ai_settings WHERE key='persona_extra'").run();
  await send(env,m.chat.id,"تمت إعادة تعليمات الشخصية إلى الإعدادات الأساسية.",[],m.message_id);return true;
 }
 if(parsed?.type==="list"){
  await ensureAiSchema(env);const rows=await env.DB.prepare("SELECT id,question FROM ai_training ORDER BY id DESC LIMIT 15").all();
  const body=(rows.results||[]).map(x=>"#"+x.id+" — "+x.question).join("\n")||"لا توجد أمثلة محفوظة بعد.";
  await send(env,m.chat.id,"📚 أمثلة تدريب الديكتاتور:\n"+body,[],m.message_id);return true;
 }
 if(parsed?.type==="help"){
  await send(env,m.chat.id,"🧠 تدريب الديكتاتور (للمطوّر فقط)\nتعليم: السؤال => الرد\nحذف تعليم 12\nأمثلة التدريب\nشخصية: تعليمات إضافية\nإعادة الشخصية",[],m.message_id);return true;
 }
 return false;
}
async function ensureStickerSchema(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_stickers(key TEXT PRIMARY KEY,file_id TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
}

const PENALTY_MEDIA_CATEGORIES={
 save_left:"🧤 تصدي الحارس ناحية اليسار",
 save_center:"🧤 تصدي الحارس في المنتصف",
 save_right:"🧤 تصدي الحارس ناحية اليمين",
 goal_left:"⚽ هدف ناحية اليسار",
 goal_center:"⚽ هدف في المنتصف",
 goal_right:"⚽ هدف ناحية اليمين"
};
const isCreatorAccount=(env,user)=>{
 const username=String(user?.username||"").replace(/^@/,"").toLowerCase();
 const allowed=String(env.CREATOR_USERNAME||"Dictator_EG").replace(/^@/,"").toLowerCase();
 return Boolean(username)&&username===allowed;
};
async function ensurePenaltyMediaSchema(env){
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS penalty_media(id INTEGER PRIMARY KEY AUTOINCREMENT,category TEXT NOT NULL,file_id TEXT NOT NULL,added_by TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(category,file_id))").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_penalty_media_category ON penalty_media(category,id DESC)").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS penalty_media_sessions(user_id TEXT PRIMARY KEY,category TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
}
function penaltyMediaMenu(){
 const keys=Object.entries(PENALTY_MEDIA_CATEGORIES).map(([key,label])=>[{text:label,callback_data:"pmcat:"+key}]);
 return {text:"🎬 إدارة فيديوهات ضربات الجزاء\nاختر التصنيف، ثم أرسل للبوت أي عدد من الفيديوهات. كل فيديو سيُحفظ في تصنيفه ويُختار عشوائيًا أثناء اللعب.",keyboard:[...keys,[{text:"📊 إحصائيات الفيديوهات",callback_data:"pmstats"}]]};
}
async function handlePenaltyMediaAdmin(env,m){
 if(!isCreatorAccount(env,m.from))return false;
 const raw=String(m.caption||m.text||"").trim();
 const normalized=normalizeArabic(raw.replace(/^\//,"").split("@")[0]);
 if(["فيديوهات الجزاء","ادارة فيديوهات الجزاء","penaltymedia","penalty_media"].includes(normalized)){
  await ensurePenaltyMediaSchema(env);
  const v=penaltyMediaMenu();await send(env,m.chat.id,v.text,v.keyboard,m.message_id);return true;
 }
 if(m.video){
  await ensurePenaltyMediaSchema(env);
  const session=await env.DB.prepare("SELECT category FROM penalty_media_sessions WHERE user_id=?").bind(String(m.from.id)).first();
  if(!session){await send(env,m.chat.id,"ابدأ أولًا بالأمر /penaltymedia واختر تصنيف الفيديو.",[],m.message_id);return true;}
  await env.DB.prepare("INSERT OR IGNORE INTO penalty_media(category,file_id,added_by) VALUES(?,?,?)").bind(session.category,m.video.file_id,String(m.from.id)).run();
  const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM penalty_media WHERE category=?").bind(session.category).first();
  await send(env,m.chat.id,"✅ تم حفظ الفيديو في: "+PENALTY_MEDIA_CATEGORIES[session.category]+"\nعدد الفيديوهات في التصنيف: "+(count?.total||0)+"\nأرسل فيديو آخر أو اضغط إنهاء من لوحة الإدارة.",[],m.message_id);return true;
 }
 if(["انهاء","انهي","stop"].includes(normalized)){
  await ensurePenaltyMediaSchema(env);
  await env.DB.prepare("DELETE FROM penalty_media_sessions WHERE user_id=?").bind(String(m.from.id)).run();
  await send(env,m.chat.id,"تم إيقاف استقبال الفيديوهات. اكتب /penaltymedia لإدارة المكتبة.",[],m.message_id);return true;
 }
 return false;
}
async function sendRandomPenaltyVideo(env,chat,state,gameId,view,oldMessageId){
 const shot=state.lastShot;if(!shot)return false;
 const category=(shot.goal?"goal_":"save_")+(shot.goal?shot.shot:shot.save);
 await ensurePenaltyMediaSchema(env);
 const row=await env.DB.prepare("SELECT file_id FROM penalty_media WHERE category=? ORDER BY RANDOM() LIMIT 1").bind(category).first();
 if(!row?.file_id)return false;
 let videoMessageId=null,boardDeleted=false;
 const restoreBoard=async()=>{
  const sent=await api(env,"sendMessage",{chat_id:chat,text:view.text,reply_markup:{inline_keyboard:view.keyboard}});
  const payload=await sent.json();
  if(!payload.ok||!payload.result?.message_id)throw new Error(payload.description||"تعذر استعادة لوحة اللعبة بعد عرض الفيديو.");
  await env.DB.prepare("UPDATE games SET message_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(payload.result.message_id,gameId).run();
  return payload.result.message_id;
 };
 try{
  const removed=await api(env,"deleteMessage",{chat_id:chat,message_id:oldMessageId});
  const removedPayload=await removed.json();
  if(!removedPayload.ok)throw new Error(removedPayload.description||"تعذر حذف لوحة اللعبة مؤقتًا.");
  boardDeleted=true;
  const sent=await api(env,"sendVideo",{chat_id:chat,video:row.file_id,caption:shot.goal?"🥅 هدف!":"🧤 تصدٍ ناجح!"});
  const payload=await sent.json();
  if(!payload.ok||!payload.result?.message_id)throw new Error(payload.description||"تعذر إرسال فيديو اللقطة.");
  videoMessageId=payload.result.message_id;
  await pause(9000);
  await api(env,"deleteMessage",{chat_id:chat,message_id:videoMessageId});
  await restoreBoard();
  return true;
 }catch(error){
  console.error("Penalty video sequence failed:",error);
  if(videoMessageId){try{await api(env,"deleteMessage",{chat_id:chat,message_id:videoMessageId});}catch{}}
  if(boardDeleted){
   try{await restoreBoard();return true;}
   catch(restoreError){console.error("Penalty board restore failed:",restoreError);}
  }
  return false;
 }
}
async function handlePenaltyMediaCallback(env,q,act,key){
 if(!isCreatorAccount(env,q.from)||q.message.chat.type!=="private")return answer(env,q.id,"لوحة الإدارة خاصة بصاحب البوت.");
 await ensurePenaltyMediaSchema(env);
 if(act==="pmcat"){
  if(!PENALTY_MEDIA_CATEGORIES[key])return answer(env,q.id,"تصنيف غير صالح.");
  await env.DB.prepare("INSERT INTO penalty_media_sessions(user_id,category) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET category=excluded.category,updated_at=CURRENT_TIMESTAMP").bind(String(q.from.id),key).run();
  const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM penalty_media WHERE category=?").bind(key).first();
  await answer(env,q.id,"تم اختيار التصنيف");
  return send(env,q.message.chat.id,"📥 وضع استقبال الفيديوهات\nالتصنيف: "+PENALTY_MEDIA_CATEGORIES[key]+"\nالمحفوظ حاليًا: "+(count?.total||0)+" فيديو\nأرسل الفيديوهات واحدًا تلو الآخر. اكتب «إنهاء» لإيقاف الاستقبال.",[[{text:"🎲 تجربة فيديو عشوائي",callback_data:"pmtest:"+key},{text:"🗂 عرض وحذف الفيديوهات",callback_data:"pmlist:"+key}],[{text:"↩️ قائمة التصنيفات",callback_data:"pmmenu"}]]);
 }
 if(act==="pmmenu"){await answer(env,q.id,"");const v=penaltyMediaMenu();return send(env,q.message.chat.id,v.text,v.keyboard);}
 if(act==="pmstats"){
  const rows=await env.DB.prepare("SELECT category,COUNT(*) AS total FROM penalty_media GROUP BY category").all();
  const counts=Object.fromEntries((rows.results||[]).map(x=>[x.category,x.total]));
  const body=Object.entries(PENALTY_MEDIA_CATEGORIES).map(([k,v])=>v+": "+(counts[k]||0)).join("\n");
  await answer(env,q.id,"تم تحديث الإحصائيات");return send(env,q.message.chat.id,"📊 مكتبة فيديوهات ضربات الجزاء\n"+body,[[{text:"↩️ رجوع",callback_data:"pmmenu"}]]);
 }
 if(act==="pmtest"){
  if(!PENALTY_MEDIA_CATEGORIES[key])return answer(env,q.id,"تصنيف غير صالح.");
  const row=await env.DB.prepare("SELECT file_id FROM penalty_media WHERE category=? ORDER BY RANDOM() LIMIT 1").bind(key).first();
  if(!row?.file_id)return answer(env,q.id,"لا توجد فيديوهات في هذا التصنيف بعد.");
  await answer(env,q.id,"جاري إرسال عينة عشوائية");
  return api(env,"sendVideo",{chat_id:q.message.chat.id,video:row.file_id,caption:"🎬 عينة من: "+PENALTY_MEDIA_CATEGORIES[key]});
 }
 if(act==="pmlist"){
  if(!PENALTY_MEDIA_CATEGORIES[key])return answer(env,q.id,"تصنيف غير صالح.");
  const rows=await env.DB.prepare("SELECT id FROM penalty_media WHERE category=? ORDER BY id DESC LIMIT 10").bind(key).all();
  const buttons=(rows.results||[]).map((r,i)=>[{text:"🗑 حذف الفيديو #"+r.id,callback_data:"pmdelete:"+r.id}]);
  await answer(env,q.id,"آخر الفيديوهات");
  return send(env,q.message.chat.id,"🗂 آخر 10 فيديوهات في "+PENALTY_MEDIA_CATEGORIES[key]+"\nاختر فيديو لحذفه:",[...buttons,[{text:"↩️ رجوع للتصنيف",callback_data:"pmcat:"+key}]]);
 }
 if(act==="pmdelete"){
  const id=Number(key);if(!Number.isInteger(id)||id<1)return answer(env,q.id,"معرّف غير صالح.");
  const result=await env.DB.prepare("DELETE FROM penalty_media WHERE id=?").bind(id).run();
  return answer(env,q.id,result.meta?.changes?"تم حذف الفيديو.":"الفيديو غير موجود.");
 }
 return answer(env,q.id,"أمر غير معروف.");
}
async function handleStickerAdmin(env,m){
 const creator=String(m.from?.username||"").replace(/^@/,"").toLowerCase();
 if(creator!==String(env.CREATOR_USERNAME||"Dictator_EG").replace(/^@/,"").toLowerCase())return false;
 const raw=String(m.caption||m.text||"").trim();
 const match=raw.match(/^(?:\/)?(?:ملصق|sticker)\s+(فوز|خسارة|خساره|تعادل|win|loss|draw)$/i);
 if(!match)return false;
 const keys={فوز:"win",خسارة:"loss",خساره:"loss",تعادل:"draw",win:"win",loss:"loss",draw:"draw"};
 const key=keys[match[1].toLowerCase()];
 const sticker=m.sticker||m.reply_to_message?.sticker;
 if(!sticker?.file_id){
  await send(env,m.chat.id,"ابعت ملصق تيليجرام مع كتابة: ملصق "+match[1]+" أو رد على ملصق بالأمر نفسه.",[],m.message_id);
  return true;
 }
 await ensureStickerSchema(env);
 await env.DB.prepare("INSERT INTO bot_stickers(key,file_id) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET file_id=excluded.file_id,updated_at=CURRENT_TIMESTAMP").bind(key,sticker.file_id).run();
 await send(env,m.chat.id,"تم حفظ ملصق "+match[1]+" لاستخدامه بعد انتهاء المباريات 🙂",[],m.message_id);
 return true;
}
async function sendResultSticker(env,chat,key,replyToMessageId){
 try{
  await ensureStickerSchema(env);
  const row=await env.DB.prepare("SELECT file_id FROM bot_stickers WHERE key=?").bind(key).first();
  if(!row?.file_id)return false;
  const response=await api(env,"sendSticker",{chat_id:chat,sticker:row.file_id,...(replyToMessageId?{reply_parameters:{message_id:replyToMessageId,allow_sending_without_reply:true}}:{})});
  const payload=await response.json();
  if(!payload.ok)console.error("Result sticker send failed:",payload.description);
  return Boolean(payload.ok);
 }catch(error){console.error("Result sticker error:",error);return false;}
}
async function answerWithAi(env,m,prompt){
 const knownReply=getKnownReply(prompt);
 if(knownReply)return send(env,m.chat.id,knownReply,[],m.message_id);
 if(!env.AI)return send(env,m.chat.id,"خدمة الذكاء الاصطناعي غير مفعّلة بعد. اربط AI Binding في إعدادات Worker.");
 await ensureAiSchema(env);
 const chatId=String(m.chat.id),userId=String(m.from.id);
 const [training,history,setting]=await Promise.all([
  env.DB.prepare("SELECT question,answer FROM ai_training ORDER BY id DESC LIMIT 10").all(),
  env.DB.prepare("SELECT role,content FROM ai_history WHERE chat_id=? AND user_id=? ORDER BY id DESC LIMIT 8").bind(chatId,userId).all(),
  env.DB.prepare("SELECT value FROM ai_settings WHERE key='persona_extra'").first()
 ]);
 const messages=buildAiMessages({prompt,history:(history.results||[]).reverse(),examples:training.results||[],extraPersona:setting?.value||""});
 await env.DB.prepare("INSERT INTO ai_history(chat_id,user_id,role,content) VALUES(?,?,?,?)").bind(chatId,userId,"user",prompt.slice(0,1800)).run();
 try{
  const result=await env.AI.run(AI_MODEL,{messages,max_tokens:220,temperature:0.45});
  const reply=String(result?.response||result?.output_text||"").trim().slice(0,3500)||"لم أجد ردًا مناسبًا هذه المرة. أعد صياغة سؤالك.";
  await env.DB.prepare("INSERT INTO ai_history(chat_id,user_id,role,content) VALUES(?,?,?,?)").bind(chatId,userId,"assistant",reply).run();
  await env.DB.prepare("DELETE FROM ai_history WHERE chat_id=? AND user_id=? AND id NOT IN (SELECT id FROM ai_history WHERE chat_id=? AND user_id=? ORDER BY id DESC LIMIT 12)").bind(chatId,userId,chatId,userId).run();
  return send(env,m.chat.id,reply,[],m.message_id);
 }catch(error){console.error("Workers AI failed:",error);return send(env,m.chat.id,"تعذر الوصول إلى الذكاء الاصطناعي الآن. جرّب بعد قليل 🙂",[],m.message_id);}
}

const uname=u=>[u.first_name,u.last_name].filter(Boolean).join(" ")||u.username||String(u.id);
const dictatorWinLines=["انتهت المعركة بانتصار قوات الديكتاتور. سجّلوا هذا اليوم في التاريخ 😏","كنت أختبر مستوى مقاومتكم… ويبدو أن الاختبار انتهى مبكرًا 🙂","النتيجة حُسمت بأوامر القيادة العليا. لا مجال للاعتراض 😤"];
const dictatorLoseLines=["لقد خسرنا المعركة، وليس الحرب. أعيدوا ترتيب الصفوف، فالمعركة القادمة لنا 😤","تراجع تكتيكي بأوامر القيادة العليا… لا تخلطوا بين إعادة التموضع والهزيمة 🙂","سجّلوا نتيجة اليوم، فالحساب لم ينتهِ بعد 😏"];
const dictatorLine=lines=>lines[Math.floor(Math.random()*lines.length)];
const dictatorDrawLines=["تعادل؟ لم تُحسم المعركة بعد… أعيدوا ترتيب الصفوف، فالجولة القادمة ستكشف الأقوى 😏","نجا الخصم هذه المرة. لا تعتبروا ذلك انتصارًا عليه ولا هزيمة لنا 🙂","توقفت المواجهة دون حسم؛ القيادة العليا لم تقل كلمتها الأخيرة 😤"];

async function menu(env,chat){
 const rows=[
  [{text:"⚔️ اللعب ضد الديكتاتور",callback_data:"menu:computer"}],
  [{text:"👥 اللعب ضد صديق",callback_data:"menu:group"}],
  [{text:"📖 شرح الألعاب",callback_data:"help:games"}]
 ];
 return send(env,chat,"🎮 ساحة ألعاب الديكتاتور\nاختار طريقة اللعب:",rows);
}
async function sendGamesHelp(env,chat,messageId){
 const rows=Object.entries(GAME_TYPES).filter(([type])=>type!=="ludo"&&type!=="domino").map(([,game])=>"• "+game.name+" — "+game.help);
 return send(env,chat,"📖 شرح الألعاب المتاحة\n\n"+rows.join("\n\n"),[],messageId);
}
async function invite(env,m,type){
 const target=m.reply_to_message&&m.reply_to_message.from,from=m.from;
 if(type==="ludo")return send(env,m.chat.id,"لودو متوقفة مؤقتًا لحين تحسين تصميم اللوحة.",[],m.message_id);
 if(!target)return send(env,m.chat.id,"رد على رسالة اللاعب الذي تريد تحديه.",[]);
 if(target.is_bot||String(target.id)===String(from.id))return send(env,m.chat.id,"اختار لاعبًا آخر.",[]);
 const fromActive=await activeGameForPlayer(env,m.chat.id,from.id);
 if(fromActive)return promptActiveGame(env,m.chat.id,from.id,fromActive);
 const targetActive=await activeGameForPlayer(env,m.chat.id,target.id);
 if(targetActive)return promptActiveGame(env,m.chat.id,target.id,targetActive);
 const key=uid();await env.DB.prepare("INSERT INTO invitations(id,chat_id,game_type,challenger_id,challenger_name,opponent_id,opponent_name) VALUES(?,?,?,?,?,?,?)").bind(key,String(m.chat.id),type,String(from.id),uname(from),String(target.id),uname(target)).run();
 return send(env,m.chat.id,"🎯 تحدي "+GAME_TYPES[type].name+"\n"+uname(from)+" يتحدى "+uname(target)+".\n"+GAME_TYPES[type].help+"\nهل تقبل؟",[[{text:"✅ موافق",callback_data:"accept:"+key},{text:"❌ إلغاء",callback_data:"decline:"+key}]]);
}
async function startAgainstComputer(env,chat,user,type,difficulty="medium"){
 const active=await activeGameForPlayer(env,chat,user.id);
 if(active){await promptActiveGame(env,chat,user.id,active);return false;}
 const human={id:String(user.id),name:uname(user)},computer={id:"computer",name:"الديكتاتور 🤖",isBot:true};
 const solo=["mines"].includes(type);
 if(solo)return startSoloGame(env,chat,user,type);
 const s=activateGame(newGame(type,human,computer));if(type==="chess")s.difficulty=difficulty;
 const game=uid(),v=gameViewWithCancel(renderGame(s),game);let messageId;
 {const sent=await api(env,"sendMessage",{chat_id:chat,text:"🤖 أنت تلعب ضد الديكتاتور 🤖.\n"+v.text,reply_markup:{inline_keyboard:v.keyboard}});const payload=await sent.json();if(!payload.ok||!payload.result?.message_id)throw new Error("تعذر بدء مباراة الديكتاتور");messageId=payload.result.message_id;}
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(game,String(chat),messageId,type,human.id,human.name,computer.id,computer.name,human.id,JSON.stringify(s)).run();
 return true;
}
async function startSoloGame(env,chat,user,type){
 const active=await activeGameForPlayer(env,chat,user.id);
 if(active){await promptActiveGame(env,chat,user.id,active);return false;}
 const human={id:String(user.id),name:uname(user)},s=activateGame(newGame(type,human));
 const game=uid(),v=gameViewWithCancel(renderGame(s),game);
 const sent=await api(env,"sendMessage",{chat_id:chat,text:"🎯 لعبة فردية — حاول تحقيق أفضل نتيجة.\n"+v.text,reply_markup:{inline_keyboard:v.keyboard}});
 const payload=await sent.json();if(!payload.ok||!payload.result?.message_id)throw new Error("تعذر بدء اللعبة الفردية");
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(game,String(chat),payload.result.message_id,type,human.id,human.name,"solo","لعبة فردية",human.id,JSON.stringify(s)).run();
 return true;
}
async function playComputerTurns(state){
 let s=state,result=null,steps=0;
 while(s.players[s.turn]?.isBot&&steps++<24){
  if(s.type==="chess"){
   const chess=new Chess(s.fen),legal=chess.moves({verbose:true});
   if(!legal.length){
    if(chess.isCheckmate())return {state:s,result:"win",winner:s.players[(s.turn+s.players.length-1)%s.players.length]};
    if(chess.isDraw())return {state:s,result:"draw"};
    throw new Error("لا توجد نقلة قانونية للديكتاتور رغم أن المباراة لم تُحسم.");
   }
   const actions=chooseComputerActions(s);
   const proposed=actions.length===2?legal.find(move=>move.from===actions[0]&&move.to===actions[1]):null;
   const move=proposed||legal[0];
   chess.move({from:move.from,to:move.to,promotion:"q"});
   s={...s,fen:chess.fen(),selected:null,turn:(s.turn+1)%s.players.length};
   if(chess.isCheckmate())return {state:s,result:"win",winner:s.players[(s.turn+s.players.length-1)%s.players.length]};
   if(chess.isDraw())return {state:s,result:"draw"};
   continue;
  }
  const actions=chooseComputerActions(s);
  if(!actions.length)break;
  for(const action of actions){
   const r=applyMove(s,s.players[s.turn].id,action);s=r.state;
   
   if(r.result){result=r;break;}
  }
  if(result)break;
 }
 return {...(result||{state:s})};
}
async function start(env,inv,msg){
 const challengerActive=await activeGameForPlayer(env,inv.chat_id,inv.challenger_id);
 if(challengerActive){await promptActiveGame(env,inv.chat_id,inv.challenger_id,challengerActive);await send(env,inv.chat_id,"لم تبدأ الدعوة بعد؛ أعد التحدي بعد اختيار اللاعب إنهاء مباراته الحالية.",[]);return false;}
 const opponentActive=await activeGameForPlayer(env,inv.chat_id,inv.opponent_id);
 if(opponentActive){await promptActiveGame(env,inv.chat_id,inv.opponent_id,opponentActive);await send(env,inv.chat_id,"لم تبدأ الدعوة بعد؛ ينتظر التحدي حتى يختار اللاعب إكمال مباراته أو إنهاءها.",[]);return false;}
 const s=activateGame(newGame(inv.game_type,{id:inv.challenger_id,name:inv.challenger_name},{id:inv.opponent_id,name:inv.opponent_name}));const game=uid(),v=gameViewWithCancel(renderGame(s),game);let mid;
 {const sent=await api(env,"sendMessage",{chat_id:inv.chat_id,text:v.text,reply_markup:{inline_keyboard:v.keyboard}});const payload=await sent.json();if(!payload.ok||!payload.result?.message_id)throw new Error("تعذر إرسال لوحة اللعبة إلى تيليجرام");mid=payload.result.message_id;}
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(game,inv.chat_id,mid,inv.game_type,inv.challenger_id,inv.challenger_name,inv.opponent_id,inv.opponent_name,inv.challenger_id,JSON.stringify(s)).run();
 return true;
}

function isoWeekKey(date=new Date()){
 const d=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));
 const day=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-day);
 const start=new Date(Date.UTC(d.getUTCFullYear(),0,1));
 return d.getUTCFullYear()+"-W"+String(Math.ceil((((d-start)/86400000)+1)/7)).padStart(2,"0");
}
async function ensureScoringSchema(env){
 const addColumn=async sql=>{try{await env.DB.prepare(sql).run();}catch(error){if(!/duplicate column name/i.test(String(error)))throw error;}};
 await addColumn("ALTER TABLE scores ADD COLUMN points INTEGER NOT NULL DEFAULT 0");
 await addColumn("ALTER TABLE scores ADD COLUMN games_played INTEGER NOT NULL DEFAULT 0");
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS score_awards (game_id TEXT NOT NULL,chat_id TEXT NOT NULL,user_id TEXT NOT NULL,points INTEGER NOT NULL,week_key TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(game_id,user_id))").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS weekly_scores (chat_id TEXT NOT NULL,week_key TEXT NOT NULL,user_id TEXT NOT NULL,user_name TEXT NOT NULL,points INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(chat_id,week_key,user_id))").run();
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS achievements (chat_id TEXT NOT NULL,user_id TEXT NOT NULL,achievement_key TEXT NOT NULL,unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(chat_id,user_id,achievement_key))").run();
}
async function awardMatch(env,g,res){
 const state=res.state;if(state.noRewards)return;
 await ensureScoringSchema(env);
 const humans=state.players.filter(p=>p&&!p.isBot),againstComputer=state.players.some(p=>p?.isBot),week=isoWeekKey();
 for(const player of humans){
  const inferredWinner=res.winner||(res.result==="loss"&&res.loser?state.players.find(candidate=>String(candidate.id)!==String(res.loser.id)):null);
  const outcome=res.result==="draw"?"draw":inferredWinner&&String(inferredWinner.id)===String(player.id)?"win":"loss";
  const points=outcome==="draw"?3:outcome==="win"?(againstComputer||state.players.length===1?5:10):0;
  const inserted=await env.DB.prepare("INSERT OR IGNORE INTO score_awards(game_id,chat_id,user_id,points,week_key) VALUES(?,?,?,?,?)").bind(g.id,g.chat_id,String(player.id),points,week).run();
  if(!inserted.meta?.changes)continue;
  await env.DB.prepare("INSERT INTO scores(chat_id,user_id,user_name,wins,losses,draws,points,games_played) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(chat_id,user_id) DO UPDATE SET user_name=excluded.user_name,wins=wins+excluded.wins,losses=losses+excluded.losses,draws=draws+excluded.draws,points=points+excluded.points,games_played=games_played+1").bind(g.chat_id,String(player.id),player.name,outcome==="win"?1:0,outcome==="loss"?1:0,outcome==="draw"?1:0,points).run();
  await env.DB.prepare("INSERT INTO weekly_scores(chat_id,week_key,user_id,user_name,points) VALUES(?,?,?,?,?) ON CONFLICT(chat_id,week_key,user_id) DO UPDATE SET user_name=excluded.user_name,points=points+excluded.points").bind(g.chat_id,week,String(player.id),player.name,points).run();
  const stats=await env.DB.prepare("SELECT wins,draws,games_played FROM scores WHERE chat_id=? AND user_id=?").bind(g.chat_id,String(player.id)).first();
  const earned=[];if(stats.wins>=1)earned.push("first_win");if(stats.wins>=5)earned.push("five_wins");if(stats.games_played>=10)earned.push("ten_matches");if(stats.draws>=3)earned.push("three_draws");
  for(const key of earned){const unlocked=await env.DB.prepare("INSERT OR IGNORE INTO achievements(chat_id,user_id,achievement_key) VALUES(?,?,?)").bind(g.chat_id,String(player.id),key).run();if(unlocked.meta?.changes){await env.DB.prepare("UPDATE scores SET points=points+5 WHERE chat_id=? AND user_id=?").bind(g.chat_id,String(player.id)).run();await env.DB.prepare("UPDATE weekly_scores SET points=points+5 WHERE chat_id=? AND week_key=? AND user_id=?").bind(g.chat_id,week,String(player.id)).run();}}
 }
}
async function showCategory(env,q,key){
 const chat=q.message.chat.id,msg=q.message.message_id;
 if(key==="home")return edit(env,chat,msg,{text:"🎮 ساحة ألعاب الديكتاتور\nاختار طريقة اللعب:",keyboard:[
  [{text:"⚔️ اللعب ضد الديكتاتور",callback_data:"menu:computer"}],
  [{text:"👥 اللعب ضد صديق",callback_data:"menu:group"}],
  [{text:"📖 شرح الألعاب",callback_data:"help:games"}]
 ]});
 if(key==="group"&&q.message.chat.type==="private"){
  const types=Object.entries(GAME_TYPES).map(([type,game])=>[{text:game.name,callback_data:"new:"+type}]);
  types.push([{text:"🙈 الاختباء والبحث",callback_data:"new:hide"}]);
  types.push([{text:"↩️ القائمة الرئيسية",callback_data:"menu:home"}]);
  return edit(env,chat,msg,{text:"👤 العب مع صديق في المحادثة الخاصة\nاختر اللعبة، ثم اكتب اسم مستخدم صديقك. يجب أن يكون قد فتح البوت وضغط Start من قبل.",keyboard:types});
 }
 if(key==="computer"||key==="group"||key==="solo"){
  const solo=["mines"];
  const types=Object.entries(GAME_TYPES).filter(([type])=>type!=="ludo"&&type!=="domino"&&(key==="computer"||!solo.includes(type)));
  const rows=types.map(([type,g])=>[{text:g.name,callback_data:key==="computer"?"ai:"+type:key==="solo"?"solo:"+type:"new:"+type}]);
  if(key==="group")rows.push([{text:"🙈 لعبة الاختباء والبحث",callback_data:"hide:start"}]);
  rows.push([{text:"↩️ القائمة الرئيسية",callback_data:"menu:home"}]);
  return edit(env,chat,msg,{text:key==="computer"?"⚔️ اختر لعبة لمواجهة الديكتاتور:":key==="group"?"👥 اختر لعبة وتحدَّ عضوًا بالرد على رسالته باسم اللعبة:":"🧠 الألعاب الفردية:",keyboard:rows});
 }
 if(key==="rank")return edit(env,chat,msg,{text:"🏆 الترتيب والإنجازات",keyboard:[[{text:"🏅 ترتيب المجموعة",callback_data:"rank:local"}],[{text:"🌍 الترتيب العالمي",callback_data:"rank:global"}],[{text:"🎖️ إنجازاتي",callback_data:"rank:achievements"}],[{text:"↩️ القائمة الرئيسية",callback_data:"menu:home"}]]});
 if(key==="weekly"){
  await ensureScoringSchema(env);
  const week=isoWeekKey(),rows=await env.DB.prepare("SELECT user_name,points FROM weekly_scores WHERE chat_id=? AND week_key=? ORDER BY points DESC LIMIT 10").bind(String(chat),week).all();
  const body=(rows.results||[]).map((r,i)=>(i+1)+". "+r.user_name+" — "+r.points+" نقطة").join("\n")||"لا توجد نقاط في المسابقة هذا الأسبوع بعد.";
  return edit(env,chat,msg,{text:"📅 المسابقة الأسبوعية — "+week+"\n"+body,keyboard:[[{text:"↩️ القائمة الرئيسية",callback_data:"menu:home"}]]});
 }
}
async function startHideRound(env,q){
 if(q.message.chat.type==="private")return answer(env,q.id,"اللعبة متاحة داخل المجموعات فقط.");
 const active=await activeGameForPlayer(env,q.message.chat.id,q.from.id);
 if(active)return promptActiveGame(env,q.message.chat.id,q.from.id,active);
 const host={id:String(q.from.id),name:uname(q.from)},state=createHideSeek(host),id=uid();state.id=id;
 const view=gameViewWithCancel(renderHideSeek(state),id),sent=await api(env,"sendMessage",{chat_id:q.message.chat.id,text:view.text,reply_markup:{inline_keyboard:view.keyboard}});
 const payload=await sent.json();if(!payload.ok||!payload.result?.message_id)return answer(env,q.id,"تعذر بدء الجولة.");
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,String(q.message.chat.id),payload.result.message_id,"hide",host.id,host.name,"group","المجموعة",host.id,JSON.stringify(state)).run();
 return answer(env,q.id,"بدأت الجولة؛ ادعُ الأعضاء للانضمام.");
}
async function hideCallback(env,q,act,parts){
 const viewRow=q.message.chat.type==="private"?await env.DB.prepare("SELECT game_id FROM game_views WHERE chat_id=? AND message_id=?").bind(String(q.message.chat.id),q.message.message_id).first():null;
 const id=viewRow?.game_id||parts[1],box=Number(parts[2]),g=viewRow?await env.DB.prepare("SELECT * FROM games WHERE id=? AND game_type='hide' AND status='active'").bind(id).first():await env.DB.prepare("SELECT * FROM games WHERE id=? AND chat_id=? AND game_type='hide' AND status='active'").bind(id,String(q.message.chat.id)).first();
 if(!g)return answer(env,q.id,"انتهت الجولة أو لم تعد متاحة.");
 let state=JSON.parse(g.state_json);state.lastFound=null;
 try{
  if(act==="hidejoin"){
   if(q.message.chat.type!=="private"&&await activeGameForPlayer(env,q.message.chat.id,q.from.id,g.id))throw new Error("أنت داخل لعبة نشطة أخرى في هذه المجموعة.");
   state=joinHideSeek(state,{id:q.from.id,name:uname(q.from)});
  }
  else if(act==="hidestart")state=startHideSeek(state,q.from.id);
  else if(act==="hidebox")state=chooseHideBox(state,q.from.id,box);
  else if(act==="hidesearch"){const result=searchHideBox(state,q.from.id,box);state=result.state;if(result.foundPlayer)state.lastFound=result.foundPlayer.name;}
  const done=state.phase==="finished",view=renderHideSeek(state);
  if(state.lastFound)view.text+="\n🔎 تم العثور على: "+state.lastFound;
  if(done)view.text+="\n🏁 عُثر على جميع المختبئين!";
  if(!done)view.keyboard=gameViewWithCancel(view,g.id).keyboard;
  else view.keyboard=[];
  const saved=await env.DB.prepare("UPDATE games SET state_json=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND state_json=? AND status='active'").bind(JSON.stringify(state),done?"finished":"active",g.id,g.state_json).run();
  if(!saved.meta?.changes)return answer(env,q.id,"تغيرت الجولة؛ حدّث الرسالة وحاول مجددًا.");
  await answer(env,q.id,act==="hidejoin"?"انضممت للجولة":act==="hidebox"?"تم تسجيل اختيارك دون إظهاره للمجموعة":act==="hidesearch"?(state.lastFound?"عثرت على لاعب!":"هذا الصندوق فارغ"):"تم.");
  const targets=viewRow?(await env.DB.prepare("SELECT chat_id,message_id FROM game_views WHERE game_id=?").bind(g.id).all()).results:[{chat_id:q.message.chat.id,message_id:q.message.message_id}];
  for(const target of targets){
   if(done)await send(env,target.chat_id,view.text,[]);
   await edit(env,target.chat_id,target.message_id,view);
   if(done)await deleteGameMessage(env,target.chat_id,target.message_id,view.text);
  }
  if(done&&viewRow)await env.DB.prepare("DELETE FROM game_views WHERE game_id=?").bind(g.id).run();
  return;
 }catch(e){return answer(env,q.id,e.message||"تعذر تنفيذ الحركة");}
}
async function replayGame(env,q,id){
 const old=await env.DB.prepare("SELECT * FROM games WHERE id=? AND chat_id=?").bind(id,String(q.message.chat.id)).first();
 if(!old||old.status==="active")return answer(env,q.id,"لا يمكن إعادة هذه المباراة الآن.");
 const active=await activeGameForPlayer(env,q.message.chat.id,q.from.id);
 if(active)return promptActiveGame(env,q.message.chat.id,q.from.id,active);
 const oldState=JSON.parse(old.state_json);let state;
 if(old.game_type==="hide")state=createHideSeek(oldState.players[0]);
 else{const players=oldState.players.filter(Boolean),solo=players.length===1;state=newGame(old.game_type,players[0],solo?undefined:players[1]);if(old.game_type==="ludo")for(const p of players.slice(2)){state.players.push(p);state.tokens.push([-1,-1,-1,-1]);}if(solo||players.some(p=>p.isBot))state.noRewards=true;}
 const idNew=uid();if(state.type==="hide")state.id=idNew;
 const view=state.type==="hide"?renderHideSeek(state):renderGame(state);
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(idNew,old.chat_id,old.message_id,old.game_type,old.player1_id,old.player1_name,old.player2_id,old.player2_name,String(state.players[0].id),JSON.stringify(state)).run();
 await edit(env,q.message.chat.id,q.message.message_id,view);return answer(env,q.id,"بدأت جولة جديدة دون إعادة احتساب نتيجة المباراة السابقة.");
}
async function callback(env,q){
 await ensurePrivateChallengeSchema(env);
 const parts=String(q.data||"").split(":"),act=parts[0],key=parts[1];
 if(act==="cmdmenu"){await answer(env,q.id,"");return showCommandMenu(env,q,key);}
 if(act==="welcomegames"){await answer(env,q.id,"");return menu(env,q.message.chat.id);}
 if(["pmcat","pmmenu","pmstats","pmtest","pmlist","pmdelete"].includes(act))return handlePenaltyMediaCallback(env,q,act,key);
 if(["fakevote","fakeclose","fakeconsent"].includes(act))return handleFakeCallback(env,q,act,parts);
 if(act==="memoryquiz")return handleMemoryQuizCallback(env,q,parts[1],Number(parts[2]));
 if(act==="mem")return handleMemoryCallback(env,q,parts);
 if(["prquick","prcustom","prunit","prconfirm","prcancel","prcancelid"].includes(act))return handlePrivateReminderCallback(env,q,act,key);
  if(["rdest","rprivacy","rquick","rcustom","runit","rconfirm","rcancel","rcancelid"].includes(act))return handleReminderCallback(env,q,act,key);
 if(act==="menu"){await answer(env,q.id,"");if(key==="home"&&q.message.photo){return api(env,"editMessageCaption",{chat_id:q.message.chat.id,message_id:q.message.message_id,caption:"🎮 ساحة ألعاب الديكتاتور\nاختار طريقة اللعب:",reply_markup:{inline_keyboard:[[{text:"⚔️ اللعب ضد الديكتاتور",callback_data:"menu:computer"}],[{text:"👥 اللعب ضد صديق",callback_data:"menu:group"}],[{text:"📖 شرح الألعاب",callback_data:"help:games"}]]}});}return showCategory(env,q,key);}
 if(act==="help"&&key==="games"){await answer(env,q.id,"");return sendGamesHelp(env,q.message.chat.id,q.message.message_id);}
 if(act==="rank"){
   await ensureScoringSchema(env);
  await answer(env,q.id,"");
  const chat=String(q.message.chat.id),user=String(q.from.id);
  if(key==="local"){const rows=await env.DB.prepare("SELECT user_name,wins,losses,draws,points FROM scores WHERE chat_id=? ORDER BY points DESC,wins DESC LIMIT 10").bind(chat).all();const body=(rows.results||[]).map((r,i)=>(i+1)+". "+r.user_name+" — "+r.points+" نقطة | "+r.wins+" فوز").join("\n")||"لا توجد نتائج بعد.";return edit(env,chat,q.message.message_id,{text:"🏅 ترتيب المجموعة\n"+body,keyboard:[[{text:"↩️ رجوع",callback_data:"menu:rank"}]]});}
  if(key==="global"){const rows=await env.DB.prepare("SELECT user_id,MAX(user_name) AS user_name,SUM(points) AS points,SUM(wins) AS wins FROM scores GROUP BY user_id ORDER BY points DESC,wins DESC LIMIT 10").all();const titles=["القائد الأعلى","القائد العظيم","القائد المتميز"];const body=(rows.results||[]).map((r,i)=>(i+1)+". "+r.user_name+" — "+r.points+" نقطة"+(i<3?" | "+titles[i]:"")).join("\n")||"لا توجد نتائج عالمية بعد.";return edit(env,chat,q.message.message_id,{text:"🌍 الترتيب العالمي — أفضل 10\n"+body,keyboard:[[{text:"↩️ رجوع",callback_data:"menu:rank"}]]});}
  if(key==="achievements"){const rows=await env.DB.prepare("SELECT achievement_key FROM achievements WHERE chat_id=? AND user_id=? ORDER BY unlocked_at DESC").bind(chat,user).all();const names={first_win:"أول انتصار",five_wins:"خمسة انتصارات",ten_matches:"عشرة مباريات",three_draws:"ثلاثة تعادلات"};const body=(rows.results||[]).map(r=>"🏅 "+(names[r.achievement_key]||r.achievement_key)).join("\n")||"لم تحصل على إنجازات بعد.";return edit(env,chat,q.message.message_id,{text:"🎖️ إنجازاتك\n"+body,keyboard:[[{text:"↩️ رجوع",callback_data:"menu:rank"}]]});}
 }
 if(act==="hide")return startHideRound(env,q);
 if(["hidejoin","hidestart","hidebox","hidesearch"].includes(act))return hideCallback(env,q,act,parts);
 if(act==="replay")return replayGame(env,q,key);
 if(act==="busyend")return finishActiveGameForPrompt(env,q,key);
 if(act==="busycontinue"){
  const game=await env.DB.prepare("SELECT state_json FROM games WHERE id=? AND status='active'").bind(key).first();
  if(!game)return answer(env,q.id,"المباراة انتهت بالفعل.");
  let state={};try{state=JSON.parse(game.state_json||"{}");}catch{}
  if(!(state.players||[]).some(player=>String(player?.id)===String(q.from.id)))return answer(env,q.id,"هذا الخيار متاح للاعب المشارك فقط.");
  await answer(env,q.id,"تمام، كمل مباراتك الحالية 🙂");
  return edit(env,q.message.chat.id,q.message.message_id,{text:"▶️ اخترت إكمال المباراة الحالية. لوحة لعبك ما زالت موجودة بالأعلى.",keyboard:[]});
 }
 if(act==="difficulty"){const levels={easy:"easy",medium:"medium",hard:"hard"};const chosen=key==="random"?["easy","medium","hard"][Math.floor(Math.random()*3)]:levels[key];if(!chosen)return answer(env,q.id,"مستوى غير صالح.");try{const started=await startAgainstComputer(env,q.message.chat.id,q.from,"chess",chosen);return answer(env,q.id,started===false?"اخترت التعامل مع المباراة الحالية.":"بدأت المباراة — المستوى: "+({easy:"سهل",medium:"متوسط",hard:"صعب"}[chosen]));}catch(e){return answer(env,q.id,e.message||"تعذر بدء المباراة");}}
 if(act==="flip"){
  const viewRow=await env.DB.prepare("SELECT game_id FROM game_views WHERE chat_id=? AND message_id=?").bind(String(q.message.chat.id),q.message.message_id).first();
  const g=viewRow?await env.DB.prepare("SELECT * FROM games WHERE id=? AND status='active'").bind(viewRow.game_id).first():await env.DB.prepare("SELECT * FROM games WHERE message_id=? AND chat_id=? AND status='active'").bind(q.message.message_id,String(q.message.chat.id)).first();
  if(!g)return answer(env,q.id,"المباراة انتهت.");
  const state=JSON.parse(g.state_json);if(state.type!=="chess")return answer(env,q.id,"هذا الخيار للشطرنج فقط.");
  if(!state.players.some(player=>String(player.id)===String(q.from.id)))return answer(env,q.id,"هذه اللوحة ليست لك.");
  state.flipped=!state.flipped;
  const saved=await env.DB.prepare("UPDATE games SET state_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND state_json=? AND status='active'").bind(JSON.stringify(state),g.id,g.state_json).run();
  if(!saved.meta?.changes)return answer(env,q.id,"تغيرت المباراة؛ حاول مرة أخرى.");
  await answer(env,q.id,"تم تبديل اتجاه الرقعة.");
  const view=gameViewWithCancel(renderGame(state),g.id);
  const targets=viewRow?(await env.DB.prepare("SELECT chat_id,message_id FROM game_views WHERE game_id=?").bind(g.id).all()).results:[{chat_id:q.message.chat.id,message_id:q.message.message_id}];
  for(const target of targets)await editGame(env,target.chat_id,target.message_id,state,view);
  return;
 }
 if(act==="exit"){
  const viewRow=await env.DB.prepare("SELECT game_id FROM game_views WHERE chat_id=? AND message_id=?").bind(String(q.message.chat.id),q.message.message_id).first();
  const game=viewRow?await env.DB.prepare("SELECT * FROM games WHERE id=? AND status='active'").bind(viewRow.game_id).first():await env.DB.prepare("SELECT * FROM games WHERE id=? AND chat_id=? AND status='active'").bind(key,String(q.message.chat.id)).first();
  if(!game)return answer(env,q.id,"المباراة انتهت بالفعل.");
  let state={};try{state=JSON.parse(game.state_json||"{}");}catch{}
  if(!(state.players||[]).some(player=>String(player?.id)===String(q.from.id)))return answer(env,q.id,"إلغاء المباراة متاح للاعبين المشاركين فقط.");
  const changed=await env.DB.prepare("UPDATE games SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='active'").bind(game.id).run();
  if(!changed.meta?.changes)return answer(env,q.id,"تم إغلاق المباراة بالفعل.");
  await answer(env,q.id,"تم إلغاء المباراة وتنظيف اللوحات.");
  const targets=viewRow?(await env.DB.prepare("SELECT chat_id,message_id FROM game_views WHERE game_id=?").bind(game.id).all()).results:[{chat_id:q.message.chat.id,message_id:q.message.message_id}];
  for(const target of targets){await send(env,target.chat_id,"🚪 ألغى أحد اللاعبين المباراة.",[]);await deleteGameMessage(env,target.chat_id,target.message_id,"🚪 ألغى أحد اللاعبين المباراة.");}
  if(viewRow)await env.DB.prepare("DELETE FROM game_views WHERE game_id=?").bind(game.id).run();
  return;
 }
 const action=String(q.data||"").startsWith("move:")?String(q.data).slice(5):key;

 if(["new","ai","solo"].includes(act)&&key==="domino")return answer(env,q.id,"الدومينو متوقفة مؤقتًا.");
  if(act==="new"){
  if(q.message.chat.type==="private"){
   if(key!=="hide"&&!GAME_TYPES[key])return answer(env,q.id,"لعبة غير معروفة.");
   await ensurePrivateChallengeSchema(env);
   await env.DB.prepare("INSERT INTO private_invite_drafts(user_id,game_type) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET game_type=excluded.game_type,created_at=CURRENT_TIMESTAMP").bind(String(q.from.id),key).run();
   await answer(env,q.id,"اخترت "+(GAME_TYPES[key]?.name||"الاختباء والبحث"));
   return send(env,q.message.chat.id,"اكتب اسم مستخدم صديقك الآن، مثل @username. يجب أن يكون قد بدأ البوت مسبقًا.",[]);
  }
  return answer(env,q.id,key==="ludo"?"لودو متوقفة مؤقتًا لحين تحسين تصميم اللوحة.":"لتحدي لاعب في "+(GAME_TYPES[key]?.name||"اللعبة")+", رد على رسالته واكتب اسم اللعبة.");
 }
 if(act==="ai"){if(key==="ludo")return answer(env,q.id,"لودو متوقفة مؤقتًا لحين تحسين تصميم اللوحة.");if(key==="chess"){await answer(env,q.id,"");return edit(env,q.message.chat.id,q.message.message_id,{text:"اختر مستوى الديكتاتور في الشطرنج:",keyboard:[[{text:"🟢 سهل",callback_data:"difficulty:easy"},{text:"🟡 متوسط",callback_data:"difficulty:medium"},{text:"🔴 صعب",callback_data:"difficulty:hard"}],[{text:"🎲 اختار لي عشوائيًا",callback_data:"difficulty:random"}]]});}try{const started=await startAgainstComputer(env,q.message.chat.id,q.from,key);return answer(env,q.id,started===false?"اخترت التعامل مع المباراة الحالية.":(["mines"].includes(key)?"بدأت اللعبة الفردية 🎯":"بدأت مباراة ضد الديكتاتور 🤖"));}catch(e){return answer(env,q.id,e.message||"تعذر بدء المباراة");}}
 if(act==="solo"){try{const started=await startSoloGame(env,q.message.chat.id,q.from,key);return answer(env,q.id,started===false?"اخترت التعامل مع المباراة الحالية.":"بدأت اللعبة الفردية 🎯");}catch(e){return answer(env,q.id,e.message||"تعذر بدء اللعبة");}}
 if(act==="noop")return answer(env,q.id,"");
 if(act==="accept"||act==="decline"){
  const inv=await env.DB.prepare("SELECT * FROM invitations WHERE id=? AND status='pending' AND created_at>=datetime('now','-15 minutes')").bind(key).first();if(!inv){await env.DB.prepare("UPDATE invitations SET status='expired' WHERE id=? AND status='pending'").bind(key).run();return answer(env,q.id,"الدعوة انتهت صلاحيتها أو تم التعامل معها.");}
  if(act==="accept"&&String(q.from.id)!==inv.opponent_id)return answer(env,q.id,"الدعوة موجهة للاعب آخر.");
  if(act==="decline"&&![inv.opponent_id,inv.challenger_id].includes(String(q.from.id)))return answer(env,q.id,"هذه الدعوة ليست لك.");
  const changed=await env.DB.prepare("UPDATE invitations SET status=? WHERE id=? AND status='pending'").bind(act==="accept"?"accepted":"declined",key).run();
  if(!changed.meta?.changes)return answer(env,q.id,"تم التعامل مع الدعوة بالفعل.");
  await answer(env,q.id,act==="accept"?"تم قبول التحدي":"تم رفض الدعوة");
  if(act==="accept"){
   if(String(inv.chat_id).startsWith("private:")){
    try{await startPrivateGame(env,inv);await edit(env,q.message.chat.id,q.message.message_id,{text:"✅ قبلت التحدي. بدأت المباراة في محادثتك مع البوت.",keyboard:[]});}
    catch(error){await send(env,inv.challenger_id,"تعذر بدء المباراة الخاصة: "+(error.message||"حاول مرة أخرى"),[]);throw error;}
   }else await start(env,inv,q.message);
  }else if(String(inv.chat_id).startsWith("private:")){
   await edit(env,q.message.chat.id,q.message.message_id,{text:"❌ رفضت الدعوة.",keyboard:[]});
   await send(env,inv.challenger_id,"لم يقبل صديقك دعوة المباراة.",[]);
  }
  return;
 }
 if(act==="join"||act==="joinbot"||act==="begin"){
  const g=await env.DB.prepare("SELECT * FROM games WHERE message_id=? AND chat_id=? AND status='active'").bind(q.message.message_id,String(q.message.chat.id)).first();
  if(!g||g.game_type!=="ludo")return answer(env,q.id,"المباراة غير متاحة.");
  const state=JSON.parse(g.state_json);
  if(state.started)return answer(env,q.id,"اللعبة بدأت بالفعل.");
  if(act==="join"){
   if(state.players.some(p=>String(p.id)===String(q.from.id)))return answer(env,q.id,"أنت منضم بالفعل.");
   if(state.players.length>=4)return answer(env,q.id,"اكتمل عدد اللاعبين (4).");
   if(q.from.is_bot)return answer(env,q.id,"البوتات لا يمكنها الانضمام.");
   state.players.push({id:String(q.from.id),name:uname(q.from)});state.tokens.push([-1,-1,-1,-1]);
  } else if(act==="joinbot"){
   if(String(q.from.id)!==String(state.players[0].id))return answer(env,q.id,"صاحب التحدي فقط يمكنه إضافة الديكتاتور.");
   if(state.players.some(p=>p.isBot))return answer(env,q.id,"الديكتاتور موجود بالفعل.");
   if(state.players.length>=4)return answer(env,q.id,"اكتمل عدد اللاعبين (4).");
   state.players.push({id:"computer",name:"الديكتاتور 🤖",isBot:true});state.tokens.push([-1,-1,-1,-1]);
  } else {
   if(String(q.from.id)!==String(state.players[0].id))return answer(env,q.id,"صاحب التحدي فقط يمكنه بدء اللعب.");
   if(state.players.length<2)return answer(env,q.id,"يلزم لاعبان على الأقل.");
   state.started=true;

  }
  const saved=await env.DB.prepare("UPDATE games SET state_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND state_json=? AND status='active'").bind(JSON.stringify(state),g.id,g.state_json).run();
  if(!saved.meta?.changes)return answer(env,q.id,"تغيرت المباراة؛ حاول مرة أخرى.");
  await answer(env,q.id,act==="joinbot"?"انضم الديكتاتور للمباراة 🤖":act==="join"?"انضممت للمباراة":"بدأت اللعبة!");
  return edit(env,q.message.chat.id,q.message.message_id,renderGame(state));
 }
 if(act==="move"){
  const privateView=await env.DB.prepare("SELECT game_id FROM game_views WHERE chat_id=? AND message_id=?").bind(String(q.message.chat.id),q.message.message_id).first();
  if(!privateView)await env.DB.prepare("UPDATE games SET status='cancelled' WHERE chat_id=? AND status='active' AND updated_at<datetime('now','-1 day')").bind(String(q.message.chat.id)).run();
  const g=privateView?await env.DB.prepare("SELECT * FROM games WHERE id=? AND status='active'").bind(privateView.game_id).first():await env.DB.prepare("SELECT * FROM games WHERE message_id=? AND chat_id=? AND status='active'").bind(q.message.message_id,String(q.message.chat.id)).first();
  if(!g)return answer(env,q.id,"المباراة انتهت.");
  if(!JSON.parse(g.state_json).players.some(player=>String(player.id)===String(q.from.id)))return answer(env,q.id,"هذه المباراة ليست لك.");
  try{
   const currentState=JSON.parse(g.state_json);const lockDuration=1400;if(currentState.animationLockAt&&Date.now()-currentState.animationLockAt<lockDuration)return answer(env,q.id,"انتظر حتى يكتمل عرض الحركة.");delete currentState.animationLockAt;
   const selectedDomino=action.startsWith("select:")?currentState.hands[currentState.turn]?.[Number(action.slice(7))]:null;let res=applyMove(currentState,q.from.id,action);if(selectedDomino)res.message="قطعتك المختارة: "+dominoFace(selectedDomino);if(res.state.players[res.state.turn]?.isBot){const botResult=await playComputerTurns(res.state);res=botResult;}const done=res.result==="win"||res.result==="draw"||res.result==="loss";
   if(res.state.type==="memory"&&res.state.revealed.length===2&&!done)res.state.animationLockAt=Date.now();
   const next=res.state.players[res.state.turn].id;
   const saved=await env.DB.prepare("UPDATE games SET state_json=?,turn_id=?,status=?,winner_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND state_json=? AND status='active'").bind(JSON.stringify(res.state),String(next),(res.result==="win"||res.result==="loss")?"finished":res.result==="draw"?"draw":"active",res.winner?.id||null,g.id,g.state_json).run();
   if(!saved.meta?.changes)return answer(env,q.id,"تم تسجيل حركة أخرى قبل حركتك؛ حدّث اللوحة وحاول من جديد.");
   await answer(env,q.id,res.message||"تم.");
   const v=gameViewWithCancel(renderGame(res.state),g.id);if(done){
    const inferredWinner=res.winner||(res.result==="loss"&&res.loser?res.state.players.find(candidate=>String(candidate.id)!==String(res.loser.id)):null);
    v.text+="\n"+(res.result==="draw"?"🤝 تعادل":res.result==="loss"?(inferredWinner?"🏆 الفائز: "+inferredWinner.name:"❌ انتهت الجولة بخسارتك"):"🏆 الفائز: "+(inferredWinner?.name||"الخصم"));
    if(res.result==="draw"&&res.state.players.some(p=>p.isBot))v.text+="\n"+dictatorLine(dictatorDrawLines);
    else if(res.winner?.isBot)v.text+="\n"+dictatorLine(dictatorWinLines);
    else if(res.winner&&res.state.players.some(p=>p.isBot))v.text+="\n"+dictatorLine(dictatorLoseLines);
    else if(res.result==="loss"&&res.loser&&!res.loser.isBot&&res.state.players.some(p=>p.isBot)&&!["mines","memory"].includes(res.state.type))v.text+="\n"+dictatorLine(dictatorWinLines);
    v.keyboard=[];
    try{await awardMatch(env,g,res);}catch(error){console.error("Score update failed:",error);v.text+="\n⚠️ انتهت المباراة، لكن تعذر تحديث النقاط مؤقتًا."; }
   }
   const penaltyShotChanged=res.state.type==="penalties"&&res.state.lastShot&&JSON.stringify(res.state.lastShot)!==JSON.stringify(currentState.lastShot);
   let targets=privateView?(await env.DB.prepare("SELECT chat_id,message_id FROM game_views WHERE game_id=?").bind(g.id).all()).results:[{chat_id:q.message.chat.id,message_id:q.message.message_id}];
   if(penaltyShotChanged&&!privateView){
    const shown=await sendRandomPenaltyVideo(env,q.message.chat.id,res.state,g.id,v,q.message.message_id);
    if(!shown)await editGame(env,q.message.chat.id,q.message.message_id,res.state,v);
    else{
     const restored=await env.DB.prepare("SELECT message_id FROM games WHERE id=?").bind(g.id).first();
     if(restored?.message_id)targets=[{chat_id:q.message.chat.id,message_id:restored.message_id}];
    }
   }else for(const target of targets)await editGame(env,target.chat_id,target.message_id,res.state,v);
   if(res.state.type==="memory"&&res.state.animationLockAt&&res.state.revealed.length===2){
    await new Promise(resolve=>setTimeout(resolve,1200));
    const latest=await env.DB.prepare("SELECT state_json FROM games WHERE id=? AND status='active'").bind(g.id).first();
    if(latest){
     const current=JSON.parse(latest.state_json);
     if(current.animationLockAt===res.state.animationLockAt){
      current.revealed=[];delete current.animationLockAt;
      const cleared=await env.DB.prepare("UPDATE games SET state_json=? WHERE id=? AND state_json=? AND status='active'").bind(JSON.stringify(current),g.id,latest.state_json).run();
      if(cleared.meta?.changes){res.state=current;const updatedView=gameViewWithCancel(renderGame(current),g.id);for(const target of targets)await editGame(env,target.chat_id,target.message_id,current,updatedView);}
     }
    }
   }
   if(done){
    const resultSticker=res.result==="draw"?"draw":res.winner?.isBot?"loss":res.result==="loss"?"loss":"win";
    for(const target of targets){
     await send(env,target.chat_id,v.text,[]);
     await sendResultSticker(env,target.chat_id,resultSticker);
     await deleteGameMessage(env,target.chat_id,target.message_id,v.text);
    }
    if(privateView)await env.DB.prepare("DELETE FROM game_views WHERE game_id=?").bind(g.id).run();
   }
   }catch(e){return answer(env,q.id,e.message||"تعذر تنفيذ الحركة");}
  }
}
const dictatorReplies=[
 "الديكتاتور وكل قواته هنا للمساعدة.",
 "نعم سيدي، ما الأمر؟",
 "ناديتني؟ ممتاز، يبدو أنك اتخذت قرارًا ذكيًا أخيرًا.",
 "حتى محركات البحث لا تناديني بهذا الإصرار.",
 "ما توجعش إيدك من كتر ما تكتب ديكتاتور، أنا هنا."
];
const creatorReplies=[
 "المطوّر؟ تقصد @Dictator_EG؟ العقل المدبّر وراء هذا النظام… والبقية هنا لاختبار صبره 😏",
 "الصانع الحقيقي هو @Dictator_EG؛ صاحب الفكرة، والباقي جمهور يشاهد العبقرية من بعيد 😏",
 "تحية إجلال للمطوّر @Dictator_EG… لولاه ما كانش عندكم بوت تتخانقوا معاه أصلًا 🙂",
 "@Dictator_EG هو من صنع النظام… وأنتم دوركم تندهشوا وتلتزموا بالانضباط 😤",
 "الصانع @Dictator_EG حاضر بالاسم… أما إنجازاتكم فمطلوب تقديمها قبل توجيه الانتقادات 🙂"
];

const botReplies=["نعم؟ ارفع تقريرك، القائد الأعلى يسمعك 😏","بوت؟ اسمي الديكتاتور. احفظ الاسم جيدًا 😤","نصف العالم يعرف اسم الديكتاتور… ويبدو أنك متأخر عن الأخبار 🙂","تحدث، لكن اختصر. القيادة العليا لديها ما هو أهم 🤕"];
const warReplies=["أخيرًا! حالة التأهب القصوى. أيها الجنود، استعدوا… لن نعود إلا وقد حُسمت المعركة 😤","حرب؟ جهّزوا القوات وأعيدوا ترتيب الصفوف. القيادة العليا ستتولى الأمر 😏","إعلان التعبئة! لا تراجع قبل تحقيق الهدف 🙂"];
const boastReplies=["نصف العالم؟ يبدو أنك تتحدث عن إنجازات القيادة العليا… لا عن إنجازاتك 😏","لا أعرفك؟ سجّل اسمك أولًا في سجلات التاريخ، ثم اطلب مقابلة القائد 🙂","احتلال نصف العالم؟ أرقام متواضعة… أعد حساباتك قبل التفاخر 😤"];
const challengeReplies=["تتحدّى الديكتاتور؟ طلبك وصل إلى القيادة العليا… انتظر الرد إن كنت مستعدًا 😏","التحدي مقبول من حيث المبدأ؛ لكن لا تلُم القيادة إذا تحولت المواجهة إلى درس 🙂","ارفع مستوى استعدادك أولًا، فأنت تطلب مواجهة القائد الأعلى 😤"];
async function message(env,m){
 if(!m.chat||!m.from||m.from.is_bot)return;
 if(m.chat.type==="private"){
  const raw=String(m.text||"").trim();
  await ensurePrivateChallengeSchema(env);
  await env.DB.prepare("INSERT INTO bot_users(user_id,username,first_name,last_name) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET username=excluded.username,first_name=excluded.first_name,last_name=excluded.last_name,updated_at=CURRENT_TIMESTAMP").bind(String(m.from.id),String(m.from.username||"").replace(/^@/,"").toLowerCase()||null,m.from.first_name||"",m.from.last_name||"").run();
   const handoffMatch=raw.match(/^\/start(?:@\S+)?\s+remind_([a-f0-9]{16})$/i);
   if(handoffMatch){await resumeReminderHandoff(env,m,handoffMatch[1]);return;}
  if(await handleFakePrivateMessage(env,m))return;
   const normalizedPrivate=normalizeArabic(raw);
   if(/^\/(?:remind|تذكير)(?:@\S+)?$/iu.test(raw)||normalizedPrivate==="تذكير"){await startPrivateReminder(env,m);return;}
   if(/^\/reminders(?:@\S+)?$/iu.test(raw)||normalizedPrivate==="التذكيرات"){await showPrivateReminders(env,m);return;}
   if(await handlePrivateReminderDraftMessage(env,m))return;
  const draft=await env.DB.prepare("SELECT game_type FROM private_invite_drafts WHERE user_id=?").bind(String(m.from.id)).first();
  if(draft&&raw.startsWith("@"))return sendPrivateInvite(env,m,raw,draft.game_type);
  const fullText=normalizeArabic(raw);
  let command=raw.split(" ")[0].split("@")[0];
  if(command.startsWith("/"))command=command.slice(1);
  command=normalizeArabic(command);
  const playTriggers=["start","play","العب","يلا نلعب","تعال نلعب","ابدأ اللعب","العاب","الالعاب","games"];
  const creator=String(m.from.username||"").replace(/^@/,"").toLowerCase()===String(env.CREATOR_USERNAME||"Dictator_EG").replace(/^@/,"").toLowerCase();
  if(command==="start"||/^\/start(?:@\\S+)?(?:\\s|$)/i.test(raw)){
   return sendDictatorWelcome(env,m.chat.id);
  }
  if(playTriggers.includes(command)||playTriggers.includes(fullText)){
   if(creator)return menu(env,m.chat.id);
   return sendDictatorWelcome(env,m.chat.id);
  }
  if(!creator)return;
  const adminText=normalizeArabic(raw);
  if(command==="setphoto"||adminText==="تغيير صورة البوت"){
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_assets(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_photo_uploads(user_id TEXT PRIMARY KEY,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
   await env.DB.prepare("INSERT INTO bot_photo_uploads(user_id) VALUES(?) ON CONFLICT(user_id) DO UPDATE SET created_at=CURRENT_TIMESTAMP").bind(String(m.from.id)).run();
   return api(env,"sendMessage",{chat_id:m.chat.id,text:"📷 أرسل صورة البوت الآن كصورة عادية (وليس كملف). سأحفظها لاستخدامها في بطاقة الأوامر."});
  }
  if(m.photo?.length){
   const pending=await env.DB.prepare("SELECT user_id FROM bot_photo_uploads WHERE user_id=?").bind(String(m.from.id)).first();
   if(pending){
    const fileId=m.photo[m.photo.length-1].file_id;
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_assets(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
    await env.DB.prepare("INSERT INTO bot_assets(key,value) VALUES('command_photo',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(fileId).run();
    await env.DB.prepare("DELETE FROM bot_photo_uploads WHERE user_id=?").bind(String(m.from.id)).run();
    return api(env,"sendMessage",{chat_id:m.chat.id,text:"✅ تم حفظ الصورة. ستظهر في بطاقة الأوامر بالمجموعات، وفي رسالة الترحيب عند استخدام /start في الخاص."});
   }
  }
  if(await handlePenaltyMediaAdmin(env,m))return;
  if(await handleStickerAdmin(env,m))return;
  const handled=await handleAiTraining(env,m);
  if(!handled&&m.text)await answerWithAi(env,m,String(m.text).trim());
  return;
 }
 await env.DB.prepare("INSERT INTO groups(chat_id,title) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET title=excluded.title").bind(String(m.chat.id),m.chat.title||"").run();
 const groupCommand=String(m.text||"").trim();
 const normalizedGroupCommand=normalizeArabic(groupCommand.replace(/^\/commands(?:@\S+)?$/i,"/commands"));
 if(["الأوامر","الاوامر","اوامر","أوامر","/commands"].includes(normalizedGroupCommand))return sendCommandsCard(env,m.chat.id);
 if(await handleGroupFeatures(env,m))return;
 let t=String(m.text||"").trim();if(t.startsWith("/"))t=t.slice(1);if(t.includes("@"))t=t.split("@")[0];t=normalizeArabic(t);
 if(["العب","يلا نلعب","تعال نلعب","ابدأ اللعب","العاب","الالعاب","games","play"].includes(t))return menu(env,m.chat.id);
 const known=getKnownReply(t);if(known)return send(env,m.chat.id,known,[],m.message_id);
 const law=getUnitedNationsLaw(t);if(law)return send(env,m.chat.id,law,[],m.message_id);
 const greeting=getGreetingReply(t);if(greeting)return send(env,m.chat.id,greeting,[],m.message_id);
 const aiPrompt=extractAiPrompt(m,env.BOT_USERNAME||"");
 if(aiPrompt)return answerWithAi(env,m,aiPrompt);
 if(isDictatorTrigger(t))return send(env,m.chat.id,dictatorReplies[Math.floor(Math.random()*dictatorReplies.length)],[],m.message_id);if(isCreatorTrigger(t))return send(env,m.chat.id,creatorReplies[Math.floor(Math.random()*creatorReplies.length)],[],m.message_id);if(isBotTrigger(t))return send(env,m.chat.id,dictatorLine(botReplies),[],m.message_id);if(isWarTrigger(t))return send(env,m.chat.id,dictatorLine(warReplies),[],m.message_id);if(isBragTrigger(t))return send(env,m.chat.id,dictatorLine(boastReplies),[],m.message_id);if(isChallengeTrigger(t))return send(env,m.chat.id,dictatorLine(challengeReplies),[],m.message_id);if(["العب","يلا نلعب","تعال نلعب","ابدأ اللعب","العاب","الالعاب","games","play"].includes(t))return menu(env,m.chat.id);
 if(["اختباء","الاختباء","لعبة الاختباء"].includes(t)){
  if(await activeGameForPlayer(env,m.chat.id,m.from.id))return send(env,m.chat.id,"أنت بالفعل داخل مباراة نشطة في هذه المجموعة. أنهِها أو ألغِها أولًا.",[],m.message_id);
  const host={id:String(m.from.id),name:uname(m.from)},state=createHideSeek(host),id=uid();state.id=id;const view=gameViewWithCancel(renderHideSeek(state),id),sent=await api(env,"sendMessage",{chat_id:m.chat.id,text:view.text,reply_markup:{inline_keyboard:view.keyboard}});const payload=await sent.json();if(payload.ok&&payload.result?.message_id)await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,String(m.chat.id),payload.result.message_id,"hide",host.id,host.name,"group","المجموعة",host.id,JSON.stringify(state)).run();return;}
 if(["ترتيب","الترتيب","leaderboard"].includes(t)){await ensureScoringSchema(env);const rows=await env.DB.prepare("SELECT user_name,wins,losses,draws,points FROM scores WHERE chat_id=? ORDER BY points DESC,wins DESC LIMIT 10").bind(String(m.chat.id)).all();const list=rows.results||[];const body=list.length?list.map((r,i)=>(i+1)+". "+r.user_name+" — "+r.points+" نقطة | 🏆 "+r.wins+" | خسائر "+r.losses+" | تعادل "+r.draws).join("\n"):"لا توجد نتائج مسجلة بعد.";return send(env,m.chat.id,"🏅 ترتيب اللاعبين\n"+body,[]);}
 const aliases={"شطرنج":"chess","الشطرنج":"chess","chess":"chess","xo":"xo","اكس او":"xo","اكس":"xo","اربعه علي التوالي":"connect4","اربعة على التوالي":"connect4","اربع كرات":"connect4","اربعة كرات":"connect4","اربعه":"connect4","اربعة":"connect4","كونكت فور":"connect4","connect four":"connect4","الداما":"checkers","داما":"checkers","checkers":"checkers","النقاط والمربعات":"dots","النقاط":"dots","dots":"dots","معركة السفن":"battleship","السفن":"battleship","حرب السفن":"battleship","battleship":"battleship","تخمين الكلمات":"word","الكلمات":"word","المشنقة":"word","شنقة":"word","hangman":"word","كاسحة الالغام":"mines","كاسحه الالغام":"mines","الغام":"mines","minesweeper":"mines","فك الشفرة":"mastermind","الشفرة":"mastermind","mastermind":"mastermind","الذاكرة":"memory","ذاكرة":"memory","memory":"memory","حجر ورقة مقص":"rps","حجر ورقه مقص":"rps","حجر مقص":"rps","rock paper scissors":"rps","ضربات الجزاء":"penalties","ضربات الجزا":"penalties","ركلات الترجيح":"penalties","penalties":"penalties","penalty shootout":"penalties"};
 const gameType=Object.entries(aliases).find(([name])=>{const alias=normalizeArabic(name);return alias===t||alias.replace(/^ال/,"")===t;})?.[1];
 if(m.reply_to_message&&gameType)return invite(env,m,gameType);
}
export default {async fetch(req,env){
 if(req.method==="GET")return new Response("Dictator Games Bot is running.");
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 if(!env.BOT_TOKEN||!env.DB||!env.WEBHOOK_SECRET)return new Response("Missing required Worker configuration",{status:500});
 if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET)return new Response("Unauthorized",{status:401});
 let u;try{u=await req.json();}catch{return new Response("Bad JSON",{status:400});}
 try{if(u.callback_query)await callback(env,u.callback_query);else if(u.message)await message(env,u.message);}catch(e){console.error(e);if(u.callback_query?.id){try{await answer(env,u.callback_query.id,"حدث خطأ أثناء تنفيذ الأمر. حاول مرة أخرى.");}catch{}}}
 return new Response("ok");
},
async scheduled(controller,env,ctx){
 const task=Promise.all([deliverDueReminders(env),deliverDuePrivateReminders(env),cleanupExpiredReminderHandoffs(env)]);
 if(ctx?.waitUntil)ctx.waitUntil(task);
 else await task;
}
};