// Alcantarillas|#2b2f36
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // dos aceras: arriba se camina hacia la derecha y abajo hacia la izquierda; cada una tiene dos agujeros (izquierdo y derecho)
  const XS = [8, 32, 58, 84, 116, 142, 168, 192], HOLE = { 2: 0, 5: 1 };   // índice del paso → agujero 0 (izq.) o 1 (der.)
  const ROWY = [48, 92], HX = [58, 142];
  const GAP = (row, side) => row * 2 + side;   // 0 arriba izq · 1 arriba der · 2 abajo izq · 3 abajo der
  function stepX(row, i) { return row === 0 ? XS[i] : XS[XS.length - 1 - i]; }
  function holeAt(row, i) { const k = row === 0 ? i : XS.length - 1 - i; return HOLE[k] != null ? HOLE[k] : null; }
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('ALCANTARILLAS', 'MANHOLES'), shell: '#5c6b2f', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '▲' }, { id: 'DL', side: 'l', label: '▼' }, { id: 'UR', side: 'r', label: '▲' }, { id: 'DR', side: 'r', label: '▼' }],
      keys(k, s) { const side = s.pos % 2, row = s.pos >> 1; return ({ ArrowUp: side ? 'UR' : 'UL', ArrowDown: side ? 'DR' : 'DL', ArrowLeft: row ? 'DL' : 'UL', ArrowRight: row ? 'DR' : 'UR' })[k]; },
      segs(S) {
        for (const row of [0, 1]) for (let i = 0; i < XS.length; i++) S('w' + row + '_' + i, stepX(row, i), ROWY[row] - 9, '🚶', 14, { flip: row === 0 });
        const L0 = Arcade.lcd.L;
        for (const row of [0, 1]) for (const side of [0, 1]) {
          const n = GAP(row, side);
          S('h' + n, HX[side], ROWY[row] + 6, '', 0, { draw(ctx, x, y, k, color, hd) {
            ctx.fillStyle = hd ? '#adb5bd' : color; ctx.fillRect(x - 12 * k, y - 1.5 * k, 24 * k, 3 * k);
            L0.icon(ctx, '👷', x, y + 8 * k, 12 * k, color, hd, side === 1);
          } });
          S('f' + n, HX[side], ROWY[row] + 14, '😵', 10);
        }
      },
      decor(V, hd) {
        for (const row of [0, 1]) for (const side of [0, 1]) {
          const y = ROWY[row] + 2, x = HX[side];
          if (hd) { V.rect(0, y, x - 13, 4, '#868e96'); V.rect(x + 13, y, (side ? 200 : HX[1] - 13) - x - 13, 4, '#868e96'); }
          else { V.line(0, y, x - 13, y, 1.2); V.line(x + 13, y, side ? 200 : HX[1] - 13, y, 1.2); }
        }
        if (hd) { V.rect(0, 112, 200, 8, '#2f9e44'); V.emoji('🏢', 186, 30, 20); V.emoji('🏠', 14, 84, 16); }
        else { V.emoji('🏢', 186, 30, 18, 0.4); V.emoji('🏠', 14, 84, 14, 0.4); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#a5d8ff', '#e7f5ff'); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.w = []; s.pos = 0; s.t = 0; s.gap = [1, 4]; },
      beat(g) { return Math.max(0.24, 0.56 - g.lv * 0.011); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++;
        for (const w of s.w) {
          w.i++;
          if (w.i >= XS.length) { w.done = true; L.score(s, g, 1); continue; }
          const h = holeAt(w.row, w.i); if (h != null && GAP(w.row, h) !== s.pos) { w.dead = true; L.miss(s, g, ['w' + w.row + '_' + w.i, 'f' + GAP(w.row, h)]); }
        }
        s.w = s.w.filter((w) => !w.done && !w.dead);
        const max = Math.min(6, 1 + Math.floor(g.lv / 4));
        for (const row of [0, 1]) {
          if (--s.gap[row] > 0 || s.w.length >= max) continue;
          // un caminante nuevo no puede llegar a un agujero a la vez que otro que necesita el otro lado
          const clash = s.w.some((w) => w.row === row && w.i < 2);
          const times = new Set(); for (const w of s.w) for (const k of [2, 5]) if (k > w.i) times.add(k - w.i);
          if (!clash && !times.has(2) && !times.has(5)) { s.w.push({ row, i: 0 }); s.gap[row] = Math.max(3, 8 - Math.floor(g.lv / 5)) + Math.floor(Math.random() * 4); }
          else s.gap[row] = 1;
        }
      },
      afterMiss(s) { s.w = []; s.gap = [2, 5]; },
      press(s, g, id) { s.pos = { UL: 0, UR: 1, DL: 2, DR: 3 }[id]; },
      lit(s) { const o = ['h' + s.pos]; for (const w of s.w) o.push('w' + w.row + '_' + w.i); return o; },
      ai(s) {
        let best = null; for (const w of s.w) for (const k of [2, 5]) { const ix = k; const steps = ix - w.i; if (steps >= 0) { const h = holeAt(w.row, ix); if (h != null && (!best || steps < best.d)) best = { d: steps, gap: GAP(w.row, h) }; } }
        if (!best || best.gap === s.pos) return null; return ['UL', 'UR', 'DL', 'DR'][best.gap];
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Tapa el agujero justo a tiempo', deco: ['🚶', '👷', '🕳️', '🏢', '⌚', '🏠'], bg: ['#2b2f36', '#15171b'],
    music: { mode: 'major', bpm: 116, wave: 'square', style: 'arcade', root: 59 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Manholes', tag: 'Cover the hole just in time', help: 'People walk along two pavements with two open manholes each, looking at their phones. Use the four buttons (<b>▲ ▼</b> on each side) to jump with the lid to the hole someone is about to step on. Everything moves in steps, like the old LCD handhelds. Three falls and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'Arrows choose the hole.', dict: {} },
    /*TV*/ tvHelp: 'Las flechas eligen el agujero.',
    id: 'alcantarillas', title: 'Alcantarillas', emoji: '🕳️', color: '#94d82d', origin: 'Manhole (Game & Watch, 1981)',
    help: 'La gente pasea por dos aceras con dos alcantarillas abiertas cada una. Con los cuatro botones (<b>▲ ▼</b> a cada lado) salta con la tapa al agujero que alguien va a pisar. Todo se mueve a saltos, como en las maquinitas de cristal líquido. Con tres caídas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
