import {doctorResults} from "./doctor-game.js";
// Inline search: public Wikimedia sources and owner-curated Telegram media.
const json=async url=>{const r=await fetch(url,{headers:{"User-Agent":"Dictator6bot/1.0 (Telegram inline search)"}});if(!r.ok)throw Error("Search unavailable");return r.json();};
const escapeHtml=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const id=s=>String(s).slice(0,64);
const endpoint=(base,params)=>base+"?"+new URLSearchParams(params);
const kinds={p:"photo",pic:"photo",img:"photo","صور":"photo",s:"sticker",sticker:"sticker","ملصق":"sticker",g:"gif",gif:"gif",w:"wiki",wiki:"wiki","ويكيبيديا":"wiki",a:"sound",sound:"sound","صوت":"sound"};
const help="🔎 بحث الديكتاتور\np كلمة — صور\ns كلمة — ملصقات\ng كلمة — GIF\nw كلمة — ويكيبيديا\na كلمة — مؤثرات صوتية\ngame — الألعاب";
export function parseInline(raw){
 const q=String(raw||"").trim(); if(!q||q==="help"||q==="game")return {kind:q==="game"?"game":"help",term:""};
 const [first,...rest]=q.split(/\s+/);const kind=kinds[first.toLowerCase()];
 return kind?{kind,term:rest.join(" ").slice(0,150)}:{kind:"photo",term:q.slice(0,150)};
}
async function schema(env){await env.DB.prepare("CREATE TABLE IF NOT EXISTS inline_media (id TEXT PRIMARY KEY, kind TEXT NOT NULL, file_id TEXT NOT NULL, keywords TEXT NOT NULL)").run();}
export async function indexMedia(env,m){
 if(m.chat?.type!=="private")return false;
 const media=m.sticker||m.audio||m.animation;if(!media)return false;
 const kind=m.sticker?"sticker":m.animation?"gif":"sound";
 const keywords=String(m.caption||media.emoji||media.file_name||kind).slice(0,300);
 await schema(env);await env.DB.prepare("INSERT OR REPLACE INTO inline_media(id,kind,file_id,keywords) VALUES(?,?,?,?)").bind(media.file_unique_id,kind,media.file_id,keywords).run();
 await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:m.chat.id,text:"تم فهرسة الملف للبحث: "+keywords})});return true;
}
export async function inlineResults(env,q){
 if(/^(doctor\s*game|دكتور\s*جيم|game)(\s|$)/i.test(String(q.query||"").trim()))return {results:doctorResults(q),cache_time:5,is_personal:true};
 const {kind,term}=parseInline(q.query);let results=[],next="";
 const offset=Math.min(200,Math.max(0,Number(q.offset)||0));
 if(kind==="help"||kind==="game"||!term){
 results=kind==="game"?doctorResults({...q,query:"game"}):[
 ...[["p","🖼 الصور"],["s","🎭 الملصقات"],["g","🎞 GIF"],["w","📚 ويكيبيديا"],["a","🔊 المؤثرات الصوتية"],["game","🎮 Doctor Game"]].map(([prefix,title])=>({type:"article",id:"menu_"+prefix,title,description:"اضغط لإرسال طريقة البحث",input_message_content:{message_text:prefix==="game"?"اكتب @Dictator6bot game لاختيار لعبة.":"للبحث اكتب @Dictator6bot "+prefix+" ثم كلمة البحث."}})),
 {type:"article",id:"help",title:"دليل البحث",input_message_content:{message_text:help}}
 ];
 }else if(kind==="wiki"){
 const lang=/[\u0600-\u06ff]/.test(term)?"ar":"en";
 const data=await json(endpoint("https://"+lang+".wikipedia.org/w/api.php",{action:"query",generator:"search",gsrsearch:term,gsrlimit:"20",gsroffset:String(offset),prop:"extracts|info",exintro:"1",explaintext:"1",exsentences:"3",inprop:"url",format:"json",origin:"*"}));
 const pages=Object.values(data.query?.pages||{}).sort((a,b)=>a.index-b.index);
 results=pages.map(p=>({type:"article",id:id("w"+p.pageid),title:p.title,description:(p.extract||"").slice(0,180),input_message_content:{message_text:p.title+"\n"+(p.extract||"").slice(0,1800)+"\n"+p.fullurl}}));
 if(data.continue)next=String(data.continue.gsroffset);
 }else if(kind==="photo"||kind==="gif"){
 const ext=kind==="gif"?"filetype:bitmap filemime:image/gif":"filetype:bitmap -filemime:image/gif";
 const data=await json(endpoint("https://commons.wikimedia.org/w/api.php",{action:"query",generator:"search",gsrsearch:term+" "+ext,gsrnamespace:"6",gsrlimit:"20",gsroffset:String(offset),prop:"imageinfo",iiprop:"url|mime",iiurlwidth:"640",format:"json",origin:"*"}));
 for(const p of Object.values(data.query?.pages||{}).sort((a,b)=>a.index-b.index)){
 const info=p.imageinfo?.[0];if(!info?.url)continue;
 if(kind==="gif"&&info.mime==="image/gif")results.push({type:"gif",id:id("g"+p.pageid),gif_url:info.url,thumbnail_url:info.thumburl||info.url});
 else if(kind==="photo"&&["image/jpeg","image/png"].includes(info.mime))results.push({type:"photo",id:id("p"+p.pageid),photo_url:info.thumburl||info.url,thumbnail_url:info.thumburl||info.url});
 }
 if(data.continue)next=String(data.continue.gsroffset);
 }else{
 await schema(env);const rows=await env.DB.prepare("SELECT id,file_id,keywords FROM inline_media WHERE kind=? AND keywords LIKE ? ORDER BY id LIMIT 20 OFFSET ?").bind(kind,"%"+term+"%",offset).all();
 results=(rows.results||[]).map(r=>({type:kind==="sound"?"audio":"sticker",id:id(r.id),[kind==="sound"?"audio_file_id":"sticker_file_id"]:r.file_id}));
 if(results.length===20)next=String(offset+20);
 }
 return {results,cache_time:30,is_personal:true,next_offset:next};
}
export async function handleInline(env,q){
 let payload;try{payload=await inlineResults(env,q);}catch(e){console.error("inline search",e);payload={results:[],cache_time:5};}
 await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/answerInlineQuery",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({inline_query_id:q.id,...payload})});
}
