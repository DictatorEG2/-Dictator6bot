const encoder = new TextEncoder();
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hex = bytes => [...new Uint8Array(bytes)].map(v => v.toString(16).padStart(2, "0")).join("");
async function hmac(key, value) {
  const imported = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", imported, value));
}
async function authenticate(initData, botToken) {
  if (!initData || !botToken) throw new Error("افتح اللعبة من داخل تيليجرام.");
  const params = new URLSearchParams(initData), hash = params.get("hash");
  if (!hash) throw new Error("بيانات تيليجرام غير مكتملة.");
  params.delete("hash");
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + "=" + v).join("\n");
  const secret = await hmac(encoder.encode("WebAppData"), encoder.encode(botToken));
  const expected = hex(await hmac(secret, encoder.encode(check)));
  if (expected.length !== hash.length || !crypto.subtle.timingSafeEqual) {
    if (expected !== hash) throw new Error("تعذر التحقق من جلسة تيليجرام.");
  } else {
    const a = encoder.encode(expected), b = encoder.encode(hash);
    let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    if (diff) throw new Error("تعذر التحقق من جلسة تيليجرام.");
  }
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) throw new Error("انتهت صلاحية الجلسة. أغلق اللعبة وافتحها مجددًا.");
  let user;
  try { user = JSON.parse(params.get("user") || "null"); } catch { throw new Error("تعذر قراءة حساب تيليجرام."); }
  if (!user?.id) throw new Error("لم يتم العثور على حساب تيليجرام.");
  return { id: String(user.id), name: [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "لاعب" };
}
async function schema(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS miniapp_games (id TEXT PRIMARY KEY, state_json TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'lobby', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
}
const ladders = { 3: 22, 8: 30, 20: 41, 28: 55, 36: 57, 50: 68, 71: 92, 80: 99 };
const snakes = { 27: 5, 40: 18, 54: 34, 66: 45, 89: 53, 95: 72, 99: 41 };
const uid = () => crypto.randomUUID().replaceAll("-", "").slice(0, 10);
const colors = ["#22c55e", "#ef4444", "#3b82f6", "#eab308"];
function view(state) {
  return { id: state.id, status: state.status, players: state.players, positions: state.positions, turn: state.turn, lastRoll: state.lastRoll, winner: state.winner, ladders, snakes };
}
async function loadGame(db, id) {
  const row = await db.prepare("SELECT state_json,status FROM miniapp_games WHERE id=?").bind(id).first();
  if (!row) throw new Error("الغرفة غير موجودة أو انتهت.");
  return { row, state: JSON.parse(row.state_json) };
}
async function saveGame(db, id, oldJson, state) {
  const result = await db.prepare("UPDATE miniapp_games SET state_json=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND state_json=?").bind(JSON.stringify(state), state.status, id, oldJson).run();
  if (!result.meta?.changes) throw new Error("سبقك لاعب بحركة؛ حدّث اللوحة وحاول مجددًا.");
}
export async function handleMiniAppRequest(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return null;
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await request.json();
    const user = await authenticate(body.initData, env.BOT_TOKEN);
    await schema(env.DB);
    if (url.pathname === "/api/session") return json({ user });
    if (url.pathname === "/api/games") {
      const id = uid();
      const state = { id, status: "lobby", hostId: user.id, players: [{ id: user.id, name: user.name, color: colors[0] }], positions: [0], turn: 0, lastRoll: null, winner: null };
      await env.DB.prepare("INSERT INTO miniapp_games(id,state_json,status) VALUES(?,?,?)").bind(id, JSON.stringify(state), "lobby").run();
      return json({ game: view(state) });
    }
    const match = url.pathname.match(/^\/api\/games\/([a-zA-Z0-9_-]+)(?:\/(join|start|roll))?$/);
    if (!match) return json({ error: "Not found" }, 404);
    const [, id, action] = match;
    const { row, state } = await loadGame(env.DB, id);
    if (!action) return json({ game: view(state) });
    if (action === "join") {
      if (state.status !== "lobby") throw new Error("بدأت المباراة بالفعل.");
      if (state.players.some(p => p.id === user.id)) return json({ game: view(state) });
      if (state.players.length >= 4) throw new Error("اكتمل عدد اللاعبين.");
      state.players.push({ id: user.id, name: user.name, color: colors[state.players.length] });
      state.positions.push(0);
    } else if (action === "start") {
      if (user.id !== state.hostId) throw new Error("صاحب الغرفة فقط يستطيع بدء المباراة.");
      if (state.status !== "lobby") throw new Error("المباراة بدأت بالفعل.");
      if (state.players.length < 2) throw new Error("ادعُ لاعبًا واحدًا على الأقل قبل البدء.");
      state.status = "active";
    } else if (action === "roll") {
      if (state.status !== "active") throw new Error("المباراة ليست قيد اللعب.");
      if (state.players[state.turn]?.id !== user.id) throw new Error("ليس دورك الآن.");
      const roll = crypto.getRandomValues(new Uint32Array(1))[0] % 6 + 1;
      const from = state.positions[state.turn], candidate = from + roll;
      let to = candidate <= 100 ? candidate : from, transition = null;
      if (candidate === 100) { to = 100; state.winner = user.id; state.status = "finished"; }
      else if (candidate > 100) to = from;
      else if (ladders[to]) { transition = { type: "ladder", from: to, to: ladders[to] }; to = ladders[to]; }
      else if (snakes[to]) { transition = { type: "snake", from: to, to: snakes[to] }; to = snakes[to]; }
      state.positions[state.turn] = to;
      state.lastRoll = { playerId: user.id, roll, from, to, transition, overshoot: candidate > 100 };
      if (state.status !== "finished") state.turn = (state.turn + 1) % state.players.length;
    }
    await saveGame(env.DB, id, row.state_json, state);
    return json({ game: view(state) });
  } catch (error) {
    return json({ error: error.message || "حدث خطأ غير متوقع." }, 400);
  }
}
