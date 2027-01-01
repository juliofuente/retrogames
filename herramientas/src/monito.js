// El monito de las lianas|#173025
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // 4 lianas (columnas) con 4 alturas; el monito sube y baja por ellas y salta de una a otra a la misma altura.
  // Arriba del todo, en la última liana, está la llave de la jaula. Los cocodrilos bajan por las lianas y los pájaros
  // cruzan a una altura: no puedes estar donde van a estar.
  const CX = [36, 78, 120, 162], HY = [100, 78, 56, 34];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('EL MONITO', 'LITTLE MONKEY'), shell: '#2f9e44', cap: 30,
      buttons: [{ id: 'L', side: 'l', label: '◀' }, { id: 'R', side: 'l', label: '▶' }, { id: 'U', side: 'r', label: '▲' }, { id: 'D', side: 'r', label: '▼' }],
      segs(S) {
        for (let c = 0; c < 4; c++) for (let h = 0; h < 4; h++) { S('m' + c + '_' + h, CX[c] + 4, HY[h], '🐒', 15, { flip: true }); S('k' + c + '_' + h, CX[c] - 3, HY[h] - 6, '🐊', 12, { rot: Math.PI / 2 }); }
        for (let h = 1; h < 4; h++) for (let i = 0; i < 5; i++) S('b' + h + '_' + i, 18 + i * 41, HY[h] - 10, '🐦', 10, { flip: true });
        S('key', 176, 18, '🔑', 11); S('free', 100, 14, '🦍', 14); S('ow', 100, 112, '💫', 9);
      },
      decor(V, hd) {
        CX.forEach((x) => V.line(x, 24, x, 108, hd ? 2.5 : 1, hd ? '#2b8a3e' : undefined));
        if (hd) { V.rect(0, 108, 200, 12, '#5c940d'); V.rect(84, 4, 32, 20, 'rgba(0,0,0,.35)', 2); } else { V.line(0, 108, 200, 108, 1.2); V.line(84, 4, 84, 24, 1); V.line(116, 4, 116, 24, 1); }
        V.emoji('🌴', 188, 92, 16, hd ? 1 : 0.35);
      },
      scene(V) { V.ctx.fillStyle = V.grad('#8ce99a', '#2b8a3e'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('☀️', 20, 14, 10); },
      init(s) { s.c = 0; s.h = 0; s.croc = []; s.bird = []; s.t = 0; s.gap = 2; s.free = 0; },
      beat(g) { return Math.max(0.28, 0.56 - g.lv * 0.009); },
      goal(g) { return 18 + Math.min(30, g.lv); },
      tick(s, g) {
        s.t++; s.free = 0;
        for (const k of s.croc) { k.h--; if (k.h < 0) k.done = true; }
        for (const b of s.bird) { b.i++; if (b.i > 4) b.done = true; }
        s.croc = s.croc.filter((k) => !k.done); s.bird = s.bird.filter((b) => !b.done);
        hitCheck(s, g);
        s.gap--;
        const n = s.croc.length + s.bird.length, max = Math.min(4, 1 + Math.floor(g.lv / 4));
        if (s.gap <= 0 && n < max) {
          if (Math.random() < 0.6) { const c = Math.floor(Math.random() * 4); if (!s.croc.some((k) => k.c === c)) s.croc.push({ c, h: 4 }); }
          else { const h = 1 + Math.floor(Math.random() * 3); if (!s.bird.some((b) => b.h === h)) s.bird.push({ h, i: -1 }); }
          s.gap = Math.max(2, 5 - Math.floor(g.lv / 8)) + Math.floor(Math.random() * 3);
        }
      },
      afterMiss(s) { s.c = 0; s.h = 0; s.croc = []; s.bird = []; s.gap = 3; },
      press(s, g, id) {
        if (id === 'U' && s.h < 3) s.h++; if (id === 'D' && s.h > 0) s.h--;
        if (id === 'L' && s.c > 0) s.c--; if (id === 'R' && s.c < 3) s.c++;
        if (s.c === 3 && s.h === 3) { s.free = 1; L.score(s, g, 3, 176, 18); s.c = 0; s.h = 0; return; }
        hitCheck(s, g);
      },
      lit(s) {
        const o = ['m' + s.c + '_' + s.h]; for (const k of s.croc) if (k.h <= 3) o.push('k' + k.c + '_' + k.h);
        for (const b of s.bird) if (b.i >= 0) o.push('b' + b.h + '_' + b.i); if (!s.free) o.push('key'); else o.push('free'); return o;
      },
      ai(s) {
        // ¿estará ocupada la casilla (c, h) dentro de d pasos?
        const busy = (c, h, d) => s.croc.some((k) => k.c === c && k.h - d === h) || s.bird.some((b) => b.h === h && b.i + d >= 0 && b.i + d <= 4 && Math.abs(18 + (b.i + d) * 41 - CX[c]) < 21);
        const ok = (c, h) => c >= 0 && c <= 3 && h >= 0 && h <= 3 && !busy(c, h, 0) && !busy(c, h, 1);
        const moves = [['U', s.c, s.h + 1], ['R', s.c + 1, s.h], ['L', s.c - 1, s.h], ['D', s.c, s.h - 1]];
        const here = ok(s.c, s.h);
        for (const [id, c, h] of moves.slice(0, 2)) if (ok(c, h)) return id;   // hacia la llave: arriba y a la derecha
        if (here) return null;
        for (const [id, c, h] of moves) if (ok(c, h)) return id;
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Sube por las lianas a por la llave', deco: ['🐒', '🐊', '🐦', '🔑', '⌚', '🦍'], bg: ['#173025', '#0b1812'],
    music: { mode: 'major', bpm: 126, wave: 'square', style: 'arcade', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Little Monkey', tag: 'Climb the vines to get the key', help: 'The little monkey wants to free his dad from the cage. Climb up and down the vines with <b>▲ ▼</b> and jump from one vine to the next with <b>◀ ▶</b> until you reach the key at the top of the last vine. Crocodiles crawl down the vines and birds fly across: do not be where they are going to be. Every key is three points. Three bites and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'Arrows move.', dict: {} },
    /*TV*/ tvHelp: 'Las flechas mueven.',
    id: 'monito', title: 'El monito de las lianas', emoji: '🐒', color: '#69db7c', origin: 'Donkey Kong Jr. (Game & Watch, 1982)',
    help: 'El monito quiere sacar a su padre de la jaula. Sube y baja por las lianas con <b>▲ ▼</b> y salta de una liana a otra con <b>◀ ▶</b> hasta llegar a la llave, arriba de la última. Los cocodrilos bajan por las lianas y los pájaros cruzan volando: no estés donde van a estar. Cada llave son tres puntos. Con tres mordiscos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
  function hitCheck(s, g) {
    const bx = (i) => 18 + i * 41;
    if (s.croc.some((k) => k.c === s.c && k.h === s.h) || s.bird.some((b) => b.h === s.h && b.i >= 0 && Math.abs(bx(b.i) - CX[s.c]) < 21)) L.miss(s, g, ['m' + s.c + '_' + s.h, 'ow']);
  }
})();
