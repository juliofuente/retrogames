// Botes salvavidas|#0b2a3c
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // del barco en llamas saltan náufragos por 3 columnas (5 pasos). La barca (posiciones 0-2 bajo las columnas y 3 en el
  // muelle) los recoge y los lleva al muelle: caben 2. Si cae uno al agua sin barca, o con la barca llena, es un fallo.
  const CX = [50, 90, 130], JY = [24, 40, 56, 72, 86], BX = [50, 90, 130, 178];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('BOTES', 'LIFEBOAT'), shell: '#0b7285', cap: 30,
      segs(S) {
        CX.forEach((x, c) => { JY.forEach((y, j) => S('j' + c + '_' + j, x + (j % 2 ? 3 : -3), y, '🙋', 11)); S('x' + c, x, 112, '💦', 10); });
        BX.forEach((x, i) => S('b' + i, x, 100, '🚣', 20));
        for (let n = 1; n <= 2; n++) BX.forEach((x, i) => S('n' + i + '_' + n, x - 14 + n * 9, 92, '🧍', 8));
        S('ok', 178, 76, '✔️', 9);
      },
      decor(V, hd) {
        if (hd) { V.emoji('🚢', 22, 30, 26); V.emoji('🔥', 16, 14, 12); V.rect(160, 104, 40, 16, '#8d5a3b'); V.rect(0, 108, 160, 12, '#1971c2'); }
        else { V.emoji('🚢', 22, 30, 24, 0.5); V.emoji('🔥', 16, 14, 11, 0.4); V.line(160, 106, 200, 106, 1.2); for (let x = 0; x < 160; x += 12) V.line(x, 110, x + 6, 110, 1); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#ffa94d', '#ffe8cc', 0, 108); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.pos = 1; s.jm = []; s.n = 0; s.t = 0; s.gap = 1; s.lost = -1; s.ok = 0; },
      beat(g) { return Math.max(0.24, 0.52 - g.lv * 0.009); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++; s.lost = -1; s.ok = 0;
        for (const p of s.jm) { p.j++; if (p.j >= JY.length) { p.done = true; if (s.pos === p.c && s.n < 2) { s.n++; L.beep('ok'); } else { s.lost = p.c; L.miss(s, g, ['x' + p.c]); } } }
        s.jm = s.jm.filter((p) => !p.done);
        const max = Math.min(4, 1 + Math.floor(g.lv / 4)); s.gap--;
        // nunca dos a la vez, y con hueco para ir al muelle a dejarlos
        if (s.gap <= 0 && s.jm.length < max) { const c = Math.floor(Math.random() * 3); if (!s.jm.some((p) => p.j <= 1)) { s.jm.push({ c, j: 0 }); s.gap = Math.max(2, 5 - Math.floor(g.lv / 8)) + Math.floor(Math.random() * 3) + (s.t % 7 === 0 ? 3 : 0); } }
      },
      afterMiss(s) { s.jm = []; s.n = 0; s.gap = 2; },
      press(s, g, id) {
        if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 3) s.pos++;
        if (s.pos === 3 && s.n) { L.score(s, g, s.n * 2, 178, 80); s.n = 0; s.ok = 1; }
      },
      lit(s) { const o = ['b' + s.pos]; for (let n = 1; n <= s.n; n++) o.push('n' + s.pos + '_' + n); for (const p of s.jm) o.push('j' + p.c + '_' + p.j); if (s.lost >= 0) o.push('x' + s.lost); if (s.ok) o.push('ok'); return o; },
      ai(s) {
        const next = s.jm.slice().sort((a, b) => b.j - a.j)[0], left = next ? JY.length - next.j : 99;
        const needDock = s.n >= 2 || (s.n > 0 && left >= 3 + (3 - s.pos));
        const want = needDock ? 3 : next ? next.c : s.pos;
        if (want === s.pos) return null; return want < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Rescata a todos y llévalos al muelle', deco: ['🚣', '🙋', '🚢', '🔥', '⌚', '💦'], bg: ['#0b2a3c', '#05151e'],
    music: { mode: 'major', bpm: 124, wave: 'square', style: 'arcade', root: 61 }, voice: { wave: 'square', mul: 1, echo: 0.15 },
    /*EN*/ en: { title: 'Lifeboat', tag: 'Rescue everyone and take them ashore', help: 'People jump from the burning ship into the sea down three columns. Row the lifeboat with <b>◀ ▶</b> to catch them, but only <b>two</b> fit: take them to the pier on the right and they get off by themselves (double points). If someone falls into the water with no boat below, or with the boat full, it is a miss. Three and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ row.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ reman.',
    id: 'botes', title: 'Botes salvavidas', emoji: '🚣', color: '#3bc9db', origin: 'Life Boat (Game & Watch, 1983)',
    help: 'Del barco en llamas salta gente al mar por tres columnas. Rema con la barca con <b>◀ ▶</b> para recogerlos, pero solo caben <b>dos</b>: llévalos al muelle de la derecha y se bajan solos (puntos dobles). Si alguien cae al agua sin barca debajo, o con la barca llena, es un fallo. Con tres se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
