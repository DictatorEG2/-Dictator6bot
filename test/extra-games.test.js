import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../public/extra-games.js", import.meta.url), "utf8");

function element() {
  return {
    innerHTML: "", className: "", textContent: "", disabled: false, style: {},
    children: [], classList: { add() {}, remove() {}, toggle() {} },
    append(...items) { this.children.push(...items); },
    setAttribute() {}, querySelectorAll() { return []; }
  };
}
function loadGames() {
  const elements = new Map();
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    createElement() { return element(); }
  };
  const window = {};
  const context = {
    window, document, console,
    setTimeout: () => 1, clearTimeout() {},
    setInterval: () => 1, clearInterval() {}
  };
  vm.runInNewContext(source, context, { timeout: 1000 });
  return { games: window.DictatorExtraGames, elements };
}

test("extra game launcher exposes every approved local game", () => {
  const { games } = loadGames();
  for (const name of ["chess", "checkers", "domino", "uno", "tug", "quiz"]) {
    assert.equal(games.supports(name), true, name);
  }
  assert.equal(games.supports("not-a-game"), false);
});

test("all extra games initialize a board without runtime errors", () => {
  const { games, elements } = loadGames();
  for (const name of ["chess", "checkers", "domino", "uno", "tug", "quiz"]) {
    assert.doesNotThrow(() => games.start(name), name);
    assert.ok(elements.get("arcade-board").className.includes("board"), name);
  }
  games.stop();
});
