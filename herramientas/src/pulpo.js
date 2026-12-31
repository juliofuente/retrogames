// El pulpo|#0b3a4f
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // el buzo baja de la barca al tesoro por 6 sitios; los 4 tentáculos del pulpo amenazan los sitios 1 a 4
  const DIV = [[24, 34], [46, 62], [72, 88], [102, 100], [132, 100], [162, 102]];
  const TMAX = [3, 4, 4, 3];   // largo de cada tentáculo: con la punta al final, toca al buzo en DIV[n + 1]
  function tentPts(n) {   // de la cabeza del pulpo hacia el sitio del buzo
    const hx = 150, hy = 34, [tx, ty] = DIV[n + 1], o = [];
    for (let j = 1; j <= TMAX[n]; j++) { const t = j / TMAX[n]; o.push([hx + (tx - hx) * t + Math.sin(t * 3 + n) * 6, hy + 8 + (ty - 10 - hy - 8) * t]); }
    return o;
  }
  const TP = [0, 1, 2, 3].map(tentPts);
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('EL PULPO', 'THE OCTOPUS'), shell: '#c2410c', cap: 30,
      segs(S) {
        DIV.forEach(([x, y], i) => { S('d' + i, x, y, '🤿', 16, { flip: false }); });
        S('bag', 162, 88, '💰', 10); S('grab', 180, 98, '✨', 9); S('home', 24, 20, '💰', 9);
        TP.forEach((pts, n) => pts.forEach(([x, y], j) => S('t' + n + '_' + j, x, y, '', 0, { draw(ctx, cx, cy, k, color, hd) { const r = (4.2 - j * 0.5) * k, b = Math.max(1, r / 2.2); if (hd) { ctx.fillStyle = '#5c1a33'; blob(ctx, cx, cy, r + b, b); ctx.fillStyle = '#f06595'; blob(ctx, cx, cy, r, b); ctx.fillStyle = '#ffc9de'; ctx.fillRect(Math.round(cx - r / 2), Math.round(cy - r / 2), b, b); } else { ctx.fillStyle = color; blob(ctx, cx, cy, r, b); } } })));
        S('eat', DIV[3][0], DIV[3][1] - 12, '😱', 9);
      },
      decor(V, hd) {
        if (hd) { V.emoji('⛵', 24, 14, 22); V.emoji('🐙', 150, 30, 30); V.emoji('🧰', 184, 106, 16); V.emoji('🐚', 116, 110, 10); V.rect(0, 112, 200, 8, '#e9c46a'); }
        else { V.emoji('⛵', 24, 14, 20, 0.5); V.emoji('🐙', 150, 30, 28, 0.55); V.emoji('🧰', 184, 106, 15, 0.5); V.line(0, 24, 60, 24, 1); V.line(0, 112, 200, 112, 1.2); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#1c7ed6', '#0b3d63', 20, 120); V.ctx.fillRect(0, 0, 9999, 9999); V.rect(0, 0, 200, 22, '#a5d8ff'); V.emoji('🐟', 90, 60, 9, 0.7); V.emoji('🐠', 60, 104, 9, 0.8); },
      init(s) { s.pos = 0; s.len = [0, 0, 0, 0]; s.dir = [1, 1, 1, 1]; s.bag = 0; s.t = 0; s.grabT = 0; },
      beat(g) { return Math.max(0.24, 0.55 - g.lv * 0.01); },
      goal(g) { return 10 + Math.min(20, Math.floor(g.lv * 0.6)); },
      tick(s, g) {
        s.t++; s.grabT = 0;
        // se mueven uno o dos tentáculos por paso (más con el nivel); el que llega al final vuelve
        const moves = 1 + (Math.random() < Math.min(0.6, g.lv * 0.02) ? 1 : 0);
        for (let m = 0; m < moves; m++) {
          const n = Math.floor(Math.random() * 4); s.len[n] += s.dir[n];
          if (s.len[n] >= TMAX[n]) { s.len[n] = TMAX[n]; s.dir[n] = -1; } if (s.len[n] <= 0) { s.len[n] = 0; s.dir[n] = 1; }
        }
        check(s, g);
      },
      afterMiss(s) { s.pos = 0; s.bag = 0; s.len = [0, 0, 0, 0]; s.dir = [1, 1, 1, 1]; },
      press(s, g, id) {
        if (id === 'R') { if (s.pos < 5) s.pos++; else { s.bag = Math.min(s.bag + 1, 9); s.grabT = 1; L.beep('ok'); } }
        if (id === 'L' && s.pos > 0) { s.pos--; if (s.pos === 0 && s.bag) { L.score(s, g, s.bag, 24, 30); s.bag = 0; } }
        check(s, g);
      },
      lit(s) { const o = ['d' + s.pos]; for (let n = 0; n < 4; n++) for (let j = 0; j < s.len[n]; j++) o.push('t' + n + '_' + j); if (s.bag && s.pos > 0) o.push('bag'); if (s.grabT) o.push('grab'); if (!s.bag && s.pos === 0 && s.t % 2) o.push('home'); return o; },
      ai(s, g) {
        const safe = (p) => p === 0 || p === 5 || s.len[p - 1] < TMAX[p - 1] - 1;   // a un paso de tocar: mejor no ir
        const goHome = s.bag >= 3 || (s.bag > 0 && s.pos < 5 && s.wantHome);
        if (s.pos === 5 && s.bag < 3) return 'R';
        if (s.bag >= 3 || s.wantHome) { s.wantHome = s.bag > 0; if (s.pos === 0) { s.wantHome = false; return null; } return safe(s.pos - 1) ? 'L' : (safe(s.pos) ? null : 'L'); }
        if (s.pos < 5) return safe(s.pos + 1) ? 'R' : (safe(s.pos) ? null : (s.pos > 0 ? 'L' : null));
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Coge el oro y que no te pille', deco: ['🐙', '🤿', '💰', '⛵', '⌚', '🐠'], bg: ['#0b3a4f', '#061e2a'],
    music: { mode: 'minor', bpm: 112, wave: 'square', style: 'arcade', root: 57 }, voice: { wave: 'square', mul: 1, echo: 0.15 },
    /*EN*/ en: { title: 'The Octopus', tag: 'Grab the gold, dodge the arms', help: 'Dive from the boat down to the sunken treasure with <b>▶</b>. Once there, every <b>▶</b> puts a gold coin in your bag. Go back up with <b>◀</b> to bank it: points only count when you reach the boat. The octopus stretches and pulls back its four arms: if one reaches the place where you are, it catches you. Three catches and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move the diver.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven al buzo.',
    id: 'pulpo', title: 'El pulpo', emoji: '🐙', color: '#ff922b', origin: 'Octopus (Game & Watch, 1981)',
    help: 'Baja de la barca al tesoro hundido con <b>▶</b>. Allí, cada <b>▶</b> mete una moneda de oro en la bolsa. Vuelve arriba con <b>◀</b> para guardarla: los puntos solo cuentan al llegar a la barca. El pulpo estira y encoge sus cuatro brazos: si uno llega al sitio donde estás, te atrapa. Con tres sustos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
  // un círculo de cuadritos, para que vaya a juego con los sprites pixelados
  function blob(ctx, cx, cy, r, b) { for (let y = -r; y <= r; y += b) for (let x = -r; x <= r; x += b) if (x * x + y * y <= r * r) ctx.fillRect(Math.round(cx + x - b / 2), Math.round(cy + y - b / 2), Math.ceil(b), Math.ceil(b)); }
  function check(s, g) { if (s.pos >= 1 && s.pos <= 4 && s.len[s.pos - 1] >= TMAX[s.pos - 1]) L.miss(s, g, ['d' + s.pos, 'eat']); }
})();
