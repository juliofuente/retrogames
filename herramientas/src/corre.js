// Corre y salta|#173a5c
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // el corredor está fijo a la izquierda y todo viene por la derecha a saltos (8 pasos); ⤴ salta 2 pasos:
  // por encima de las setas y a por las estrellas que van en alto
  const XS = [190, 170, 150, 130, 110, 90, 70, 50], GY = 96, HY = 70;
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('CORRE Y SALTA', 'RUN & JUMP'), shell: '#e03131', cap: 30,
      buttons: [{ id: 'A', side: 'r', label: '⤴' }],
      keys(k) { return ({ ' ': 'A', ArrowUp: 'A', Enter: 'A', ArrowRight: 'A' })[k]; },
      segs(S) {
        XS.forEach((x, i) => { S('m' + i, x, GY, '🍄', 13); S('c' + i, x, HY, '⭐', 10); });
        S('run0', 50, GY - 2, '🏃', 17, { flip: true }); S('run1', 50, GY - 2, '🏃', 17, { flip: true, rot: 0.15 }); S('jump', 50, HY + 6, '🏃', 17, { flip: true, rot: -0.3 });
        for (let i = 0; i < 6; i++) S('g' + i, 10 + i * 36, 108, '', 0, { draw(ctx, x, y, k, color, hd) { ctx.fillStyle = hd ? '#8d5a3b' : color; ctx.fillRect(x - 8 * k, y, 16 * k, 3 * k); } });
        S('cl0', 150, 22, '☁️', 12); S('cl1', 80, 16, '☁️', 12); S('ouch', 50, 80, '💫', 10);
      },
      decor(V, hd) { if (hd) { V.rect(0, 106, 200, 14, '#c2701b'); V.emoji('🏰', 186, 40, 14, 0.8); } else V.line(0, 106, 200, 106, 1.2); },
      scene(V) { V.ctx.fillStyle = V.grad('#4dabf7', '#a5d8ff'); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.air = 0; s.ob = []; s.t = 0; s.gap = 3; },
      beat(g) { return Math.max(0.2, 0.44 - g.lv * 0.008); },
      goal(g) { return 15 + Math.min(30, g.lv); },
      tick(s, g) {
        s.t++;
        for (const o of s.ob) { o.i++; if (o.i === XS.length - 1) { if (o.k === 'm' && !s.air) { o.done = true; L.miss(s, g, ['ouch']); } else if (o.k === 'c' && s.air) { o.done = true; L.score(s, g, 1, 50, HY); } } if (o.i >= XS.length) { o.done = true; if (o.k === 'm') L.score(s, g, 1); } }
        s.ob = s.ob.filter((o) => !o.done);
        if (s.air) s.air--;
        s.gap--;
        if (s.gap <= 0) {
          // una seta (a veces con estrella encima), o una estrella sola; nunca dos setas tan juntas que no dé tiempo a caer y volver a saltar
          const r = Math.random();
          if (r < 0.65) { s.ob.push({ k: 'm', i: 0 }); if (Math.random() < 0.35) s.ob.push({ k: 'c', i: 0 }); s.gap = Math.max(3, 6 - Math.floor(g.lv / 6)) + Math.floor(Math.random() * 3); }
          else { s.ob.push({ k: 'c', i: 0 }); s.gap = 3 + Math.floor(Math.random() * 2); }
        }
      },
      afterMiss(s) { s.ob = []; s.air = 0; s.gap = 3; },
      press(s, g, id) { if (id === 'A' && !s.air) { s.air = 2; L.beep('move'); } },
      lit(s) { const o = [s.air ? 'jump' : 'run' + (s.t % 2)]; for (const x of s.ob) if (x.i < XS.length) o.push(x.k + x.i); for (let i = 0; i < 6; i++) if ((i + s.t) % 3 === 0) o.push('g' + i); o.push('cl' + (s.t >> 2) % 2); return o; },
      ai(s) { if (s.air) return null; return s.ob.some((o) => o.i === XS.length - 2) ? 'A' : null; },
    }),
    /*THEME*/ home: 'index.html', tag: 'Salta las setas y coge las estrellas', deco: ['🏃', '🍄', '⭐', '🏰', '⌚', '☁️'], bg: ['#173a5c', '#0b1d2e'],
    music: { mode: 'major', bpm: 150, wave: 'square', style: 'drive', root: 64 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Run & Jump', tag: 'Jump the mushrooms, grab the stars', help: 'The runner never stops and everything comes from the right, one step at a time. Press <b>⤴</b> (or tap anywhere) to jump over the mushrooms: you stay in the air for two steps. Stars come high: jump to grab them. Every mushroom you clear and every star is a point. Three bumps and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'OK jumps.', dict: {} },
    /*TV*/ tvHelp: 'OK salta.',
    id: 'corre', title: 'Corre y salta', emoji: '🍄', color: '#ff6b6b', origin: 'Super Mario Bros. (Game & Watch, 1986)',
    help: 'El corredor no para y todo le llega por la derecha, a saltos. Pulsa <b>⤴</b> (o toca en cualquier sitio) para saltar por encima de las setas: estás en el aire dos pasos. Las estrellas vienen por arriba: salta para cogerlas. Cada seta saltada y cada estrella es un punto. Con tres golpes se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
