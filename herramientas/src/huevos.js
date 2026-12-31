// Huevos|#2d2a1f
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // cuatro rampas (0 arriba izq · 1 abajo izq · 2 arriba der · 3 abajo der); los huevos ruedan 5 pasos y hay que cogerlos al final
  const N = 5, RAMP = [[10, 24, 62, 42], [10, 58, 62, 76], [190, 24, 138, 42], [190, 58, 138, 76]];
  const BASK = [[70, 48], [70, 82], [130, 48], [130, 82]];
  const pt = (r, i) => { const [x0, y0, x1, y1] = RAMP[r], t = i / (N - 1); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 3]; };
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('HUEVOS', 'EGGS'), shell: '#c9a227', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '▲' }, { id: 'DL', side: 'l', label: '▼' }, { id: 'UR', side: 'r', label: '▲' }, { id: 'DR', side: 'r', label: '▼' }],
      keys(k, s) { const side = s.pos >> 1, row = s.pos % 2; return ({ ArrowUp: side ? 'UR' : 'UL', ArrowDown: side ? 'DR' : 'DL', ArrowLeft: row ? 'DL' : 'UL', ArrowRight: row ? 'DR' : 'UR' })[k]; },
      segs(S) {
        for (let r = 0; r < 4; r++) for (let i = 0; i < N; i++) { const [x, y] = pt(r, i); S('e' + r + '_' + i, x, y, '🥚', 9, { rot: i * 1.2 }); }
        BASK.forEach(([x, y], r) => S('k' + r, x, y, '🧺', 13));
        S('w0', 92, 78, '🐺', 26, { flip: false }); S('w1', 108, 78, '🐺', 26, { flip: true });
        S('br0', 30, 108, '🍳', 12); S('br1', 170, 108, '🍳', 12); S('ch0', 46, 108, '🐥', 9); S('ch1', 154, 108, '🐥', 9, { flip: true });
      },
      decor(V, hd) {
        RAMP.forEach(([x0, y0, x1, y1]) => { if (hd) V.line(x0, y0 + 4, x1, y1 + 4, 3, '#8d5a3b'); else V.line(x0, y0 + 4, x1, y1 + 4, 1.4); });
        const a = hd ? 1 : 0.5; V.emoji('🐔', 8, 16, 12, a); V.emoji('🐔', 8, 50, 12, a); V.emoji('🐔', 192, 16, 12, a, { flip: true }); V.emoji('🐔', 192, 50, 12, a, { flip: true });
        if (hd) V.rect(0, 114, 200, 6, '#74b816'); else V.line(0, 114, 200, 114, 1);
      },
      scene(V) { V.ctx.fillStyle = V.grad('#ffe8cc', '#fff9db'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('🌻', 100, 24, 12, 0.8); },
      init(s) { s.pos = 0; s.eggs = []; s.t = 0; s.gap = 1; s.brk = -1; s.lastT = -9; },
      beat(g) { return Math.max(0.22, 0.5 - g.lv * 0.009); },
      goal(g) { return 14 + Math.min(26, Math.floor(g.lv * 0.8)); },
      tick(s, g) {
        s.t++; s.brk = -1;
        for (const e of s.eggs) { e.i++; if (e.i >= N) { e.done = true; if (e.r === s.pos) L.score(s, g, 1, BASK[e.r][0], BASK[e.r][1] - 8); else { s.brk = e.r >> 1; L.miss(s, g, ['br' + s.brk, 'ch' + s.brk]); } } }
        s.eggs = s.eggs.filter((e) => !e.done);
        const max = Math.min(6, 1 + Math.floor(g.lv / 3)); s.gap--;
        // nunca dos huevos al final a la vez en rampas distintas
        if (s.gap <= 0 && s.eggs.length < max) { const r = Math.floor(Math.random() * 4); if (!s.eggs.some((e) => e.i === 0) && !s.eggs.some((e) => e.r !== r && e.i === 0)) { s.eggs.push({ r, i: 0 }); s.gap = Math.max(1, 4 - Math.floor(g.lv / 8)) + Math.floor(Math.random() * 3); } }
      },
      afterMiss(s) { s.eggs = []; s.gap = 2; },
      press(s, g, id) { s.pos = { UL: 0, DL: 1, UR: 2, DR: 3 }[id]; },
      lit(s) { const o = ['k' + s.pos, s.pos >> 1 ? 'w1' : 'w0']; for (const e of s.eggs) o.push('e' + e.r + '_' + e.i); if (s.brk >= 0) o.push('br' + s.brk, 'ch' + s.brk); return o; },
      ai(s) { const e = s.eggs.slice().sort((a, b) => b.i - a.i)[0]; if (!e || e.r === s.pos) return null; return ['UL', 'DL', 'UR', 'DR'][e.r]; },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no se rompa ni uno', deco: ['🥚', '🐺', '🧺', '🐔', '⌚', '🐥'], bg: ['#2d2a1f', '#16140f'],
    music: { mode: 'major', bpm: 126, wave: 'square', style: 'arcade', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Eggs', tag: 'Not a single one breaks', help: 'Four hens lay eggs that roll down four ramps. Use the four buttons (<b>▲ ▼</b> on each side) so the wolf holds the basket at the end of the ramp where the next egg arrives. Everything moves in steps, like the famous LCD handhelds. Three broken eggs and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'Arrows choose the ramp.', dict: {} },
    /*TV*/ tvHelp: 'Las flechas eligen la rampa.',
    id: 'huevos', title: 'Huevos', emoji: '🥚', color: '#ffd43b', origin: 'Egg (Game & Watch, 1981) / Nu, Pogodi! (Elektronika IM-02)',
    help: 'Cuatro gallinas ponen huevos que bajan rodando por cuatro rampas. Con los cuatro botones (<b>▲ ▼</b> a cada lado) el lobo pone la cesta al final de la rampa por la que llega el siguiente huevo. Todo va a saltos, como en las maquinitas más famosas. Con tres huevos rotos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
