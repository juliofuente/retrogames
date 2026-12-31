// Aceite|#2e2a20
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // gotas de aceite caen de la tubería por 3 sitios; el cubo va de 0 (borde izq.) a 4 (borde der.) y caben 3 gotas
  const BX = [22, 60, 100, 140, 178], CX = [60, 100, 140], DY = [30, 46, 62, 78];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('ACEITE', 'OIL DROPS'), shell: '#7c3aed', cap: 30,
      segs(S) {
        CX.forEach((x, c) => DY.forEach((y, j) => S('o' + c + '_' + j, x, y, '💧', 10)));
        BX.forEach((x, i) => S('b' + i, x, 92, '🧑', 14));
        BX.forEach((x, i) => S('u' + i, x, 104, '', 0, { draw(ctx, cx, cy, k, color, hd) { ctx.fillStyle = hd ? '#adb5bd' : color; ctx.beginPath(); ctx.moveTo(cx - 7 * k, cy - 5 * k); ctx.lineTo(cx + 7 * k, cy - 5 * k); ctx.lineTo(cx + 5 * k, cy + 5 * k); ctx.lineTo(cx - 5 * k, cy + 5 * k); ctx.closePath(); ctx.fill(); ctx.strokeStyle = hd ? '#495057' : color; ctx.lineWidth = 1.2 * k; ctx.beginPath(); ctx.arc(cx, cy - 5 * k, 6 * k, Math.PI, 0); ctx.stroke(); } }));
        for (let n = 1; n <= 3; n++) S('lv' + n, 100 - 18 + n * 9, 112, '💧', 6);
        S('ml', 8, 106, '🙋', 12); S('mr', 192, 106, '🙋', 12, { flip: true });
        CX.forEach((x, c) => S('fire' + c, x, 112, '🔥', 9));
        S('spl', 100, 84, '💦', 10);
      },
      decor(V, hd) {
        if (hd) { V.rect(30, 14, 140, 8, '#495057', 3); CX.forEach((x) => V.rect(x - 3, 20, 6, 4, '#343a40')); V.rect(0, 116, 200, 4, '#868e96'); }
        else { V.line(30, 18, 170, 18, 2); CX.forEach((x) => V.line(x, 18, x, 23, 1.2)); V.line(0, 116, 200, 116, 1); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#e9ecef', '#ced4da'); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.pos = 2; s.drops = []; s.n = 0; s.man = 0; s.t = 0; s.gap = 1; s.splT = 0; },
      beat(g) { return Math.max(0.24, 0.55 - g.lv * 0.01); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++; s.splT = 0;
        if (s.t % 9 === 0) s.man = 1 - s.man;   // el que recoge el aceite cambia de lado de vez en cuando
        for (const d of s.drops) {
          d.j++;
          if (d.j >= DY.length) {
            d.done = true;
            if (s.pos === d.c + 1) { if (s.n >= 3) { s.splT = 1; L.miss(s, g, ['spl']); } else { s.n++; L.score(s, g, 1); } }
            else L.miss(s, g, ['fire' + d.c]);
          }
        }
        s.drops = s.drops.filter((d) => !d.done);
        const max = Math.min(4, 1 + Math.floor(g.lv / 5)); s.gap--;
        if (s.gap <= 0 && s.drops.length < max) {
          // nunca dos gotas llegando a la vez, y un hueco de vez en cuando para ir a vaciar el cubo
          const c = Math.floor(Math.random() * 3);
          if (!s.drops.some((d) => d.j === 0) && (s.lastT == null || s.t - s.lastT >= Math.abs(c - s.lastC) + (s.n >= 2 ? 2 : 0))) { s.lastT = s.t; s.lastC = c; s.drops.push({ c, j: 0 }); s.gap = Math.max(1, 3 - Math.floor(g.lv / 10)) + Math.floor(Math.random() * 3) + (s.t % 11 === 0 ? 4 : 0); }
        }
      },
      afterMiss(s) { s.drops = []; s.n = 0; s.gap = 2; },
      press(s, g, id) {
        if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 4) s.pos++;
        if ((s.pos === 0 || s.pos === 4) && s.n > 0) {   // vaciar el cubo: tiene que estar el de ese lado
          if ((s.pos === 0) === (s.man === 0)) { L.score(s, g, s.n * 2, s.pos ? 192 : 8, 100); s.n = 0; } else { s.n = 0; L.miss(s, g, [s.pos ? 'mr' : 'ml']); }
        }
      },
      lit(s) { const o = ['b' + s.pos, 'u' + s.pos, s.man ? 'mr' : 'ml']; for (let n = 1; n <= s.n; n++) o.push('lv' + n); for (const d of s.drops) o.push('o' + d.c + '_' + d.j); if (s.splT) o.push('spl'); return o; },
      ai(s) {
        const next = s.drops.slice().sort((a, b) => b.j - a.j)[0], side = s.man ? 4 : 0;
        const urgent = next && DY.length - next.j;   // pasos que le quedan
        if (s.n >= 3 || (s.n >= 2 && (!next || urgent >= 3))) { if (s.pos === side) return null; return side > s.pos ? 'R' : 'L'; }
        if (!next) return null;
        const want = next.c + 1; if (want === s.pos) return null; return want < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Cada gota al cubo, y el cubo a su sitio', deco: ['💧', '🛢️', '🧑', '🔥', '⌚', '🙋'], bg: ['#2e2a20', '#16140f'],
    music: { mode: 'major', bpm: 120, wave: 'square', style: 'arcade', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Oil Drops', tag: 'Every drop in the bucket', help: 'The pipe leaks oil in three places. Move with <b>◀</b> and <b>▶</b> to catch each drop in your bucket before it hits the floor and catches fire. Only <b>3 drops</b> fit: go to the edge of the screen where the helper is waiting and the bucket empties by itself (double points). If you empty it on the wrong side, or catch a drop with the bucket full, it counts as a miss. Three misses and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move the bucket.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven el cubo.',
    id: 'aceite', title: 'Aceite', emoji: '🛢️', color: '#b197fc', origin: 'Oil Panic (Game & Watch, 1982)',
    help: 'La tubería gotea aceite por tres sitios. Muévete con <b>◀</b> y <b>▶</b> para coger cada gota con el cubo antes de que caiga al suelo y se prenda. Solo caben <b>3 gotas</b>: ve al borde de la pantalla donde espera tu compañero y el cubo se vacía solo (puntos dobles). Si lo vacías en el lado equivocado, o coges una gota con el cubo lleno, es un fallo. Con tres fallos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
