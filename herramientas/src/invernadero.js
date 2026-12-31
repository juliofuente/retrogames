// Invernadero|#1f3317
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // dos pisos con dos flores cada uno (0 arriba izq · 1 arriba der · 2 abajo izq · 3 abajo der). Las orugas bajan del techo
  // y las arañas suben del suelo en 3 pasos; el jardinero rocía la flor en la que está y espanta al bicho que llega.
  const FX = [56, 144], FY = [50, 96], BUG = (n) => n < 2 ? '🐛' : '🕷️';
  const by = (n, j) => n < 2 ? 14 + j * 10 : 120 - j * 7;
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('INVERNADERO', 'GREENHOUSE'), shell: '#2f9e44', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '▲' }, { id: 'DL', side: 'l', label: '▼' }, { id: 'UR', side: 'r', label: '▲' }, { id: 'DR', side: 'r', label: '▼' }],
      keys(k, s) { const side = s.pos % 2, row = s.pos >> 1; return ({ ArrowUp: side ? 'UR' : 'UL', ArrowDown: side ? 'DR' : 'DL', ArrowLeft: row ? 'DL' : 'UL', ArrowRight: row ? 'DR' : 'UR' })[k]; },
      segs(S) {
        for (let n = 0; n < 4; n++) {
          const x = FX[n % 2], y = FY[n >> 1];
          for (let j = 0; j < 3; j++) S('b' + n + '_' + j, x + (n % 2 ? -8 : 8), n < 2 ? by(n, j) : by(n, j) - 12, BUG(n), 10);
          S('f' + n, x, y - 6, '🌷', 12); S('dead' + n, x, y - 6, '🥀', 12);
          S('g' + n, x + (n % 2 ? 22 : -22), y - 6, '👩', 16, { flip: n % 2 === 1 }); S('sp' + n, x + (n % 2 ? 11 : -11), y - 10, '💨', 9, { flip: n % 2 === 0 });
        }
      },
      decor(V, hd) {
        if (hd) { V.rect(0, 52, 200, 3, '#8d5a3b'); V.rect(0, 112, 200, 8, '#8d5a3b'); V.rect(96, 0, 8, 112, 'rgba(255,255,255,.4)'); }
        else { V.line(0, 53, 200, 53, 1.2); V.line(0, 112, 200, 112, 1.2); V.line(0, 6, 200, 6, 1); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#d3f9d8', '#8ce99a'); V.ctx.fillRect(0, 0, 9999, 9999); for (let x = 0; x < 200; x += 40) V.rect(x, 0, 1.5, 120, 'rgba(255,255,255,.5)'); },
      init(s) { s.pos = 0; s.bugs = []; s.t = 0; s.gap = 1; s.spray = -1; s.dead = -1; },
      beat(g) { return Math.max(0.24, 0.52 - g.lv * 0.009); },
      goal(g) { return 14 + Math.min(26, Math.floor(g.lv * 0.8)); },
      tick(s, g) {
        s.t++; s.spray = -1; s.dead = -1;
        for (const b of s.bugs) {
          b.j++;
          if (b.j >= 3) { b.done = true; if (b.n === s.pos) { s.spray = b.n; L.score(s, g, 1); } else { s.dead = b.n; L.miss(s, g, ['dead' + b.n]); } }
        }
        s.bugs = s.bugs.filter((b) => !b.done);
        const max = Math.min(4, 1 + Math.floor(g.lv / 3)); s.gap--;
        if (s.gap <= 0 && s.bugs.length < max) { const n = Math.floor(Math.random() * 4); if (!s.bugs.some((b) => b.j === 0 || b.n === n)) { s.bugs.push({ n, j: 0 }); s.gap = Math.max(1, 3 - Math.floor(g.lv / 10)) + Math.floor(Math.random() * 3); } }
      },
      afterMiss(s) { s.bugs = []; s.gap = 2; },
      press(s, g, id) { s.pos = { UL: 0, UR: 1, DL: 2, DR: 3 }[id]; },
      lit(s) { const o = ['g' + s.pos]; for (let n = 0; n < 4; n++) o.push(s.dead === n ? 'dead' + n : 'f' + n); for (const b of s.bugs) o.push('b' + b.n + '_' + b.j); if (s.spray >= 0) o.push('sp' + s.spray); return o; },
      ai(s) { const b = s.bugs.slice().sort((a, c) => c.j - a.j)[0]; if (!b || b.n === s.pos) return null; return ['UL', 'UR', 'DL', 'DR'][b.n]; },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no se coman ni una flor', deco: ['🌷', '🐛', '🕷️', '👩', '⌚', '💨'], bg: ['#1f3317', '#0e170a'],
    music: { mode: 'major', bpm: 122, wave: 'square', style: 'arcade', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Greenhouse', tag: 'Not a single flower eaten', help: 'The greenhouse has two floors with two flowers each. Caterpillars come down from the roof and spiders climb up from the floor, one step at a time. Use the four buttons (<b>▲ ▼</b> on each side) to put the gardener next to the flower a bug is about to reach: she sprays it and it runs away. Three flowers eaten and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'Arrows choose the flower.', dict: {} },
    /*TV*/ tvHelp: 'Las flechas eligen la flor.',
    id: 'invernadero', title: 'Invernadero', emoji: '🌷', color: '#69db7c', origin: 'Green House (Game & Watch, 1982)',
    help: 'El invernadero tiene dos pisos con dos flores cada uno. Las orugas bajan del techo y las arañas suben del suelo, a saltos. Con los cuatro botones (<b>▲ ▼</b> a cada lado) pon a la jardinera al lado de la flor a la que va a llegar un bicho: lo rocía y sale corriendo. Con tres flores comidas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
