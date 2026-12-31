// Malabares|#2a2038
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // tres órbitas (0 dentro · 1 en medio · 2 fuera); cada bola va de la mano izquierda a la derecha y vuelve.
  // Con el malabarista en la posición p, la mano izquierda coge en la órbita p y la derecha en la órbita 2 - p.
  const HALF = [4, 6, 8];
  const LX = (o) => 100 - 20 - o * 20, RX = (o) => 100 + 20 + o * 20, HY = 88;
  function ballPt(o, i) { const n = HALF[o], goRight = i < n, t = (goRight ? i : i - n) / n, a = goRight ? LX(o) : RX(o), b = goRight ? RX(o) : LX(o); return [a + (b - a) * t, HY - 4 - (60 - o * 18) * 4 * t * (1 - t) * 0.6 - 6]; }
  const need = (o, i) => i === 0 ? o : i === HALF[o] ? 2 - o : null;   // posición del malabarista que hace falta en ese paso
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('MALABARES', 'JUGGLER'), shell: '#9c36b5', cap: 30,
      segs(S) {
        for (let o = 0; o < 3; o++) for (let i = 0; i < 2 * HALF[o]; i++) { const [x, y] = ballPt(o, i); S('b' + o + '_' + i, x, y, '⚾', 9); }
        for (let p = 0; p < 3; p++) { S('hl' + p, LX(p), HY + 4, '✋', 11, { flip: true }); S('hr' + p, RX(2 - p), HY + 4, '✋', 11); }
        S('fl', 40, 112, '💫', 9); S('fr', 160, 112, '💫', 9);
      },
      decor(V, hd) { V.emoji('🤹', 100, 100, 26, hd ? 1 : 0.55); if (hd) V.rect(0, 114, 200, 6, '#862e9c'); else V.line(0, 114, 200, 114, 1); },
      scene(V) { V.ctx.fillStyle = V.grad('#3b1f5c', '#7048e8'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('⭐', 30, 20, 8, 0.8); V.emoji('⭐', 170, 26, 7, 0.7); V.emoji('🎪', 178, 98, 18, 0.9); },
      init(s, g) { s.pos = 1; s.balls = []; s.t = 0; s.gap = 2; s.fall = null; },
      beat(g) { return Math.max(0.24, 0.5 - g.lv * 0.008); },
      goal(g) { return 16 + Math.min(30, g.lv); },
      tick(s, g) {
        s.t++; s.fall = null;
        for (const b of s.balls) { b.i = (b.i + 1) % (2 * HALF[b.o]); const n = need(b.o, b.i); if (n != null) { if (n === s.pos) L.score(s, g, 1); else { s.fall = b.i === 0 ? 'fl' : 'fr'; L.miss(s, g, [s.fall]); } } }
        // otra bola, si cabe sin que dos caigan a la vez en manos que piden posiciones distintas
        const max = g.lv < 4 ? 2 : 3; s.gap--;
        if (s.gap <= 0 && s.balls.length < max) {
          const free = [0, 1, 2].filter((o) => !s.balls.some((b) => b.o === o));
          for (const o of free.sort(() => Math.random() - 0.5)) {
            let ok = true;
            for (let t = 1; t <= 48 && ok; t++) { const want = new Set(); for (const b of s.balls.concat([{ o, i: HALF[o] * 2 - 2 }])) { const n = need(b.o, (b.i + t) % (2 * HALF[b.o])); if (n != null) want.add(n); } if (want.size > 1) ok = false; }
            if (ok) { s.balls.push({ o, i: HALF[o] * 2 - 2 }); break; }
          }
          s.gap = 6;
        }
      },
      afterMiss(s) { s.balls = []; s.gap = 2; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 2) s.pos++; },
      lit(s) { const o = ['hl' + s.pos, 'hr' + s.pos]; for (const b of s.balls) o.push('b' + b.o + '_' + b.i); if (s.fall) o.push(s.fall); return o; },
      ai(s) {
        let best = null; for (const b of s.balls) for (let t = 1; t < 2 * HALF[b.o]; t++) { const n = need(b.o, (b.i + t) % (2 * HALF[b.o])); if (n != null) { if (!best || t < best.t) best = { t, n }; break; } }
        if (!best || best.n === s.pos) return null; return best.n < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que ninguna bola toque el suelo', deco: ['🤹', '⚾', '✋', '🎪', '⌚', '⭐'], bg: ['#2a2038', '#140f1c'],
    music: { mode: 'major', bpm: 132, wave: 'square', style: 'arcade', root: 64 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Juggler', tag: 'No ball touches the floor', help: 'The juggler keeps up to three balls in the air, each one on its own arc. With <b>◀</b> and <b>▶</b> you move both arms at once: when the left hand goes out, the right hand comes in. Be under every ball when it comes down. It was the very first of these handhelds. Three drops and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move the arms.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven los brazos.',
    id: 'malabares', title: 'Malabares', emoji: '🤹', color: '#da77f2', origin: 'Ball (Game & Watch, 1980)',
    help: 'El malabarista mantiene hasta tres bolas en el aire, cada una en su arco. Con <b>◀</b> y <b>▶</b> mueves los dos brazos a la vez: cuando la mano izquierda sale hacia fuera, la derecha entra. Ponte debajo de cada bola cuando baje. Fue la primera de todas estas maquinitas. Con tres caídas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
