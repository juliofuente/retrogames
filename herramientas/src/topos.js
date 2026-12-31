// Topos|#26301c
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // 5 agujeros; los topos suben en 3 pasos. El jardinero está entre dos agujeros (4 sitios) y su martillo cubre los dos.
  const HX = [32, 66, 100, 134, 168], MY = [108, 96, 84];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('TOPOS', 'MOLES'), shell: '#5c940d', cap: 30,
      segs(S) {
        HX.forEach((x, h) => { MY.forEach((y, j) => S('t' + h + '_' + j, x, y, '🐹', 12)); S('b' + h, x, 74, '💥', 12); S('e' + h, x, 58, '🌷', 9); });
        for (let p = 0; p < 4; p++) { const x = (HX[p] + HX[p + 1]) / 2; S('m' + p, x, 46, '👴', 18); S('hl' + p, HX[p] + 4, 66, '🔨', 13, { flip: true }); S('hr' + p, HX[p + 1] - 4, 66, '🔨', 13); }
      },
      decor(V, hd) { HX.forEach((x) => { if (hd) V.rect(x - 9, 100, 18, 4, '#5f3a1e', 2); else V.line(x - 9, 102, x + 9, 102, 1.2); }); if (hd) V.rect(0, 112, 200, 8, '#8d5a3b'); else V.line(0, 112, 200, 112, 1); },
      scene(V) { V.ctx.fillStyle = V.grad('#b2f2bb', '#69db7c'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('🌼', 16, 30, 9, 0.9); V.emoji('🌼', 186, 24, 9, 0.9); },
      init(s) { s.pos = 1; s.moles = []; s.t = 0; s.gap = 1; s.bonk = -1; s.ate = -1; },
      beat(g) { return Math.max(0.22, 0.5 - g.lv * 0.009); },
      goal(g) { return 14 + Math.min(26, Math.floor(g.lv * 0.8)); },
      tick(s, g) {
        s.t++; s.bonk = -1; s.ate = -1;
        for (const m of s.moles) { m.j++; if (m.j >= MY.length) { m.done = true; if (m.h === s.pos || m.h === s.pos + 1) { s.bonk = m.h; L.score(s, g, 1, HX[m.h], 74); } else { s.ate = m.h; L.miss(s, g, ['e' + m.h]); } } }
        s.moles = s.moles.filter((m) => !m.done);
        const max = Math.min(5, 1 + Math.floor(g.lv / 3)); s.gap--;
        if (s.gap <= 0 && s.moles.length < max) {
          const h = Math.floor(Math.random() * 5);
          // los que salen a la vez tienen que caber bajo el mismo martillo
          if (!s.moles.some((m) => m.h === h) && s.moles.every((m) => m.j !== 0 || Math.abs(m.h - h) <= 1)) { s.moles.push({ h, j: 0 }); s.gap = Math.max(1, 3 - Math.floor(g.lv / 10)) + Math.floor(Math.random() * 3); }
        }
      },
      afterMiss(s) { s.moles = []; s.gap = 2; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 3) s.pos++; },
      lit(s) {
        const o = ['m' + s.pos]; const hit = s.bonk;
        o.push(hit === s.pos ? 'hl' + s.pos : hit === s.pos + 1 ? 'hr' + s.pos : (s.t % 2 ? 'hl' + s.pos : 'hr' + s.pos));
        for (const m of s.moles) o.push('t' + m.h + '_' + m.j); if (s.bonk >= 0) o.push('b' + s.bonk); if (s.ate >= 0) o.push('e' + s.ate); return o;
      },
      ai(s) {
        const m = s.moles.slice().sort((a, b) => b.j - a.j)[0]; if (!m) return null;
        if (m.h === s.pos || m.h === s.pos + 1) return null; return m.h < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no se coman el jardín', deco: ['🐹', '🔨', '👴', '🌷', '⌚', '💥'], bg: ['#26301c', '#11160c'],
    music: { mode: 'major', bpm: 130, wave: 'square', style: 'arcade', root: 62 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Moles', tag: 'Save the garden', help: 'Moles climb up through five holes in the garden. The gardener stands between two holes and his hammers cover both: move him with <b>◀</b> and <b>▶</b> so he is over every mole when it pops out. If one gets out, it eats a flower. Three flowers lost and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move the gardener.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven al jardinero.',
    id: 'topos', title: 'Topos', emoji: '🐹', color: '#94d82d', origin: 'Vermin (Game & Watch, 1980)',
    help: 'Los topos suben por cinco agujeros del jardín. El jardinero está entre dos agujeros y sus martillos llegan a los dos: muévelo con <b>◀</b> y <b>▶</b> para estar encima de cada topo cuando asome. Si se escapa uno, se come una flor. Con tres flores perdidas se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
