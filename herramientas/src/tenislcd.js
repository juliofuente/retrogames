// Tenis LCD|#1d3320
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // la rival (izquierda) lanza la bola a una de 3 alturas; tú (derecha) tienes que estar a esa altura cuando llega.
  // La bola va en 5 pasos y vuelve en otros 5; con el nivel salen dos bolas a la vez.
  const N = 5, HY = [44, 70, 96], OX = 44, PX = 156;
  const inPt = (d, i) => { const t = (i + 1) / N; return [OX + (PX - OX) * t, 70 + (HY[d] - 70) * t - 36 * t * (1 - t)]; };
  const outPt = (d, i) => { const t = (i + 1) / N; return [PX - (PX - OX) * t, HY[d] + (70 - HY[d]) * t - 30 * t * (1 - t)]; };
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('TENIS', 'TENNIS'), shell: '#1971c2', cap: 30,
      buttons: [{ id: 'U', side: 'r', label: '▲' }, { id: 'D', side: 'r', label: '▼' }, { id: 'L', side: 'l', label: '▲' }, { id: 'R', side: 'l', label: '▼' }],
      stack: true,
      keys(k) { return ({ ArrowUp: 'U', ArrowDown: 'D', w: 'U', s: 'D' })[k]; },
      segs(S) {
        for (let d = 0; d < 3; d++) for (let i = 0; i < N; i++) { const [x, y] = inPt(d, i), [x2, y2] = outPt(d, i); S('i' + d + '_' + i, x, y, '🎾', 8); S('o' + d + '_' + i, x2, y2, '🎾', 8); }
        HY.forEach((y, d) => S('p' + d, PX + 18, y + 4, '🐕', 18, { flip: false }));
        S('opp', OX - 18, 70, '👧', 22); S('miss', PX + 10, 112, '💢', 9);
      },
      decor(V, hd) { if (hd) { V.rect(100, 34, 2, 76, '#f8f9fa'); V.rect(0, 110, 200, 10, '#2b8a3e'); } else { V.line(100, 40, 100, 110, 1); V.line(0, 110, 200, 110, 1.2); } },
      scene(V) { V.ctx.fillStyle = V.grad('#69db7c', '#2f9e44'); V.ctx.fillRect(0, 0, 9999, 9999); V.rect(10, 108, 180, 2, '#fff'); },
      init(s, g) { s.pos = 1; s.balls = []; s.t = 0; s.second = false; },
      beat(g) { return Math.max(0.18, 0.38 - g.lv * 0.007); },
      goal(g) { return 10 + Math.min(26, Math.floor(g.lv * 0.8)); },
      // cada bola: fase 'in' (hacia ti, pasos 0..N-1, a la altura d) u 'out' (de vuelta); al llegar a la rival, otra altura
      tick(s, g) {
        s.t++;
        if (!s.balls.length) s.balls.push({ ph: 'in', i: -1, d: Math.floor(Math.random() * 3) });
        if (g.lv >= 3 && s.balls.length === 1 && s.balls[0].ph === 'out' && s.balls[0].i === 0) s.balls.push({ ph: 'in', i: -1, d: Math.floor(Math.random() * 3) });   // la segunda, a destiempo
        for (const b of s.balls) {
          b.i++;
          if (b.ph === 'in' && b.i >= N) { if (b.d === s.pos) { L.score(s, g, 1); b.ph = 'out'; b.i = 0; } else { b.dead = true; L.miss(s, g, ['miss']); } }
          else if (b.ph === 'out' && b.i >= N) { b.ph = 'in'; b.i = 0; b.d = Math.floor(Math.random() * 3); }
        }
        s.balls = s.balls.filter((b) => !b.dead);
      },
      afterMiss(s) { s.balls = []; },
      press(s, g, id) { if ((id === 'U' || id === 'L') && s.pos > 0) s.pos--; if ((id === 'D' || id === 'R') && s.pos < 2) s.pos++; },
      lit(s) { const o = ['p' + s.pos, 'opp']; for (const b of s.balls) if (b.i >= 0 && b.i < N) o.push((b.ph === 'in' ? 'i' : 'o') + b.d + '_' + b.i); return o; },
      ai(s) {
        const b = s.balls.filter((x) => x.ph === 'in').sort((a, c) => c.i - a.i)[0]; if (!b) return null;
        if (b.d === s.pos) return null; return b.d < s.pos ? 'U' : 'D';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Devuelve todas las bolas', deco: ['🎾', '🐕', '👧', '🏆', '⌚', '💢'], bg: ['#1d3320', '#0e1a10'],
    music: { mode: 'major', bpm: 128, wave: 'square', style: 'arcade', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'LCD Tennis', tag: 'Return every ball', help: 'The girl on the other side of the net sends the ball high, in the middle or low. Move your dog up and down with <b>▲ ▼</b> so he is at that height when the ball arrives and he returns it. Later on there are two balls at once. Three missed balls and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '↑ ↓ move.', dict: {} },
    /*TV*/ tvHelp: '↑ ↓ para moverte.',
    id: 'tenislcd', title: 'Tenis LCD', emoji: '🎾', color: '#94d82d', origin: 'Snoopy Tennis / Tennis (Game & Watch, 1980-82)',
    help: 'La niña del otro lado de la red lanza la bola alta, por en medio o baja. Mueve a tu perro arriba y abajo con <b>▲ ▼</b> para estar a esa altura cuando llegue y que la devuelva. Más adelante hay dos bolas a la vez. Con tres bolas perdidas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
