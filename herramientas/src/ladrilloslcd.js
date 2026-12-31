// Ladrillos LCD|#1d2318
// @lcd
(function () {
  const L = Arcade.lcd.L;
  const ctxCol = new Map(); let nextK = 'T', pid = 0;
  // la de los ladrillos: tablero de 10 × 16, piezas de cuatro que caen a saltos. Completa filas para que desaparezcan.
  const W = 10, H = 16, C = 6.4, X0 = 100 - W * C / 2, Y0 = 8;
  const P = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[0, 1], [1, 1], [2, 1], [1, 0]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  const KINDS = Object.keys(P);
  const rot = (cells, k) => { let c = cells.map(([x, y]) => [x, y]); for (let i = 0; i < k; i++) c = c.map(([x, y]) => [2 - y, x]); const mx = Math.min(...c.map((p) => p[0])), my = Math.min(...c.map((p) => p[1])); return c.map(([x, y]) => [x - mx, y - my]); };
  const cellsOf = (pc) => rot(P[pc.k], pc.r).map(([x, y]) => [x + pc.x, y + pc.y]);
  const fits = (bd, pc) => cellsOf(pc).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !bd[y][x]));
  function brick(ctx, x, y, k, color, hd, col) {
    const c = C * k;
    if (hd) { ctx.fillStyle = col || '#4dabf7'; ctx.fillRect(x - c / 2 + 0.4 * k, y - c / 2 + 0.4 * k, c - 0.8 * k, c - 0.8 * k); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - c / 2 + 0.4 * k, y - c / 2 + 0.4 * k, c - 0.8 * k, 1.2 * k); return; }
    ctx.fillStyle = color; ctx.fillRect(x - c / 2 + 0.4 * k, y - c / 2 + 0.4 * k, c - 0.8 * k, c - 0.8 * k);
    ctx.fillStyle = 'rgba(201,211,166,.6)'; ctx.fillRect(x - c / 2 + 1.4 * k, y - c / 2 + 1.4 * k, c - 2.8 * k, c - 2.8 * k); ctx.fillStyle = color; ctx.fillRect(x - c / 2 + 2 * k, y - c / 2 + 2 * k, c - 4 * k, c - 4 * k);
  }
  const COLS = { I: '#22b8cf', O: '#fcc419', T: '#be4bdb', S: '#51cf66', Z: '#ff6b6b', J: '#4c6ef5', L: '#ff922b' };
  function best(bd, k) {   // la mejor caída para la demo: pocas alturas, pocos huecos, filas hechas
    let bestS = -1e9, out = null;
    for (let r = 0; r < 4; r++) for (let x = -2; x < W; x++) {
      const pc = { k, r, x, y: -2 }; if (!fits(bd, pc)) continue;
      while (fits(bd, { ...pc, y: pc.y + 1 })) pc.y++;
      const b2 = bd.map((row) => row.slice()); let out2 = false; for (const [cx, cy] of cellsOf(pc)) { if (cy < 0) out2 = true; else b2[cy][cx] = 1; } if (out2) continue;
      let lines = 0; for (let y = 0; y < H; y++) if (b2[y].every(Boolean)) lines++;
      const hts = []; let holes = 0; for (let cx = 0; cx < W; cx++) { let y = 0; while (y < H && !b2[y][cx]) y++; hts.push(H - y); for (let yy = y; yy < H; yy++) if (!b2[yy][cx]) holes++; }
      let bump = 0; for (let i = 1; i < W; i++) bump += Math.abs(hts[i] - hts[i - 1]);
      const sc = lines * 7.6 - hts.reduce((a, b) => a + b, 0) * 0.51 - holes * 3.6 - bump * 0.18;
      if (sc > bestS) { bestS = sc; out = { r, x }; }
    }
    return out;
  }
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('LADRILLOS', 'BRICKS'), shell: '#2b8a3e', cap: 30,
      buttons: [{ id: 'L', side: 'l', label: '◀' }, { id: 'R', side: 'l', label: '▶' }, { id: 'A', side: 'r', label: '⟳' }, { id: 'D', side: 'r', label: '▼' }],
      keys(k) { return ({ ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'A', ' ': 'A', ArrowDown: 'D' })[k]; },
      segs(S) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S('c' + x + '_' + y, X0 + (x + 0.5) * C, Y0 + (y + 0.5) * C, '', 0, { draw: (ctx, cx, cy, k, color, hd) => brick(ctx, cx, cy, k, color, hd, ctxCol.get(x + ',' + y)) });
        for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) S('n' + x + '_' + y, 158 + x * C, 30 + y * C, '', 0, { draw: (ctx, cx, cy, k, color, hd) => brick(ctx, cx, cy, k, color, hd, COLS[nextK]) });
      },
      decor(V, hd, s) {
        if (hd) { V.rect(X0 - 2, Y0 - 1, W * C + 4, H * C + 2, 'rgba(0,0,0,.35)'); } else { V.line(X0 - 1.5, Y0, X0 - 1.5, Y0 + H * C, 1); V.line(X0 + W * C + 1.5, Y0, X0 + W * C + 1.5, Y0 + H * C, 1); }
        V.text(Arcade.T('SIGUIENTE', 'NEXT'), 168, 22, 5, hd ? '#fff' : undefined); V.text(Arcade.T('LÍNEAS', 'LINES'), 32, 40, 5, hd ? '#fff' : undefined); if (s) V.text(String(s.pts || 0), 32, 52, 10, hd ? '#ffe066' : '#1c2614');
      },
      scene(V) { V.ctx.fillStyle = V.grad('#1e1b4b', '#3b2a7a'); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s, g) { s.bd = Array.from({ length: H }, () => Array(W).fill(0)); s.col = Array.from({ length: H }, () => Array(W).fill(null)); s.next = KINDS[Math.floor(Math.random() * 7)]; s.lines = 0; spawn(s, g); },
      beat(g) { return Math.max(0.12, 0.6 - g.lv * 0.016); },
      goal(g) { return 4 + Math.min(16, Math.floor(g.lv / 2)); },
      tick(s, g) { drop(s, g); },
      afterMiss(s, g) { s.bd = Array.from({ length: H }, () => Array(W).fill(0)); s.col = Array.from({ length: H }, () => Array(W).fill(null)); spawn(s, g); },
      press(s, g, id) {
        const pc = s.pc; if (!pc) return;
        if (id === 'L' && fits(s.bd, { ...pc, x: pc.x - 1 })) pc.x--;
        if (id === 'R' && fits(s.bd, { ...pc, x: pc.x + 1 })) pc.x++;
        if (id === 'A') { for (const dx of [0, -1, 1, -2, 2]) { const t = { ...pc, r: (pc.r + 1) % 4, x: pc.x + dx }; if (fits(s.bd, t)) { pc.r = t.r; pc.x = t.x; break; } } }
        if (id === 'D') drop(s, g);
      },
      lit(s) {
        const o = []; ctxCol.clear(); nextK = s.next;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s.bd[y][x]) { o.push('c' + x + '_' + y); ctxCol.set(x + ',' + y, s.col[y][x]); }
        if (s.pc) for (const [x, y] of cellsOf(s.pc)) if (y >= 0) { o.push('c' + x + '_' + y); ctxCol.set(x + ',' + y, COLS[s.pc.k]); }
        for (const [x, y] of rot(P[s.next], 0)) o.push('n' + x + '_' + y);
        return o;
      },
      ai(s) {
        const pc = s.pc; if (!pc) return null;
        if (!s.plan || s.plan.id !== pc.id) s.plan = { id: pc.id, ...(best(s.bd, pc.k) || { r: pc.r, x: pc.x }) };
        if (pc.r !== s.plan.r) return 'A'; if (pc.x > s.plan.x) return 'L'; if (pc.x < s.plan.x) return 'R'; return 'D';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Haz filas y que no llegue arriba', deco: ['🧱', '🎮', '🔲', '🔳', '⌚', '⬜'], bg: ['#1d2318', '#0d100b'],
    music: { mode: 'minor', bpm: 140, wave: 'square', style: 'arcade', root: 64 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'LCD Bricks', tag: 'Make lines, keep it low', help: 'The famous falling bricks of the 9999-in-1 handhelds. Pieces of four bricks fall one step at a time: move them with <b>◀ ▶</b>, turn them with <b>⟳</b> and drop them faster with <b>▼</b>. Every full row disappears and counts as a line. If the pile reaches the top you lose a life and the board is cleared. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move · ↑ turn · ↓ drop.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven · ↑ gira · ↓ baja.',
    id: 'ladrilloslcd', title: 'Ladrillos LCD', emoji: '🧱', color: '#69db7c', origin: 'Brick Game 9999 in 1 (Tetris)',
    help: 'Los famosos ladrillos que caen de las maquinitas de 9999 juegos. Las piezas de cuatro ladrillos bajan a saltos: muévelas con <b>◀ ▶</b>, gíralas con <b>⟳</b> y bájalas más deprisa con <b>▼</b>. Cada fila completa desaparece y cuenta como una línea. Si el montón llega arriba, pierdes una vida y se vacía el tablero. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
  function spawn(s, g) { s.pc = { k: s.next, r: 0, x: 3, y: -1, id: ++pid }; s.next = KINDS[Math.floor(Math.random() * 7)]; if (!fits(s.bd, s.pc)) { s.pc = null; L.miss(s, g, []); } }
  function drop(s, g) {
    const pc = s.pc; if (!pc) return;
    if (fits(s.bd, { ...pc, y: pc.y + 1 })) { pc.y++; return; }
    for (const [x, y] of cellsOf(pc)) { if (y < 0) { s.pc = null; L.miss(s, g, []); return; } s.bd[y][x] = 1; s.col[y][x] = COLS[pc.k]; }
    let n = 0; for (let y = H - 1; y >= 0; y--) if (s.bd[y].every(Boolean)) { s.bd.splice(y, 1); s.col.splice(y, 1); s.bd.unshift(Array(W).fill(0)); s.col.unshift(Array(W).fill(null)); n++; y++; }
    if (n) L.score(s, g, n);
    spawn(s, g);
  }
})();
