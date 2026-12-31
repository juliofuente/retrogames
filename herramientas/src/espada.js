// La espada del héroe|#1c2b1f
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // el héroe, en medio de la mazmorra; los monstruos llegan por 4 sitios (0 arriba izq · 1 abajo izq · 2 arriba der · 3 abajo der)
  // en 3 pasos. Cuando uno está al lado (paso 2) hay que darle con la espada antes del siguiente paso.
  const LY = [56, 92], XL = [24, 48, 72], XR = [176, 152, 128], FOES = ['👹', '💀', '🦇', '👺'];
  const lane = (n) => ({ side: n >> 1, row: n % 2 });
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('LA ESPADA', 'THE SWORD'), shell: '#2b8a3e', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '▲' }, { id: 'DL', side: 'l', label: '▼' }, { id: 'UR', side: 'r', label: '▲' }, { id: 'DR', side: 'r', label: '▼' }],
      keys(k, s) { const side = s.face; return ({ ArrowUp: side ? 'UR' : 'UL', ArrowDown: side ? 'DR' : 'DL', ArrowLeft: 'UL', ArrowRight: 'UR', a: 'DL', d: 'DR' })[k]; },
      segs(S) {
        for (let n = 0; n < 4; n++) { const { side, row } = lane(n), xs = side ? XR : XL; xs.forEach((x, j) => S('e' + n + '_' + j, x, LY[row], FOES[n], 14, { flip: side === 1 })); S('s' + n, side ? 114 : 86, LY[row], '🗡️', 13, { rot: side ? Math.PI * 0.75 : -Math.PI * 0.25 }); S('k' + n, xs[2], LY[row] - 12, '💥', 10); }
        S('h0', 100, 76, '🧝', 26, { flip: false }); S('h1', 100, 76, '🧝', 26, { flip: true }); S('hit', 100, 50, '💔', 10);
        S('key', 100, 18, '🗝️', 10);
      },
      decor(V, hd) {
        if (hd) { V.rect(0, 108, 200, 12, '#5c4033'); V.rect(0, 0, 200, 8, '#3b2a20'); V.emoji('🔥', 12, 22, 10); V.emoji('🔥', 188, 22, 10); V.emoji('🚪', 100, 18, 14, 0.6); }
        else { V.line(0, 108, 200, 108, 1.2); V.line(0, 8, 200, 8, 1); V.emoji('🔥', 12, 22, 9, 0.4); V.emoji('🔥', 188, 22, 9, 0.4); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#2f3b2f', '#121a12'); V.ctx.fillRect(0, 0, 9999, 9999); for (let x = 0; x < 200; x += 25) V.rect(x, 8, 1, 100, 'rgba(255,255,255,.05)'); },
      init(s) { s.face = 0; s.foes = []; s.t = 0; s.gap = 1; s.swing = -1; s.kill = -1; s.keys = 0; },
      beat(g) { return Math.max(0.26, 0.56 - g.lv * 0.009); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++; s.swing = -1; s.kill = -1;
        for (const f of s.foes) { if (f.j === 2) { f.dead = true; L.miss(s, g, ['hit', 'e' + f.n + '_2']); continue; } f.j++; }
        s.foes = s.foes.filter((f) => !f.dead);
        const max = Math.min(4, 1 + Math.floor(g.lv / 4)); s.gap--;
        if (s.gap <= 0 && s.foes.length < max) {
          const free = [0, 1, 2, 3].filter((n) => !s.foes.some((f) => f.n === n));
          // que no lleguen dos a la vez: siempre da tiempo a dar a uno y luego a otro
          const n = free[Math.floor(Math.random() * free.length)];
          if (n != null && !s.foes.some((f) => f.j === 0)) { s.foes.push({ n, j: 0 }); s.gap = Math.max(1, 4 - Math.floor(g.lv / 8)) + Math.floor(Math.random() * 3); }
        }
      },
      afterMiss(s) { s.foes = []; s.gap = 2; },
      press(s, g, id) {
        const n = { UL: 0, DL: 1, UR: 2, DR: 3 }[id]; s.face = n >> 1; s.swing = n;
        const f = s.foes.find((x) => x.n === n && x.j === 2);
        if (f) { s.foes = s.foes.filter((x) => x !== f); s.kill = n; L.score(s, g, 1); if (++s.keys % 10 === 0) L.beep('big'); }
      },
      lit(s) { const o = ['h' + s.face]; for (const f of s.foes) o.push('e' + f.n + '_' + f.j); if (s.swing >= 0) o.push('s' + s.swing); if (s.kill >= 0) o.push('k' + s.kill); if (s.keys % 10 >= 7) o.push('key'); return o; },
      ai(s) { const f = s.foes.find((x) => x.j === 2); return f ? ['UL', 'DL', 'UR', 'DR'][f.n] : null; },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no te alcance ningún monstruo', deco: ['🗡️', '🧝', '👹', '💀', '⌚', '🗝️'], bg: ['#1c2b1f', '#0c140d'],
    music: { mode: 'minor', bpm: 124, wave: 'square', style: 'arcade', root: 57 }, voice: { wave: 'square', mul: 1, echo: 0.2 },
    /*EN*/ en: { title: 'Hero\'s Sword', tag: 'No monster reaches you', help: 'The hero stands in the middle of the dungeon and monsters come at him from four sides: high and low, left and right. When one is right next to him, swing the sword towards it with the button of that side (<b>▲ ▼</b> on the left or on the right) before it attacks. Swinging too early hits nothing. Three hits and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '← → face a side · ↑ ↓ high or low.', dict: {} },
    /*TV*/ tvHelp: '← → elige el lado · ↑ ↓ arriba o abajo.',
    id: 'espada', title: 'La espada del héroe', emoji: '🗡️', color: '#51cf66', origin: 'Zelda (Game & Watch, 1989)',
    help: 'El héroe está en medio de la mazmorra y los monstruos le llegan por cuatro sitios: arriba y abajo, por la izquierda y por la derecha. Cuando uno está justo al lado, da con la espada hacia él con el botón de ese sitio (<b>▲ ▼</b> a la izquierda o a la derecha) antes de que ataque. Si das antes de tiempo no le aciertas. Con tres golpes se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
