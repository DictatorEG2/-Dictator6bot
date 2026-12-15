export const DIRECTIONS = Object.freeze(["left","center","right","upper-left","upper-right"]);
export function resolvePenalty(shot, dive) {
  if (!DIRECTIONS.includes(shot) || !DIRECTIONS.includes(dive)) throw new TypeError("Invalid penalty direction");
  return Object.freeze({ goal: shot !== dive, shot, dive });
}
export function nextShooter(current) { return current === 1 ? 2 : 1; }
export function isWinner(score, target = 3) { return score >= target; }
