// Invasores LCD|#14182b
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // 5 columnas: los marcianos bajan a saltos (6 pasos); el cañón dispara un misil que sube 2 pasos por cada paso del juego
  const CX = [36, 68, 100, 132, 164], AY = [20, 34, 48, 62, 76, 90], MY = [84, 70, 56, 42, 28, 14];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('INVASORES', 'INVADERS'), shell: '#1f2937', cap: 30,
      buttons: [{ id: 'L', side: 'l', label: '◀' }, { id: 'R', side: 'l', label: '▶' }, { id: 'A', side: 'r', label: '🔥' }],
      segs(S) {
        CX.forEach((x, c) => {
          AY.forEach((y, j) => S('a' + c + '_' + j, x, y, j % 2 ? '👾' : '👽', 13));
          MY.forEach((y, j) => S('m' + c + '_' + j, x, y, '', 0, { draw(ctx, cx, cy, k, color, hd) { ctx.fillStyle = hd ? '#ffe066' : color; ctx.fillRect(cx - 1.4 * k, cy - 4 * k, 2.8 * k, 8 * k); } }));
          S('s' + c, x, 104, '🚀', 15, { rot: -Math.PI / 4 });
          S('x' + c, x, AY[3], '💥', 13);
        });
      },
      decor(V, hd) { if (hd) V.rect(0, 114, 200, 6, '#5f3dc4'); else V.line(0, 114, 200, 114, 1.2); },
      scene(V) { V.ctx.fillStyle = V.grad('#0b1026', '#2b1d5c'); V.ctx.fillRect(0, 0, 9999, 9999); for (let i = 0; i < 18; i++) V.rect((i * 37) % 200, (i * 23) % 100, 1.2, 1.2, 'rgba(255,255,255,.7)'); V.emoji('🪐', 182, 18, 12, 0.8); },
      init(s) { s.pos = 2; s.al = []; s.mis = null; s.t = 0; s.gap = 1; s.boom = null; },
      beat(g) { return Math.max(0.26, 0.6 - g.lv * 0.01); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++; s.boom = null;
        // el misil sube dos pasos y puede dar a un marciano por el camino
        if (s.mis) for (let st = 0; st < 2 && s.mis; st++) { s.mis.j++; hitCheck(s, g); if (s.mis && s.mis.j >= MY.length) s.mis = null; }
        for (const a of s.al) { if (s.t % a.slow) continue; a.j++; if (a.j >= AY.length) { a.dead = true; L.miss(s, g, ['s' + s.pos]); } }
        if (s.mis) hitCheck(s, g);
        s.al = s.al.filter((a) => !a.dead);
        const max = Math.min(5, 1 + Math.floor(g.lv / 4)); s.gap--;
        if (s.gap <= 0 && s.al.length < max) { const c = Math.floor(Math.random() * 5); if (!s.al.some((a) => a.c === c && a.j < 2)) { s.al.push({ c, j: 0, slow: g.lv < 6 ? 2 : Math.random() < 0.5 ? 2 : 1 }); s.gap = Math.max(2, 6 - Math.floor(g.lv / 6)) + Math.floor(Math.random() * 3); } }
      },
      afterMiss(s) { s.al = []; s.mis = null; s.gap = 2; },
      press(s, g, id) {
        if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 4) s.pos++;
        if (id === 'A' && !s.mis) { s.mis = { c: s.pos, j: 0 }; L.beep('move'); hitCheck(s, g); }
      },
      lit(s) { const o = ['s' + s.pos]; for (const a of s.al) o.push('a' + a.c + '_' + a.j); if (s.mis) o.push('m' + s.mis.c + '_' + s.mis.j); if (s.boom) o.push(s.boom); return o; },
      ai(s) {
        const low = s.al.slice().sort((a, b) => b.j - a.j)[0]; if (!low) return null;
        if (low.c !== s.pos) return low.c < s.pos ? 'L' : 'R';
        return s.mis ? null : 'A';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no aterrice ni uno', deco: ['👾', '👽', '🚀', '💥', '⌚', '🪐'], bg: ['#14182b', '#080a14'],
    music: { mode: 'minor', bpm: 128, wave: 'square', style: 'arcade', root: 57 }, voice: { wave: 'square', mul: 1, echo: 0.15 },
    /*EN*/ en: { title: 'LCD Invaders', tag: 'Not a single one lands', help: 'Invaders come down in five columns, one step at a time. Move the cannon with <b>◀</b> and <b>▶</b> and fire with <b>🔥</b>: the missile goes up its column and only one can fly at a time, so aim before you shoot. If an invader reaches the ground you lose a life. Three and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move · OK fires.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven · OK dispara.',
    id: 'invasores', title: 'Invasores LCD', emoji: '👾', color: '#9775fa', origin: 'Space Invaders LCD (Epoch, 1980) / Galaxy Invader',
    help: 'Los marcianos bajan por cinco columnas, a saltos. Mueve el cañón con <b>◀</b> y <b>▶</b> y dispara con <b>🔥</b>: el misil sube por su columna y solo puede haber uno en el aire, así que apunta antes de disparar. Si un marciano llega al suelo, pierdes una vida. Con tres se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
  function hitCheck(s, g) {
    const m = s.mis; if (!m) return;
    const my = MY[Math.min(m.j, MY.length - 1)];
    const a = s.al.find((a) => a.c === m.c && Math.abs(AY[a.j] - my) <= 8);
    if (a) { a.dead = true; s.al = s.al.filter((x) => x !== a); s.mis = null; s.boom = 'x' + a.c; L.score(s, g, 1, CX[a.c], AY[a.j]); }
  }
})();
