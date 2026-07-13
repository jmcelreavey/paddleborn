import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BALL_LORE,
  ballLore,
  courtLore,
  CREATURE_LORE,
  creatureLore,
  isGenericBallLore,
  isGenericCourtLore,
  isGenericPaddleLore,
  paddleLore,
  POWERUP_LORE,
  powerupLore,
} from '../src/shared/catalogLore.ts';
import { BALL_SKINS, COURT_SKINS, PADDLE_SKINS } from '../src/shared/items.ts';
import type { CreatureType, PowerUpType } from '../src/shared/types.ts';

const POWERUP_TYPES: PowerUpType[] = ['grow', 'multiball', 'slowmo', 'shield', 'heart'];
const CREATURE_TYPES: CreatureType[] = ['ghost', 'demon', 'fairy', 'blob'];

test('every shop ball has unique non-generic lore', () => {
  const ids = Object.keys(BALL_SKINS);
  const descriptions = ids.map((id) => ballLore(id));
  assert.equal(descriptions.length, ids.length);
  assert.equal(new Set(descriptions).size, ids.length);
  for (const id of ids) {
    assert.ok(BALL_LORE[id], `missing lore for ball ${id}`);
    assert.ok(!isGenericBallLore(ballLore(id)), `generic lore for ball ${id}`);
  }
});

test('every shop paddle has unique non-generic lore', () => {
  const ids = Object.keys(PADDLE_SKINS);
  const descriptions = ids.map((id) => paddleLore(id));
  assert.equal(descriptions.length, ids.length);
  assert.equal(new Set(descriptions).size, ids.length);
  for (const id of ids) {
    assert.ok(!isGenericPaddleLore(paddleLore(id)), `generic lore for paddle ${id}`);
  }
});

test('every shop court has unique non-generic lore', () => {
  const ids = Object.keys(COURT_SKINS);
  const descriptions = ids.map((id) => courtLore(id));
  assert.equal(descriptions.length, ids.length);
  assert.equal(new Set(descriptions).size, ids.length);
  for (const id of ids) {
    assert.ok(!isGenericCourtLore(courtLore(id)), `generic lore for court ${id}`);
  }
});

test('run powerup orbs have unique mechanical lore', () => {
  const descriptions = POWERUP_TYPES.map((type) => powerupLore(type));
  assert.equal(new Set(descriptions).size, POWERUP_TYPES.length);
  for (const type of POWERUP_TYPES) {
    assert.ok(POWERUP_LORE[type].length > 20, `powerup lore too short for ${type}`);
  }
});

test('run creature orbs have unique mechanical lore', () => {
  const descriptions = CREATURE_TYPES.map((type) => creatureLore(type));
  assert.equal(new Set(descriptions).size, CREATURE_TYPES.length);
  for (const type of CREATURE_TYPES) {
    assert.ok(CREATURE_LORE[type].length > 20, `creature lore too short for ${type}`);
  }
});
