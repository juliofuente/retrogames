// El gorila del andamio|#2a1d17
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // un camino de 16 sitios por tres vigas (abajo → escalera derecha → en medio → escalera izquierda → arriba);
  // los barriles bajan por el mismo camino. ▶ avanza, ◀ retrocede, ⤴ salta (2 pasos en el aire).
  const PATH = [];
  for (let i = 0; i < 6; i++) PATH.push([22 + i * 30, 104]);
  for (let i = 0; i < 6; i++) PATH.push([172 - i * 30, 72]);
  for (let i = 0; i < 4; i++) PATH.push([22 + i * 30, 40]);
  const TOP = PATH.length - 1;
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('EL GORILA', 'THE APE'), shell: '#c92a2a', cap: 30,
      buttons: [{ id: 'L', side: 'l', label: '◀' }, { id: 'R', side: 'l', label: '▶' }, { id: 'A', side: 'r', label: '⤴' }],
      segs(S) {
        PATH.forEach(([x, y], i) => { const back = i >= 6 && i < 12; S('p' + i, x, y - 9, '🏃', 13, { flip: !back }); S('j' + i, x, y - 21, '🏃', 13, { flip: !back, rot: back ? 0.4 : -0.4 }); S('b' + i, x, y - 6, '🛢️', 10, { rot: i % 2 ? 0.5 : -0.5 }); });
        S('win', 150, 22, '💖', 10); S('ouch', 100, 116, '💫', 8);
      },
      decor(V, hd) {
        const c = hd ? '#e8590c' : undefined, w = hd ? 2.5 : 1.2;
        V.line(8, 106, 192, 106, w, c); V.line(8, 74, 192, 74, w, c); V.line(8, 42, 140, 42, w, c);
        V.line(186, 74, 186, 106, w, c); V.line(192, 74, 192, 106, w, c); V.line(8, 42, 8, 74, w, c); V.line(14, 42, 14, 74, w, c);
        V.emoji('🦍', 168, 28, 22, hd ? 1 : 0.55); V.emoji('👸', 136, 28, 12, hd ? 1 : 0.45);
      },
      scene(V) { V.ctx.fillStyle = V.grad('#1b1b3a', '#3d2a5c'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('🌙', 20, 16, 10, 0.9); },
      init(s) { s.p = 0; s.air = 0; s.bar = []; s.t = 0; s.gap = 2; s.win = 0; },
      beat(g) { return Math.max(0.26, 0.55 - g.lv * 0.009); },
      goal(g) { return 10 + Math.min(20, Math.floor(g.lv * 0.6)); },
      tick(s, g) {
        s.t++; s.win = 0;
        for (const b of s.bar) { b.i--; if (b.i < 0) b.done = true; else if (b.i === s.p) { if (s.air) { if (!b.jumped) { b.jumped = true; L.score(s, g, 1); } } else { b.done = true; L.miss(s, g, ['p' + s.p, 'ouch']); } } }
        s.bar = s.bar.filter((b) => !b.done);
        if (s.air) s.air--;
        const max = Math.min(5, 1 + Math.floor(g.lv / 4)); s.gap--;
        // un barril nuevo arriba, nunca pegado a otro: siempre da tiempo a saltarlos de uno en uno
        if (s.gap <= 0 && s.bar.length < max && !s.bar.some((b) => b.i >= TOP - 2)) { s.bar.push({ i: TOP + 1 }); s.gap = Math.max(3, 7 - Math.floor(g.lv / 6)) + Math.floor(Math.random() * 3); }
      },
      afterMiss(s) { s.p = 0; s.air = 0; s.bar = []; s.gap = 3; },
      press(s, g, id) {
        if (s.air) return;   // en el aire no se puede hacer nada
        if (id === 'A') { s.air = 2; L.beep('move'); return; }
        const np = s.p + (id === 'R' ? 1 : -1); if (np < 0) return;
        if (np > TOP) return;
        if (s.bar.some((b) => b.i === np)) { s.p = np; L.miss(s, g, ['p' + s.p, 'ouch']); return; }
        s.p = np;
        if (s.p === TOP) { s.win = 1; L.score(s, g, 3, 150, 22); s.p = 0; }
      },
      lit(s) { const o = [(s.air ? 'j' : 'p') + s.p]; for (const b of s.bar) if (b.i <= TOP) o.push('b' + b.i); if (s.win) o.push('win'); return o; },
      ai(s) {
        if (s.air) return null;
        const near = (d) => s.bar.some((b) => b.i === s.p + d);
        if (near(1)) return 'A';                        // viene encima: salta
        if (near(2) || near(3)) return null;            // espera a que llegue y salta
        return 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Salta los barriles y sube hasta arriba', deco: ['🦍', '🛢️', '🏃', '👸', '⌚', '💖'], bg: ['#2a1d17', '#140d0a'],
    music: { mode: 'major', bpm: 132, wave: 'square', style: 'arcade', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Scaffold Ape', tag: 'Jump the barrels and climb to the top', help: 'The ape at the top of the scaffolding keeps rolling barrels down the beams and ladders. Walk with <b>◀ ▶</b> and jump with <b>⤴</b> just when a barrel is about to reach you: you stay in the air for two steps. Every barrel you jump is a point and reaching the top is three more. If a barrel hits you, you lose a life. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ walk · OK jumps.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ andan · OK salta.',
    id: 'gorila', title: 'El gorila del andamio', emoji: '🦍', color: '#ff6b6b', origin: 'Donkey Kong (Game & Watch, 1982)',
    help: 'El gorila de lo alto del andamio no para de echar barriles por las vigas y las escaleras. Anda con <b>◀ ▶</b> y salta con <b>⤴</b> justo cuando un barril va a llegarte: estás en el aire dos pasos. Cada barril saltado es un punto y llegar arriba, tres más. Si te da un barril, pierdes una vida. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
