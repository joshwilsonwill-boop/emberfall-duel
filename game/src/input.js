// input.js - mouse and keyboard, translated into game actions.

import { BUTTONS, W, H, cardRect } from './render.js';

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function attachInput(canvas, getState, actions) {
  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height)
    };
  }

  function cardAt(p) {
    const state = getState();
    const now = performance.now();
    for (let i = state.hand.length - 1; i >= 0; i--) {
      if (inside(p, cardRect(state, i, now))) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', (event) => {
    const state = getState();
    if (state.phase !== 'playing') return;
    actions.hover(cardAt(toGame(event)));
  });

  canvas.addEventListener('click', (event) => {
    const state = getState();
    const p = toGame(event);
    if (state.phase === 'title') {
      if (inside(p, BUTTONS.start)) actions.start();
      return;
    }
    if (state.phase === 'won' || state.phase === 'lost') {
      if (inside(p, BUTTONS.again)) actions.start();
      return;
    }
    if (state.phase !== 'playing') return;
    if (inside(p, BUTTONS.endTurn)) { actions.endTurn(); return; }
    const i = cardAt(p);
    if (i >= 0) actions.playCard(i);
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    const key = event.key.toLowerCase();
    if (key === 'm') { actions.toggleMute(); return; }
    if (key === 'r') { actions.start(); return; }
    if (state.phase === 'title' || state.phase === 'won' || state.phase === 'lost') {
      if (key === 'enter' || key === ' ') { event.preventDefault(); actions.start(); }
      return;
    }
    if (state.phase !== 'playing') return;
    if (key >= '1' && key <= '7') {
      const i = Number(key) - 1;
      if (i < state.hand.length) actions.playCard(i);
    } else if (key === 'arrowleft' || key === 'arrowright') {
      event.preventDefault();
      const dir = key === 'arrowleft' ? -1 : 1;
      const cur = state.selected >= 0 ? state.selected : 0;
      actions.select((cur + dir + state.hand.length) % state.hand.length);
    } else if (key === 'enter') {
      if (state.selected >= 0) actions.playCard(state.selected);
    } else if (key === ' ' || key === 'e') {
      event.preventDefault();
      actions.endTurn();
    }
  });
}
