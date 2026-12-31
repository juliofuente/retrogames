// Carreras de ladrillos|#202418
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // tres carriles; los coches bajan a saltos (7 pasos) y el tuyo esquiva abajo, como en las maquinitas de ladrillos
  const LX = [66, 100, 134], CY = [14, 28, 42, 56, 70, 84, 98];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('CARRERAS', 'BRICK RACER'), shell: '#d6336c', cap: 30,
      segs(S) {
        LX.forEach((x, l) => { CY.forEach((y, j) => S('c' + l + '_' + j, x, y, '', 0, { draw: car(false) })); S('p' + l, x, 104, '', 0, { draw: car(true) }); S('x' + l, x, 96, '💥', 14); });
        for (let i = 0; i < 8; i++) { S('rl' + i, 44, 8 + i * 15, '', 0, { draw: bar }); S('rr' + i, 156, 8 + i * 15, '', 0, { draw: bar }); }
      },
      decor(V, hd) { if (hd) { V.rect(46, 0, 108, 120, '#495057'); V.rect(0, 0, 46, 120, '#2f9e44'); V.rect(154, 0, 46, 120, '#2f9e44'); V.emoji('🌳', 20, 30, 14); V.emoji('🌲', 178, 70, 14); V.emoji('🌳', 24, 96, 12); } else { V.line(48, 0, 48, 120, 1); V.line(152, 0, 152, 120, 1); } },
      scene(V) { V.ctx.fillStyle = '#495057'; V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.pos = 1; s.cars = []; s.t = 0; s.gap = 1; },
      beat(g) { return Math.max(0.2, 0.46 - g.lv * 0.009); },
      goal(g) { return 15 + Math.min(30, g.lv); },
      tick(s, g) {
        s.t++;
        for (const c of s.cars) { c.j++; if (c.j >= CY.length) { c.done = true; if (c.l === s.pos) L.miss(s, g, ['x' + s.pos]); else L.score(s, g, 1); } }
        s.cars = s.cars.filter((c) => !c.done);
        s.gap--;
        if (s.gap <= 0) {
          // una fila nueva de 1 o 2 coches, siempre con un carril libre y sitio para llegar a él
          const n = g.lv > 8 && Math.random() < 0.35 ? 2 : 1, free = Math.floor(Math.random() * 3);
          const lanes = [0, 1, 2].filter((l) => l !== free).sort(() => Math.random() - 0.5).slice(0, n);
          for (const l of lanes) s.cars.push({ l, j: 0 });
          s.gap = Math.max(2, 4 - Math.floor(g.lv / 10)) + Math.floor(Math.random() * 2);
        }
      },
      afterMiss(s) { s.cars = []; s.gap = 2; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 2) s.pos++; },
      lit(s) { const o = ['p' + s.pos]; for (const c of s.cars) o.push('c' + c.l + '_' + c.j); for (let i = 0; i < 8; i++) if ((i + s.t) % 2) o.push('rl' + i, 'rr' + i); return o; },
      ai(s) {
        // el carril que estará libre cuando lleguen las filas más cercanas
        const danger = (l, d) => s.cars.some((c) => c.l === l && CY.length - 1 - c.j <= d);
        if (!danger(s.pos, 1)) return null;
        const opts = [s.pos - 1, s.pos + 1].filter((l) => l >= 0 && l <= 2 && !danger(l, 1));
        if (opts.length) return opts[0] < s.pos ? 'L' : 'R';
        const far = [0, 1, 2].filter((l) => !danger(l, 1)); if (far.length) return far[0] < s.pos ? 'L' : 'R';
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Esquiva y no frenes', deco: ['🏎️', '🚗', '🧱', '🏁', '⌚', '💥'], bg: ['#202418', '#0f120b'],
    music: { mode: 'major', bpm: 140, wave: 'square', style: 'drive', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Brick Racer', tag: 'Dodge and keep going', help: 'Your car races at the bottom of the road and the others come at you in three lanes, one step at a time. Change lane with <b>◀</b> and <b>▶</b> before they reach you. There is always a free lane. Every car you dodge is a point. Three crashes and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ change lane.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ cambian de carril.',
    id: 'carreras', title: 'Carreras de ladrillos', emoji: '🏎️', color: '#f06595', origin: 'Brick Game (9999 in 1) / Car Racing LCD',
    help: 'Tu coche corre abajo y los demás bajan hacia ti por tres carriles, a saltos. Cambia de carril con <b>◀</b> y <b>▶</b> antes de que te alcancen. Siempre hay un carril libre. Cada coche que esquivas es un punto. Con tres choques se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
  // los coches de ladrillos: una cruz de cuadritos, como en las maquinitas de ladrillos
  function car(me) {
    const M = me ? ['.#.', '###', '.#.', '#.#'] : ['#.#', '.#.', '###', '.#.'];
    return (ctx, x, y, k, color, hd) => { const c = 4.6 * k; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) if (M[r][q] === '#') { const px = x + (q - 1.5) * c, py = y + (r - 2) * c; ctx.fillStyle = hd ? (me ? '#ffd43b' : '#ff6b6b') : color; ctx.fillRect(px + 0.5 * k, py + 0.5 * k, c - k, c - k); if (hd) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(px + 0.5 * k, py + 0.5 * k, c - k, 1.2 * k); } else { ctx.fillStyle = 'rgba(201,211,166,.5)'; ctx.fillRect(px + 1.6 * k, py + 1.6 * k, c - 3.2 * k, c - 3.2 * k); ctx.fillStyle = color; ctx.fillRect(px + 2.1 * k, py + 2.1 * k, c - 4.2 * k, c - 4.2 * k); } } };
  }
  function bar(ctx, x, y, k, color, hd) { ctx.fillStyle = hd ? '#f8f9fa' : color; ctx.fillRect(x - 1.5 * k, y - 4.5 * k, 3 * k, 9 * k); }
})();
