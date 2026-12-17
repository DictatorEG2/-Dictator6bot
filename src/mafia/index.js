import { routeUpdate } from "./telegram/router.js";
export { MafiaRoomCoordinator } from "./room/room-object.js";

export function mafiaEnvironment(env) {
  return {
    ...env,
    DB: undefined,
    ROOMS: env.MAFIA_ROOMS,
    TELEGRAM_BOT_TOKEN: env.BOT_TOKEN,
    TELEGRAM_WEBHOOK_SECRET: env.WEBHOOK_SECRET
  };
}

export async function dispatchMafiaUpdate(update, env) {
  return routeUpdate(update, mafiaEnvironment(env));
}
