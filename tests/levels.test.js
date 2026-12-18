import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, matches } from '../src/engine.js';
import { levels } from '../src/levels.js';
import { blocked } from '../src/terrain.js';

// Winning playthroughs recorded against the regular engine. A string action
// uses the corresponding tool; a numeric pair swaps two row-major cells.
const replays = JSON.parse(readFileSync(new URL('./fixtures/expansion-replays.json', import.meta.url), 'utf8'));

test('all campaign layouts produce playable, stable starting boards', () => {
  assert.ok(levels.length >= 24);
  for (const [index, level] of levels.entries()) {
    assert.ok(Number.isInteger(level.moves) && level.moves > 0);
    assert.ok(Number.isInteger(level.target) && level.target > 0);
    const goals = level.collect ?? [];
    assert.equal(new Set(goals.map(goal => goal.color)).size, goals.length);
    for (const {color, target} of goals) {
      assert.ok(Number.isInteger(color) && color >= 0 && color < level.colors);
      assert.ok(Number.isInteger(target) && target > 0);
    }
    for (const [tool, count] of Object.entries(level.tools ?? {})) {
      assert.ok(['shuffle', 'bomb', 'hammer'].includes(tool));
      assert.ok(Number.isInteger(count) && count >= 0);
    }
    for (let seed = 0; seed < 32; seed++) {
      const game = new Game(level, seed * 2654435761);
      const where = `level ${index + 1}, seed ${seed}`;
      assert.ok(game.hint(), where);
      assert.deepEqual(matches(game.board, game.w, game.h), [], where);
      assert.ok(game.terrain.every((cell, i) => blocked(cell) === (game.board[i] === null)), where);
    }
  }
});

test('levels 13–24 can be won with their published moves and tools', () => {
  assert.deepEqual(replays.map(replay => replay.level), Array.from({length:12}, (_, i) => i + 13));
  for (const {level, seed, actions} of replays) {
    const definition = levels[level - 1];
    let game = new Game(definition, seed);
    for (const [step, [a, b]] of actions.entries()) {
      if (step === Math.floor(actions.length / 2)) game = new Game(definition, 0, game.snapshot());
      const result = typeof a === 'string' ? game.useTool(a, b) : game.move(a, b);
      assert.equal(result.accepted, true, `level ${level}, action ${step + 1}`);
    }
    assert.equal(game.status, 'won', `level ${level}`);
  }
});
