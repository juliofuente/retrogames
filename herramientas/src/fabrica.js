// Fábrica de cajas|#2b2a33
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // 4 cintas, de abajo arriba; las cajas van en zigzag. Al final de cada cinta un operario la sube a la siguiente:
  // el de la izquierda en las cintas 0 y 2 (pisos 0 y 1 de él), el de la derecha en las 1 y 3. Arriba, al camión.
  const N = 5, BY = [100, 78, 56, 34], XL = 46, XR = 154;
  const bx = (c, i) => { const t = i / (N - 1); return c % 2 === 0 ? XR - (XR - XL) * t : XL + (XR - XL) * t; };
  const needOf = (c) => c % 2 === 0 ? { side: 0, fl: c / 2 } : { side: 1, fl: (c - 1) / 2 };
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('FÁBRICA', 'FACTORY'), shell: '#495057', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '▲' }, { id: 'DL', side: 'l', label: '▼' }, { id: 'UR', side: 'r', label: '▲' }, { id: 'DR', side: 'r', label: '▼' }],
      keys(k) { return ({ ArrowUp: 'UL', ArrowDown: 'DL', w: 'UL', s: 'DL', ArrowRight: 'UR', ArrowLeft: 'DR' })[k]; },
      segs(S) {
        for (let c = 0; c < 4; c++) for (let i = 0; i < N; i++) S('b' + c + '_' + i, bx(c, i), BY[c] - 7, '📦', 10);
        for (let f = 0; f < 2; f++) { S('L' + f, 22, BY[f * 2] - 6, '👷', 16, { flip: true }); S('R' + f, 178, BY[f * 2 + 1] - 6, '👷', 16); }
        S('truck', 186, 18, '🚚', 16, { flip: true }); S('br', 100, 112, '💥', 10);
      },
      decor(V, hd) {
        BY.forEach((y) => { if (hd) V.rect(XL - 10, y, XR - XL + 20, 3, '#868e96', 1.5); else V.line(XL - 10, y + 1, XR + 10, y + 1, 1.2); });
        [0, 2].forEach((c) => { if (hd) V.rect(8, BY[c] + 2, 26, 3, '#ced4da'); else V.line(8, BY[c] + 3, 34, BY[c] + 3, 1); });
        [1, 3].forEach((c) => { if (hd) V.rect(166, BY[c] + 2, 26, 3, '#ced4da'); else V.line(166, BY[c] + 3, 192, BY[c] + 3, 1); });
        V.emoji('🏭', 186, 102, 14, hd ? 1 : 0.4);
      },
      scene(V) { V.ctx.fillStyle = V.grad('#dee2e6', '#adb5bd'); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.lp = 0; s.rp = 0; s.box = []; s.t = 0; s.gap = 1; s.brk = 0; },
      beat(g) { return Math.max(0.24, 0.52 - g.lv * 0.009); },
      goal(g) { return 6 + Math.min(14, Math.floor(g.lv * 0.45)); },
      tick(s, g) {
        s.t++; s.brk = 0;
        for (const b of s.box) {
          b.i++;
          if (b.i >= N) {
            const nd = needOf(b.c), at = nd.side ? s.rp : s.lp;
            if (at !== nd.fl) { b.dead = true; s.brk = 1; L.miss(s, g, ['br']); continue; }
            if (b.c === 3) { b.done = true; L.score(s, g, 1, 186, 24); } else { b.c++; b.i = 0; }
          }
        }
        s.box = s.box.filter((b) => !b.dead && !b.done);
        const max = Math.min(5, 1 + Math.floor(g.lv / 4)); s.gap--;
        if (s.gap <= 0 && s.box.length < max) {
          // una caja nueva no puede pedir a un operario dos pisos a la vez con otra
          const ev = (b, t) => { let c = b.c, i = b.i; for (let k = 0; k < t; k++) { i++; if (i >= N) { if (k === t - 1) return needOf(c); c++; i = 0; if (c > 3) return null; } } return null; };
          const nb = { c: 0, i: -1 }; let ok = !s.box.some((b) => b.c === 0 && b.i <= 1);
          for (let t = 1; t <= 4 * N + 2 && ok; t++) { const w = [[], []]; for (const b of s.box.concat([nb])) { const e = ev(b, t); if (e) w[e.side].push(e.fl); } if (new Set(w[0]).size > 1 || new Set(w[1]).size > 1) ok = false; }
          if (ok) { s.box.push({ c: 0, i: -1 }); s.gap = Math.max(2, 6 - Math.floor(g.lv / 6)) + Math.floor(Math.random() * 3); }
        }
      },
      afterMiss(s) { s.box = []; s.gap = 2; },
      press(s, g, id) { if (id === 'UL') s.lp = 1; if (id === 'DL') s.lp = 0; if (id === 'UR') s.rp = 1; if (id === 'DR') s.rp = 0; },
      lit(s) { const o = ['L' + s.lp, 'R' + s.rp]; for (const b of s.box) if (b.i >= 0) o.push('b' + b.c + '_' + b.i); if (s.t % 2) o.push('truck'); if (s.brk) o.push('br'); return o; },
      ai(s) {
        const nx = [[], []]; for (const b of s.box) nx[needOf(b.c).side].push({ d: N - 1 - b.i, fl: needOf(b.c).fl });
        for (const side of [0, 1]) { const e = nx[side].sort((a, b) => a.d - b.d)[0]; const at = side ? s.rp : s.lp; if (e && e.fl !== at) return side ? (e.fl ? 'UR' : 'DR') : (e.fl ? 'UL' : 'DL'); }
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no se caiga ni una caja', deco: ['📦', '👷', '🚚', '🏭', '⌚', '💥'], bg: ['#2b2a33', '#141318'],
    music: { mode: 'major', bpm: 124, wave: 'square', style: 'arcade', root: 61 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Box Factory', tag: 'Not a single box falls', help: 'Boxes ride up four conveyor belts in a zigzag. At the end of each belt a worker must lift the box to the next one: the one on the left for belts 1 and 3, the one on the right for belts 2 and 4, each with his own <b>▲ ▼</b> buttons. At the top the boxes go into the lorry. If nobody is there, the box falls. Three broken boxes and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '↑ ↓ left worker · → ← right worker.', dict: {} },
    /*TV*/ tvHelp: '↑ ↓ operario izquierdo · → ← el derecho.',
    id: 'fabrica', title: 'Fábrica de cajas', emoji: '📦', color: '#adb5bd', origin: 'Mario Bros. (Game & Watch, 1983)',
    help: 'Las cajas suben por cuatro cintas en zigzag. Al final de cada cinta un operario tiene que pasarla a la siguiente: el de la izquierda en las cintas 1 y 3 y el de la derecha en la 2 y la 4, cada uno con sus botones <b>▲ ▼</b>. Arriba, las cajas van al camión. Si no hay nadie, la caja se cae. Con tres cajas rotas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
