import {GAME_TYPES,newGame,activateGame,applyMove,renderGame} from "./games.js";
import {chooseComputerActions} from "./computer.js";
import {normalizeArabic,isDictatorTrigger,isCreatorTrigger,isBotTrigger,isWarTrigger,isBragTrigger,isChallengeTrigger} from "./normalize.js";
const api=(env,method,body)=>fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
const send=(env,chat_id,text,keyboard,replyToMessageId)=>api(env,"sendMessage",{chat_id,text,...(keyboard?.length?{reply_markup:{inline_keyboard:keyboard}}:{}),...(replyToMessageId?{reply_parameters:{message_id:replyToMessageId,allow_sending_without_reply:true}}:{})});
const answer=(env,id,text)=>api(env,"answerCallbackQuery",{callback_query_id:id,text});
const edit=(env,chat_id,message_id,v)=>api(env,"editMessageText",{chat_id,message_id,text:v.text,reply_markup:{inline_keyboard:v.keyboard}});
const uid=()=>crypto.randomUUID().replaceAll("-","").slice(0,12);
const uname=u=>[u.first_name,u.last_name].filter(Boolean).join(" ")||u.username||String(u.id);
const dictatorWinLines=["انتهت المعركة بانتصار قوات الديكتاتور. سجّلوا هذا اليوم في التاريخ 😏","كنت أختبر مستوى مقاومتكم… ويبدو أن الاختبار انتهى مبكرًا 🙂","النتيجة حُسمت بأوامر القيادة العليا. لا مجال للاعتراض 😤"];
const dictatorLoseLines=["لقد خسرنا المعركة، وليس الحرب. أعيدوا ترتيب الصفوف، فالمعركة القادمة لنا 😤","تراجع تكتيكي بأوامر القيادة العليا… لا تخلطوا بين إعادة التموضع والهزيمة 🙂","سجّلوا نتيجة اليوم، فالحساب لم ينتهِ بعد 😏"];
const dictatorLine=lines=>lines[Math.floor(Math.random()*lines.length)];
const dictatorDrawLines=["تعادل؟ لم تُحسم المعركة بعد… أعيدوا ترتيب الصفوف، فالجولة القادمة ستكشف الأقوى 😏","نجا الخصم هذه المرة. لا تعتبروا ذلك انتصارًا عليه ولا هزيمة لنا 🙂","توقفت المواجهة دون حسم؛ القيادة العليا لم تقل كلمتها الأخيرة 😤"];

async function menu(env,chat){const solo=["mines","memory","game2048"];const rows=Object.entries(GAME_TYPES).filter(([k])=>k!=="ludo").map(([k,g])=>[{text:g.name,callback_data:"new:"+k},{text:solo.includes(k)?"🎯 فردية":"🤖 ضد الديكتاتور",callback_data:"ai:"+k}]);return send(env,chat,"🎮 الألعاب المتاحة\nلتحدي لاعب: رد على رسالته واكتب اسم اللعبة.\n"+Object.entries(GAME_TYPES).filter(([k])=>k!=="ludo").map(([,g])=>"• "+g.name+": "+g.help).join("\n"),rows);}
async function invite(env,m,type){
 const target=m.reply_to_message&&m.reply_to_message.from,from=m.from;if(type==="ludo")return send(env,m.chat.id,"لودو متوقفة مؤقتًا لحين تحسين تصميم اللوحة.",[],m.message_id);if(!target)return send(env,m.chat.id,"رد على رسالة اللاعب الذي تريد تحديه.",[]);
 if(target.is_bot||String(target.id)===String(from.id))return send(env,m.chat.id,"اختار لاعبًا آخر.",[]);
 const key=uid();await env.DB.prepare("INSERT INTO invitations(id,chat_id,game_type,challenger_id,challenger_name,opponent_id,opponent_name) VALUES(?,?,?,?,?,?,?)").bind(key,String(m.chat.id),type,String(from.id),uname(from),String(target.id),uname(target)).run();
 return send(env,m.chat.id,"🎯 تحدي "+GAME_TYPES[type].name+"\n"+uname(from)+" يتحدى "+uname(target)+".\n"+GAME_TYPES[type].help+"\nهل تقبل؟",[[{text:"✅ موافق",callback_data:"accept:"+key},{text:"❌ إلغاء",callback_data:"decline:"+key}]]);
}
async function startAgainstComputer(env,chat,user,type){
 const human={id:String(user.id),name:uname(user)},computer={id:"computer",name:"الديكتاتور 🤖",isBot:true};
 const s=activateGame(newGame(type,human,computer));
 const game=uid(),v=renderGame(s),solo=["mines","memory","game2048"].includes(type);
 const sent=await api(env,"sendMessage",{chat_id:chat,text:(solo?"🎯 لعبة فردية — حاول تحقيق أفضل نتيجة.\n":"🤖 أنت تلعب ضد الديكتاتور 🤖.\n")+v.text,reply_markup:{inline_keyboard:v.keyboard}});
 const payload=await sent.json();if(!payload.ok||!payload.result?.message_id)throw new Error("تعذر بدء مباراة الديكتاتور");
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(game,String(chat),payload.result.message_id,type,human.id,human.name,computer.id,computer.name,human.id,JSON.stringify(s)).run();
}
async function playComputerTurns(state){
 let s=state,result=null,steps=0;
 while(s.players[s.turn]?.isBot&&steps++<24){
  const actions=chooseComputerActions(s);
  if(!actions.length)break;
  for(const action of actions){const r=applyMove(s,s.players[s.turn].id,action);s=r.state;if(r.result){result=r;break;}}
  if(result)break;
 }
 return result||{state:s};
}
async function start(env,inv,msg){
 const s=newGame(inv.game_type,{id:inv.challenger_id,name:inv.challenger_name},{id:inv.opponent_id,name:inv.opponent_name});const game=uid(),v=renderGame(s);
 const sent=await api(env,"sendMessage",{chat_id:inv.chat_id,text:v.text,reply_markup:{inline_keyboard:v.keyboard}});
 const payload=await sent.json();if(!payload.ok||!payload.result?.message_id)throw new Error("تعذر إرسال لوحة اللعبة إلى تيليجرام");const mid=payload.result.message_id;
 await env.DB.prepare("INSERT INTO games(id,chat_id,message_id,game_type,player1_id,player1_name,player2_id,player2_name,turn_id,state_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(game,inv.chat_id,mid,inv.game_type,inv.challenger_id,inv.challenger_name,inv.opponent_id,inv.opponent_name,inv.challenger_id,JSON.stringify(s)).run();
}
async function callback(env,q){
 const [act,key]=String(q.data||"").split(":");
 const action=String(q.data||"").startsWith("move:")?String(q.data).slice(5):key;
 if(act==="new")return answer(env,q.id,key==="ludo"?"لودو متوقفة مؤقتًا لحين تحسين تصميم اللوحة.":"لتحدي لاعب في "+(GAME_TYPES[key]?.name||"اللعبة")+", رد على رسالته واكتب اسم اللعبة.");
 if(act==="ai"){if(key==="ludo")return answer(env,q.id,"لودو متوقفة مؤقتًا لحين تحسين تصميم اللوحة.");try{await startAgainstComputer(env,q.message.chat.id,q.from,key);return answer(env,q.id,["mines","memory","game2048"].includes(key)?"بدأت اللعبة الفردية 🎯":"بدأت مباراة ضد الديكتاتور 🤖");}catch(e){return answer(env,q.id,e.message||"تعذر بدء المباراة");}}
 if(act==="noop")return answer(env,q.id,"");
 if(act==="accept"||act==="decline"){
  const inv=await env.DB.prepare("SELECT * FROM invitations WHERE id=? AND status='pending' AND created_at>=datetime('now','-15 minutes')").bind(key).first();if(!inv){await env.DB.prepare("UPDATE invitations SET status='expired' WHERE id=? AND status='pending'").bind(key).run();return answer(env,q.id,"الدعوة انتهت صلاحيتها أو تم التعامل معها.");}
  if(act==="accept"&&String(q.from.id)!==inv.opponent_id)return answer(env,q.id,"الدعوة موجهة للاعب آخر.");
  if(act==="decline"&&![inv.opponent_id,inv.challenger_id].includes(String(q.from.id)))return answer(env,q.id,"هذه الدعوة ليست لك.");
  const changed=await env.DB.prepare("UPDATE invitations SET status=? WHERE id=? AND status='pending'").bind(act==="accept"?"accepted":"declined",key).run();
  if(!changed.meta?.changes)return answer(env,q.id,"تم التعامل مع الدعوة بالفعل.");
  await answer(env,q.id,act==="accept"?"تم قبول التحدي":"تم إلغاء الدعوة");if(act==="accept")await start(env,inv,q.message);return;
 }
 if(act==="join"||act==="joinbot"||act==="begin"){
  const g=await env.DB.prepare("SELECT * FROM games WHERE message_id=? AND chat_id=? AND status='active'").bind(q.message.message_id,String(q.message.chat.id)).first();
  if(!g||!["snakes","ludo"].includes(g.game_type))return answer(env,q.id,"المباراة غير متاحة.");
  const state=JSON.parse(g.state_json);
  if(state.started)return answer(env,q.id,"اللعبة بدأت بالفعل.");
  if(act==="join"){
   if(state.players.some(p=>String(p.id)===String(q.from.id)))return answer(env,q.id,"أنت منضم بالفعل.");
   if(state.players.length>=4)return answer(env,q.id,"اكتمل عدد اللاعبين (4).");
   if(q.from.is_bot)return answer(env,q.id,"البوتات لا يمكنها الانضمام.");
   state.players.push({id:String(q.from.id),name:uname(q.from)});if(g.game_type==="snakes")state.positions.push(0);else state.tokens.push([-1,-1,-1,-1]);
  } else if(act==="joinbot"){
   if(String(q.from.id)!==String(state.players[0].id))return answer(env,q.id,"صاحب التحدي فقط يمكنه إضافة الديكتاتور.");
   if(state.players.some(p=>p.isBot))return answer(env,q.id,"الديكتاتور موجود بالفعل.");
   if(state.players.length>=4)return answer(env,q.id,"اكتمل عدد اللاعبين (4).");
   state.players.push({id:"computer",name:"الديكتاتور 🤖",isBot:true});if(g.game_type==="snakes")state.positions.push(0);else state.tokens.push([-1,-1,-1,-1]);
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
  await env.DB.prepare("UPDATE games SET status='cancelled' WHERE chat_id=? AND status='active' AND updated_at<datetime('now','-1 day')").bind(String(q.message.chat.id)).run();
  const g=await env.DB.prepare("SELECT * FROM games WHERE message_id=? AND chat_id=? AND status='active'").bind(q.message.message_id,String(q.message.chat.id)).first();if(!g)return answer(env,q.id,"المباراة انتهت.");
  try{
   let res=applyMove(JSON.parse(g.state_json),q.from.id,action);if(res.state.players[res.state.turn]?.isBot)res=await playComputerTurns(res.state);const done=res.result==="win"||res.result==="draw"||res.result==="loss",next=res.state.players[res.state.turn].id;
   const saved=await env.DB.prepare("UPDATE games SET state_json=?,turn_id=?,status=?,winner_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND state_json=? AND status='active'").bind(JSON.stringify(res.state),String(next),(res.result==="win"||res.result==="loss")?"finished":res.result==="draw"?"draw":"active",res.winner?.id||null,g.id,g.state_json).run();
   if(!saved.meta?.changes)return answer(env,q.id,"تم تسجيل حركة أخرى قبل حركتك؛ حدّث اللوحة وحاول من جديد.");
   await answer(env,q.id,res.message||"تم.");
   const v=renderGame(res.state);if(done){
    v.text+="\n"+(res.result==="draw"?"🤝 تعادل":res.result==="loss"?(res.message||"❌ انتهت الجولة بخسارتك"):"🏆 الفائز: "+(res.winner?.name||"الخصم"));
    if(res.result==="draw"&&res.state.players.some(p=>p.isBot))v.text+="\n"+dictatorLine(dictatorDrawLines);
    else if(res.winner?.isBot)v.text+="\n"+dictatorLine(dictatorWinLines);
    else if(res.winner&&res.state.players.some(p=>p.isBot))v.text+="\n"+dictatorLine(dictatorLoseLines);
    else if(res.result==="loss"&&res.loser&&!res.loser.isBot&&res.state.players.some(p=>p.isBot)&&!["mines","memory","game2048"].includes(res.state.type))v.text+="\n"+dictatorLine(dictatorWinLines);
    v.keyboard=[];
    if(res.winner&&!res.winner.isBot){
     await env.DB.prepare("INSERT INTO scores(chat_id,user_id,user_name,wins) VALUES(?,?,?,1) ON CONFLICT(chat_id,user_id) DO UPDATE SET wins=wins+1,user_name=excluded.user_name").bind(g.chat_id,String(res.winner.id),res.winner.name).run();
     for(const loser of res.state.players.filter(p=>String(p.id)!==String(res.winner.id)&&!p.isBot))
      await env.DB.prepare("INSERT INTO scores(chat_id,user_id,user_name,losses) VALUES(?,?,?,1) ON CONFLICT(chat_id,user_id) DO UPDATE SET losses=losses+1,user_name=excluded.user_name").bind(g.chat_id,String(loser.id),loser.name).run();
    } else if(res.winner?.isBot){
     for(const loser of res.state.players.filter(p=>!p.isBot))
      await env.DB.prepare("INSERT INTO scores(chat_id,user_id,user_name,losses) VALUES(?,?,?,1) ON CONFLICT(chat_id,user_id) DO UPDATE SET losses=losses+1,user_name=excluded.user_name").bind(g.chat_id,String(loser.id),loser.name).run();
    } else if(res.result==="draw"){
     for(const player of res.state.players.filter(p=>!p.isBot))
      await env.DB.prepare("INSERT INTO scores(chat_id,user_id,user_name,draws) VALUES(?,?,?,1) ON CONFLICT(chat_id,user_id) DO UPDATE SET draws=draws+1,user_name=excluded.user_name").bind(g.chat_id,String(player.id),player.name).run();
    } else if(res.result==="loss"&&res.loser&&!res.loser.isBot){
     await env.DB.prepare("INSERT INTO scores(chat_id,user_id,user_name,losses) VALUES(?,?,?,1) ON CONFLICT(chat_id,user_id) DO UPDATE SET losses=losses+1,user_name=excluded.user_name").bind(g.chat_id,String(res.loser.id),res.loser.name).run();
    }
   }
   await edit(env,q.message.chat.id,q.message.message_id,v);
  }catch(e){await answer(env,q.id,e.message||"حركة غير صالحة");}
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
 if(!m.chat||m.chat.type==="private"||!m.from||m.from.is_bot)return;
 await env.DB.prepare("INSERT INTO groups(chat_id,title) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET title=excluded.title").bind(String(m.chat.id),m.chat.title||"").run();
 let t=String(m.text||"").trim();if(t.startsWith("/"))t=t.slice(1);if(t.includes("@"))t=t.split("@")[0];t=normalizeArabic(t);if(isDictatorTrigger(t))return send(env,m.chat.id,dictatorReplies[Math.floor(Math.random()*dictatorReplies.length)],[],m.message_id);if(isCreatorTrigger(t))return send(env,m.chat.id,creatorReplies[Math.floor(Math.random()*creatorReplies.length)],[],m.message_id);if(isBotTrigger(t))return send(env,m.chat.id,dictatorLine(botReplies),[],m.message_id);if(isWarTrigger(t))return send(env,m.chat.id,dictatorLine(warReplies),[],m.message_id);if(isBragTrigger(t))return send(env,m.chat.id,dictatorLine(boastReplies),[],m.message_id);if(isChallengeTrigger(t))return send(env,m.chat.id,dictatorLine(challengeReplies),[],m.message_id);if(["العاب","الالعاب","games"].includes(t))return menu(env,m.chat.id);
 if(["ترتيب","الترتيب","leaderboard"].includes(t)){const rows=await env.DB.prepare("SELECT user_name,wins,losses,draws FROM scores WHERE chat_id=? ORDER BY wins DESC,losses ASC LIMIT 10").bind(String(m.chat.id)).all();const list=rows.results||[];const body=list.length?list.map((r,i)=>(i+1)+". "+r.user_name+" — 🏆 "+r.wins+" | خسائر "+r.losses+" | تعادل "+r.draws).join("\n"):"لا توجد نتائج مسجلة بعد.";return send(env,m.chat.id,"🏅 ترتيب اللاعبين\n"+body,[]);}
 const aliases={"شطرنج":"chess","الشطرنج":"chess","chess":"chess","xo":"xo","اكس او":"xo","اكس":"xo","اربعه علي التوالي":"connect4","اربعة على التوالي":"connect4","اربع كرات":"connect4","اربعة كرات":"connect4","اربعه":"connect4","اربعة":"connect4","كونكت فور":"connect4","connect four":"connect4","الداما":"checkers","داما":"checkers","checkers":"checkers","النقاط والمربعات":"dots","النقاط":"dots","dots":"dots","معركة السفن":"battleship","السفن":"battleship","حرب السفن":"battleship","battleship":"battleship","تخمين الكلمات":"word","الكلمات":"word","المشنقة":"word","شنقة":"word","hangman":"word","السلم والثعبان":"snakes","سلم وثعبان":"snakes","السلم والسعبان":"snakes","سلم وسعبان":"snakes","السلم":"snakes","snakes":"snakes","كاسحة الالغام":"mines","كاسحه الالغام":"mines","الغام":"mines","minesweeper":"mines","فك الشفرة":"mastermind","الشفرة":"mastermind","mastermind":"mastermind","الذاكرة":"memory","ذاكرة":"memory","memory":"memory","2048":"game2048","حجر ورقة مقص":"rps","حجر ورقه مقص":"rps","حجر مقص":"rps","rock paper scissors":"rps"};
 const gameType=Object.entries(aliases).find(([name])=>{const alias=normalizeArabic(name);return alias===t||alias.replace(/^ال/,"")===t;})?.[1];
 if(m.reply_to_message&&gameType)return invite(env,m,gameType);
}
export default {async fetch(req,env){
 if(req.method==="GET")return new Response("Dictator Games Bot is running.");
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 if(!env.BOT_TOKEN||!env.DB||!env.WEBHOOK_SECRET)return new Response("Missing required Worker configuration",{status:500});
 if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET)return new Response("Unauthorized",{status:401});
 let u;try{u=await req.json();}catch{return new Response("Bad JSON",{status:400});}
 try{if(u.callback_query)await callback(env,u.callback_query);else if(u.message)await message(env,u.message);}catch(e){console.error(e);}
 return new Response("ok");
}};