// Cocinero|#2b2420
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // 4 columnas; cada comida sube y baja de la sartén (h pasos arriba y h abajo): abajo tiene que estar la sartén
  const CX = [44, 80, 116, 152], FY = (j) => 90 - j * 14, FOOD = ['🍗', '🥩', '🐟', '🌭'];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('COCINERO', 'CHEF'), shell: '#e03131', cap: 30,
      segs(S) {
        const L0 = Arcade.lcd.L;
        CX.forEach((x, c) => {
          for (let j = 0; j <= 5; j++) S('f' + c + '_' + j, x, FY(j), FOOD[c], 11, { rot: j * 0.8 });
          S('p' + c, x, 104, '', 0, { draw(ctx, cx, cy, k, color, hd) { L0.icon(ctx, '🍳', cx, cy - 4 * k, 13 * k, color, hd, c < 2); L0.icon(ctx, '👨', cx + (c < 2 ? 10 : -10) * k, cy + 4 * k, 12 * k, color, hd, false); } });
          S('x' + c, x, 114, '🐭', 8);
        });
      },
      decor(V, hd) { if (hd) { V.rect(0, 116, 200, 4, '#adb5bd'); V.rect(0, 0, 200, 8, '#f1f3f5'); } else V.line(0, 116, 200, 116, 1); },
      scene(V) { V.ctx.fillStyle = V.grad('#fff3bf', '#ffe066'); V.ctx.fillRect(0, 0, 9999, 9999); for (let x = 0; x < 200; x += 20) V.rect(x, 0, 10, 120, 'rgba(255,255,255,.18)'); },
      init(s) { s.pos = 1; s.food = []; s.t = 0; s.gap = 1; s.lost = -1; },
      beat(g) { return Math.max(0.24, 0.52 - g.lv * 0.009); },
      goal(g) { return 14 + Math.min(26, Math.floor(g.lv * 0.8)); },
      tick(s, g) {
        s.t++; s.lost = -1;
        for (const f of s.food) {
          f.k = (f.k + 1) % (2 * f.h); const j = f.k <= f.h ? f.k : 2 * f.h - f.k;
          f.j = j; if (j === 0) { if (s.pos === f.c) L.score(s, g, 1); else { s.lost = f.c; L.miss(s, g, ['x' + f.c]); } }
        }
        const max = Math.min(4, 1 + Math.floor(g.lv / 3)); s.gap--;
        if (s.gap <= 0 && s.food.length < max) {
          // una comida nueva en una columna libre, con una altura que no caiga a la vez que otra en otra columna
          const free = [0, 1, 2, 3].filter((c) => !s.food.some((f) => f.c === c)).sort(() => Math.random() - 0.5);
          for (const c of free) {
            let placed = false;
            for (const h of [3, 4, 5].sort(() => Math.random() - 0.5)) {
              const nf = { c, h, k: 1, j: 1 }; let ok = true;
              for (let t = 1; t <= 60 && ok; t++) { const at = s.food.concat([nf]).filter((f) => (f.k + t) % (2 * f.h) === 0).map((f) => f.c); if (new Set(at).size > 1) ok = false; }
              if (ok) { s.food.push(nf); placed = true; break; }
            }
            if (placed) break;
          }
          s.gap = 5;
        }
      },
      afterMiss(s) { s.food = []; s.gap = 2; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 3) s.pos++; },
      lit(s) { const o = ['p' + s.pos]; for (const f of s.food) o.push('f' + f.c + '_' + f.j); if (s.lost >= 0) o.push('x' + s.lost); return o; },
      ai(s) {
        let best = null; for (const f of s.food) { const t = (2 * f.h - f.k) % (2 * f.h) || 2 * f.h; if (!best || t < best.t) best = { t, c: f.c }; }
        if (!best || best.c === s.pos) return null; return best.c < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no se caiga nada de la sartén', deco: ['🍳', '🍗', '🥩', '🐟', '⌚', '🌭'], bg: ['#2b2420', '#150f0c'],
    music: { mode: 'major', bpm: 128, wave: 'square', style: 'arcade', root: 63 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Chef', tag: 'Nothing falls off the pan', help: 'The chef flips food high in the air: a chicken leg, a steak, a fish and a sausage, each in its own column and to its own height. Move the frying pan with <b>◀</b> and <b>▶</b> to be under each one when it comes down, or the mouse runs off with it. Three dropped and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move the pan.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven la sartén.',
    id: 'cocinero', title: 'Cocinero', emoji: '🍳', color: '#ff8787', origin: 'Chef (Game & Watch, 1981)',
    help: 'El cocinero lanza la comida por los aires: un muslo, un filete, un pescado y una salchicha, cada uno por su columna y a su altura. Mueve la sartén con <b>◀</b> y <b>▶</b> para estar debajo de cada uno cuando baje, o se lo lleva el ratón. Con tres caídas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
