import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../public/action-games.js", import.meta.url), "utf8");

function loadGames() {
  const ctx = { scale() {} };
  const element = () => ({
    innerHTML: "", className: "", textContent: "", style: {},
    addEventListener() {}, setPointerCapture() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 480, height: 720 }; },
    getContext() { return ctx; }
  });
  const elements = new Map();
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }
  };
  const window = {};
  const sandbox = {
    window, document, console, performance: { now: () => 0 },
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}
  };
  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  return { games: window.DictatorActionGames, elements };
}

test("action-game launcher exposes all eight approved 2D games", () => {
  const { games } = loadGames();
  for (const name of ["badland", "hook", "cutrope", "geometry", "doodle", "paperio", "knifehit", "fruitslice"]) {
    assert.equal(games.supports(name), true, name);
  }
  assert.equal(games.supports("not-a-game"), false);
});

test("all eight 2D games initialize their canvas without runtime errors", () => {
  const { games, elements } = loadGames();
  for (const name of ["badland", "hook", "cutrope", "geometry", "doodle", "paperio", "knifehit", "fruitslice"]) {
    assert.doesNotThrow(() => games.start(name), name);
    assert.equal(elements.get("action-help").textContent.length > 0, true, name);
  }
  games.stop();
});
