// Paracaídas|#2a3550
// @lcd
(function () {
  const L = Arcade.lcd.L;
  const BOAT = [62, 106, 150];
  // las tres columnas de paracaidistas: del helicóptero a la barca, cada una con sus pasos (la más lejana, más larga)
  const COL = [L.arc(150, 24, 62, 92, 20, 7), L.arc(160, 26, 106, 92, 22, 6), L.arc(172, 28, 150, 92, 26, 5)].map((p) => p.slice(1));
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('PARACAÍDAS', 'PARACHUTES'), shell: '#2f5d9e', cap: 30,
      segs(S) {
        COL.forEach((p, n) => p.forEach(([x, y], i) => S('c' + n + '_' + i, x, y, '🪂', 14)));
        BOAT.forEach((x, n) => { S('b' + n, x, 104, '🚣', 18); S('w' + n, x + 4, 112, '🦈', 10); });
      },
      decor(V, hd) {
        if (hd) { V.emoji('🚁', 176, 14, 22); V.emoji('🌴', 18, 72, 34); V.rect(0, 108, 200, 12, '#1971c2'); }
        else { V.emoji('🚁', 176, 14, 20, 0.55); V.emoji('🌴', 18, 72, 32, 0.4); for (let x = 0; x < 200; x += 14) V.line(x, 110, x + 7, 110, 1); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#74c0fc', '#d0ebff', 0, 108); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('☀️', 30, 18, 14); },
      init(s) { s.para = []; s.pos = 1; s.t = 0; s.gap = 1; },
      beat(g) { return Math.max(0.22, 0.52 - g.lv * 0.01); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++;
        for (const p of s.para) { if (p.hold > 0) { p.hold--; continue; } p.i++; if (p.i >= COL[p.c].length) { if (p.c === s.pos) { p.done = true; L.score(s, g, 1, BOAT[p.c], 96); } else { p.dead = true; L.miss(s, g, ['w' + p.c]); } } }
        s.para = s.para.filter((p) => !p.done && !p.dead);
        const max = Math.min(5, 1 + Math.floor(g.lv / 4)); s.gap--;
        if (s.gap <= 0 && s.para.length < max) {
          // que dos no lleguen abajo a la vez a barcas distintas: así siempre se pueden coger todos
          const c = Math.floor(Math.random() * 3), hold = Math.random() < 0.15 + g.lv * 0.005 ? 1 : 0, arr = COL[c].length + hold;
          const ok = s.para.every((p) => { const d = Math.abs(COL[p.c].length - p.i + p.hold - arr); return p.c === c ? d >= 1 : d >= Math.abs(p.c - c); });
          if (ok) { s.para.push({ c, i: 0, hold }); s.gap = Math.max(2, 6 - Math.floor(g.lv / 6)) + Math.floor(Math.random() * 3); }
        }
      },
      afterMiss(s) { s.para = []; s.gap = 2; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 2) s.pos++; },
      lit(s) { const o = ['b' + s.pos]; for (const p of s.para) o.push('c' + p.c + '_' + p.i); return o; },
      ai(s) {
        let best = null; for (const p of s.para) { const d = COL[p.c].length - p.i + p.hold; if (!best || d < best.d) best = { d, c: p.c }; }
        if (!best || best.c === s.pos) return null; return best.c < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que nadie caiga al agua', deco: ['🪂', '🚁', '🚣', '🦈', '⌚', '🌴'], bg: ['#2a3550', '#141a2a'],
    music: { mode: 'major', bpm: 118, wave: 'square', style: 'arcade', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Parachutes', tag: 'Nobody falls into the water', help: 'Parachutists jump from the helicopter and drift down in three lines. Row the boat with <b>◀</b> and <b>▶</b> to be under each one when it reaches the water, or the shark gets a snack. Some get caught in the palm tree for a moment. Three misses and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ row the boat.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven la barca.',
    id: 'paracaidas', title: 'Paracaídas', emoji: '🪂', color: '#4dabf7', origin: 'Parachute (Game & Watch, 1981)',
    help: 'Los paracaidistas saltan del helicóptero y bajan por tres caminos. Mueve la barca con <b>◀</b> y <b>▶</b> para estar debajo de cada uno cuando llegue al agua, o el tiburón se lo lleva. Alguno se queda un momento enganchado en la palmera. Con tres fallos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
