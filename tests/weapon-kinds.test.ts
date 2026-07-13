import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { weaponKindForPaddleId } from '../src/shared/weaponKinds.ts';

describe('weaponKindForPaddleId', () => {
  it('maps shop paddles to distinct strike families', () => {
    assert.equal(weaponKindForPaddleId('classic'), 'sword');
    assert.equal(weaponKindForPaddleId('inferno'), 'axe');
    assert.equal(weaponKindForPaddleId('matrix'), 'hammer');
    assert.equal(weaponKindForPaddleId('royal'), 'staff');
    assert.equal(weaponKindForPaddleId('aegis'), 'shield');
    assert.equal(weaponKindForPaddleId('twin'), 'daggers');
    assert.equal(weaponKindForPaddleId('scythe'), 'scythe');
    assert.equal(weaponKindForPaddleId('lance'), 'lance');
    assert.equal(weaponKindForPaddleId('gold'), 'greatsword');
    assert.equal(weaponKindForPaddleId('neon'), 'rapier');
  });

  it('maps daily exclusives to the same families as atlas WEAPON_SKINS', () => {
    assert.equal(weaponKindForPaddleId('daily.exclusive.ledgerblade'), 'greatsword');
    assert.equal(weaponKindForPaddleId('daily.exclusive.bailiff'), 'staff');
    assert.equal(weaponKindForPaddleId('daily.exclusive.gavel'), 'daggers');
    assert.equal(weaponKindForPaddleId('daily.exclusive.debtor'), 'scythe');
    assert.equal(weaponKindForPaddleId('daily.exclusive.penitent'), 'axe');
    assert.equal(weaponKindForPaddleId('daily.exclusive.foreclosure'), 'hammer');
    assert.equal(weaponKindForPaddleId('daily.exclusive.notice'), 'lance');
    assert.equal(weaponKindForPaddleId('daily.exclusive.summons'), 'rapier');
    assert.equal(weaponKindForPaddleId('daily.exclusive.seizure'), 'scythe');
    assert.equal(weaponKindForPaddleId('daily.exclusive.receivership'), 'hammer');
    // Legacy prefix still resolves.
    assert.equal(weaponKindForPaddleId('daily.ledgerblade'), 'greatsword');
  });
});
