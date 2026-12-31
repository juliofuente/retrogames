// Banderas|#1f2a44
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // memoria: el abanderado levanta banderas (0 arriba izq · 1 abajo izq · 2 arriba der · 3 abajo der) y hay que repetirlas
  const FL = [[62, 36], [62, 76], [138, 36], [138, 76]], IDS = ['UL', 'DL', 'UR', 'DR'];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('BANDERAS', 'FLAGMAN'), shell: '#1c7ed6', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '1' }, { id: 'DL', side: 'l', label: '2' }, { id: 'UR', side: 'r', label: '3' }, { id: 'DR', side: 'r', label: '4' }],
      keys(k) { return ({ 1: 'UL', 2: 'DL', 3: 'UR', 4: 'DR', ArrowUp: 'UL', ArrowLeft: 'DL', ArrowRight: 'UR', ArrowDown: 'DR' })[k]; },
      segs(S) {
        FL.forEach(([x, y], n) => { S('f' + n, x, y, '🚩', 18, { flip: n < 2 }); S('n' + n, x + (n < 2 ? -18 : 18), y, ['1️⃣', '2️⃣', '3️⃣', '4️⃣'][n], 9); });
        S('man', 100, 64, '🧍', 30); S('ok', 100, 24, '😄', 12); S('bad', 100, 24, '😣', 12); S('you', 100, 104, '👆', 10);
      },
      decor(V, hd) { if (hd) V.rect(0, 112, 200, 8, '#2f9e44'); else V.line(0, 112, 200, 112, 1); },
      scene(V) { V.ctx.fillStyle = V.grad('#d0ebff', '#a5d8ff'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('🏟️', 100, 100, 16, 0.5); },
      init(s, g) { s.seq = []; s.len = 2 + Math.min(4, Math.floor(g.lv / 8)); s.ph = 'pause'; s.k = 0; s.t = 0; s.lit = -1; s.mood = null; s.wait = 2; for (let i = 0; i < 40; i++) s.seq.push(Math.floor(Math.random() * 4)); },
      beat(g) { return Math.max(0.22, 0.46 - g.lv * 0.007); },
      goal(g) { return 4 + Math.min(8, Math.floor(g.lv / 5)); },
      tick(s, g) {
        s.t++; s.lit = -1;
        if (s.ph === 'pause') { if (--s.wait <= 0) { s.ph = 'show'; s.k = 0; s.on = true; s.mood = null; } return; }
        if (s.ph === 'show') {   // un paso con la bandera arriba y otro con todo abajo
          if (s.on) { s.lit = s.seq[s.k]; L.beep('ok'); } else { s.k++; if (s.k >= s.len) { s.ph = 'input'; s.k = 0; s.idle = 0; } }
          s.on = !s.on; return;
        }
        if (s.ph === 'input' && ++s.idle > 10 + s.len * 2) { s.mood = 'bad'; L.miss(s, g, ['bad']); }   // si tardas demasiado
      },
      afterMiss(s) { s.ph = 'pause'; s.wait = 2; s.k = 0; s.mood = null; },
      press(s, g, id) {
        if (s.ph !== 'input') return;
        const n = IDS.indexOf(id); s.lit = n; s.idle = 0;
        if (n !== s.seq[s.k]) { s.mood = 'bad'; L.miss(s, g, ['f' + s.seq[s.k], 'bad']); return; }
        s.k++;
        if (s.k >= s.len) { s.mood = 'ok'; L.score(s, g, 1); s.len++; s.ph = 'pause'; s.wait = 3; }
      },
      lit(s) { const o = ['man']; if (s.lit >= 0) o.push('f' + s.lit, 'n' + s.lit); if (s.mood) o.push(s.mood); if (s.ph === 'input') o.push('you'); return o; },
      ai(s) { if (s.ph !== 'input') return null; if (s.aiT == null || s.aiT !== s.t) { s.aiT = s.t; return IDS[s.seq[s.k]]; } return null; },
    }),
    /*THEME*/ home: 'index.html', tag: 'Repite las banderas sin fallar', deco: ['🚩', '🧍', '1️⃣', '4️⃣', '⌚', '😄'], bg: ['#1f2a44', '#0e1424'],
    music: { mode: 'major', bpm: 120, wave: 'square', style: 'arcade', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Flagman', tag: 'Repeat the flags without a mistake', help: 'The flagman raises his flags one after another. Watch and then repeat the order with the buttons <b>1 2 3 4</b> (or the number keys). Every time you get it right the sequence grows by one. A wrong flag, or waiting too long, is a miss. Three misses and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'Arrows: ↑ 1 · ← 2 · → 3 · ↓ 4.', dict: {} },
    /*TV*/ tvHelp: 'Flechas: ↑ 1 · ← 2 · → 3 · ↓ 4.',
    id: 'bandera', title: 'Banderas', emoji: '🚩', color: '#4dabf7', origin: 'Flagman (Game & Watch, 1980)',
    help: 'El abanderado levanta sus banderas una tras otra. Fíjate y repite el orden con los botones <b>1 2 3 4</b> (o las teclas de los números). Cada vez que aciertas, la serie crece una más. Una bandera equivocada, o tardar demasiado, es un fallo. Con tres fallos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
