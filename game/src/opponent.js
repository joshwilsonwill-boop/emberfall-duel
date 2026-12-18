// opponent.js - the Warden: telegraphed intent chosen from the board state.

import { SUIT_ORDER, counterOf } from './cards.js';

// Intent kinds: attack (damage in a suit), guard (shield plus heal),
// charge (next attack hits harder), drain (damage and heal).
export function chooseIntent(state) {
  const rng = state.rng;
  const suit = SUIT_ORDER[Math.floor(rng() * 4)];
  const round = state.round;
  const hurt = state.oppHp <= 12;
  const playerGuarded = state.shield >= 7;
  const roll = rng();

  if (hurt && roll < 0.45) {
    return { kind: 'guard', suit, amount: 6 + Math.floor(round / 2), label: 'GUARD' };
  }
  // Cap stored charge at +8: without this, a guarded player lets the
  // Warden charge every round and the next attack grows without bound.
  // Once capped it falls through to drain or attack instead.
  if (playerGuarded && roll < 0.4 && state.oppCharge < 8) {
    return { kind: 'charge', suit, amount: 4, label: 'CHARGE' };
  }
  if (roll < 0.18 && state.oppHp < state.oppMax) {
    return { kind: 'drain', suit, amount: 4 + Math.floor(round / 3), label: 'DRAIN' };
  }
  const base = 5 + Math.floor(round * 0.7) + Math.floor(rng() * 3);
  return { kind: 'attack', suit, amount: base + state.oppCharge, label: 'ATTACK' };
}

export function intentText(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `ATTACK ${intent.amount}`;
    case 'guard': return `GUARD +${intent.amount}`;
    case 'charge': return `CHARGE +${intent.amount}`;
    case 'drain': return `DRAIN ${intent.amount}`;
    default: return intent.label;
  }
}

export function intentHint(intent) {
  if (!intent) return '';
  const counter = counterOf(intent.suit);
  return `Counter with ${counter.toUpperCase()} for +3`;
}
