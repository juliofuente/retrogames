// Puente de tortugas|#123a33
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // el repartidor va de la orilla (0) a la otra orilla (6) por encima de 5 tortugas (1-5) y vuelve; cada viaje es un paquete
  const MX = [14, 44, 72, 100, 128, 156, 186], TY = 84;
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('TORTUGAS', 'TURTLE BRIDGE'), shell: '#0ca678', cap: 30,
      segs(S) {
        MX.forEach((x, i) => { S('m' + i, x, i === 0 || i === 6 ? 80 : 68, '🏃', 15, { flip: true }); S('mb' + i, x, i === 0 || i === 6 ? 80 : 68, '🏃', 15); S('pk' + i, x + 1, i === 0 || i === 6 ? 66 : 54, '📦', 9); });
        for (let i = 1; i <= 5; i++) { S('t' + i, MX[i], TY, '🐢', 22, { flip: i % 2 === 0 }); S('f' + i, MX[i] + 10, 104, '🐟', 9); S('sp' + i, MX[i], TY, '💦', 13); }
        S('ok', 186, 56, '✔️', 9); S('fall', 100, 108, '😵', 10);
      },
      decor(V, hd) {
        if (hd) { V.rect(0, 88, 28, 32, '#c2a16b'); V.rect(172, 88, 28, 32, '#c2a16b'); V.emoji('🏠', 14, 100, 16); V.emoji('🏪', 186, 100, 16); }
        else { V.line(0, 90, 28, 90, 1.2); V.line(172, 90, 200, 90, 1.2); V.emoji('🏠', 14, 104, 12, 0.4); V.emoji('🏪', 186, 104, 12, 0.4); for (let x = 32; x < 170; x += 12) V.line(x, 96, x + 6, 96, 0.8); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#a5d8ff', '#1c7ed6', 0, 120); V.ctx.fillRect(0, 0, 9999, 9999); V.rect(0, 0, 200, 60, 'rgba(255,255,255,.25)'); V.emoji('☁️', 60, 16, 12, 0.8); },
      init(s) { s.pos = 0; s.carry = true; s.dir = 1; s.tur = [0, 0, 0, 0, 0, 0]; s.t = 0; s.ok = 0; s.gap = 3; },
      beat(g) { return Math.max(0.25, 0.55 - g.lv * 0.009); },
      goal(g) { return 6 + Math.min(14, Math.floor(g.lv * 0.45)); },
      // cada tortuga: 0 arriba · 1-2 aviso (el pez se acerca) · 3-5 debajo del agua
      tick(s, g) {
        s.t++; s.ok = 0;
        for (let i = 1; i <= 5; i++) if (s.tur[i] > 0) { s.tur[i]++; if (s.tur[i] > 5) s.tur[i] = 0; }
        s.gap--;
        const busy = [1, 2, 3, 4, 5].filter((i) => s.tur[i] > 0).length, maxBusy = g.lv < 6 ? 1 : 2;
        if (s.gap <= 0 && busy < maxBusy) {
          // que nunca se hundan dos seguidas: siempre se puede esperar encima de la anterior
          const c = [1, 2, 3, 4, 5].filter((i) => !s.tur[i] && !s.tur[i - 1] && !(i < 5 && s.tur[i + 1]));
          if (c.length) { s.tur[c[Math.floor(Math.random() * c.length)]] = 1; s.gap = Math.max(1, 5 - Math.floor(g.lv / 6)) + Math.floor(Math.random() * 3); }
        }
        check(s, g);
      },
      afterMiss(s) { s.pos = s.dir > 0 ? 0 : 6; s.tur = [0, 0, 0, 0, 0, 0]; },
      press(s, g, id) {
        if (id === 'R' && s.pos < 6) s.pos++; if (id === 'L' && s.pos > 0) s.pos--;
        if (s.pos === 6 && s.carry) { s.carry = false; s.dir = -1; s.ok = 1; L.score(s, g, 1, 186, 56); }
        if (s.pos === 0 && !s.carry) { s.carry = true; s.dir = 1; }
        check(s, g);
      },
      lit(s) {
        const o = [(s.dir > 0 ? 'm' : 'mb') + s.pos]; if (s.carry) o.push('pk' + s.pos); if (s.ok) o.push('ok');
        for (let i = 1; i <= 5; i++) { if (s.tur[i] < 3) o.push('t' + i); if (s.tur[i] === 1 || s.tur[i] === 2) o.push('f' + i); if (s.tur[i] === 3) o.push('sp' + i); }
        return o;
      },
      ai(s) {
        const safe = (i, d) => { if (i <= 0 || i >= 6 || !s.tur[i]) return true; const f = s.tur[i] + d; return f < 3 || f > 5; };   // ¿sigue arriba dentro de d pasos?
        const next = s.pos + s.dir;
        const ok = (i) => safe(i, 0) && safe(i, 1), back = s.pos - s.dir;
        if (s.pos > 0 && s.pos < 6 && !safe(s.pos, 1)) { if (ok(next)) return s.dir > 0 ? 'R' : 'L'; if (ok(back)) return s.dir > 0 ? 'L' : 'R'; return null; }
        if (ok(next) && safe(next, 2)) return s.dir > 0 ? 'R' : 'L';
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Cruza el río por encima de las tortugas', deco: ['🐢', '🏃', '📦', '🐟', '⌚', '💦'], bg: ['#123a33', '#08201c'],
    music: { mode: 'major', bpm: 118, wave: 'square', style: 'arcade', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.15 },
    /*EN*/ en: { title: 'Turtle Bridge', tag: 'Cross the river on the turtles', help: 'Carry each parcel from your house to the shop on the other side, stepping on the backs of five turtles, and come back for the next one. Move with <b>◀</b> and <b>▶</b>. When a fish swims next to a turtle, that turtle dives after it a moment later: get off it in time and do not step on it while it is under the water. Three falls and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ para moverte.',
    id: 'tortugas', title: 'Puente de tortugas', emoji: '🐢', color: '#38d9a9', origin: 'Turtle Bridge (Game & Watch, 1982)',
    help: 'Lleva cada paquete de tu casa a la tienda del otro lado pisando el caparazón de cinco tortugas, y vuelve a por el siguiente. Muévete con <b>◀</b> y <b>▶</b>. Cuando un pez nada al lado de una tortuga, esa tortuga se sumerge un momento después a por él: bájate a tiempo y no la pises mientras está bajo el agua. Con tres caídas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
  function check(s, g) { if (s.pos >= 1 && s.pos <= 5 && s.tur[s.pos] >= 3) L.miss(s, g, ['m' + s.pos, 'mb' + s.pos, 'sp' + s.pos, 'fall']); }
})();
