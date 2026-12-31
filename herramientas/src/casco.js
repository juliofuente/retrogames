// Casco|#3b3024
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // el obrero cruza de la caseta (0) a la puerta (6); en los sitios 1 a 5 le caen herramientas en 4 pasos
  const WX = [14, 44, 72, 100, 128, 156, 186], DROP = [26, 46, 66, 86], TOOLS = ['🔨', '🔧', '⚙️', '🔩'];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('CASCO', 'HELMET'), shell: '#e8a20c', cap: 30,
      segs(S) {
        WX.forEach((x, i) => S('m' + i, x, 100, '👷', 16, { flip: true }));
        for (let c = 1; c <= 5; c++) DROP.forEach((y, j) => S('k' + c + '_' + j, WX[c], y, TOOLS[(c + j) % TOOLS.length], 11, { rot: j * 0.9 }));
        S('door', 190, 92, '', 0, { draw(ctx, x, y, k, color, hd) { ctx.fillStyle = hd ? '#8d5a3b' : color; ctx.fillRect(x - 9 * k, y - 18 * k, 18 * k, 26 * k); if (hd) { ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x + 5 * k, y - 4 * k, 1.6 * k, 0, 7); ctx.fill(); } } });
        S('in', 190, 70, '✔️', 9); S('ouch', 100, 84, '💥', 10);
      },
      decor(V, hd) {
        if (hd) { V.rect(0, 112, 200, 8, '#868e96'); V.emoji('🏚️', 12, 92, 22); V.rect(181, 72, 18, 40, '#495057'); V.rect(30, 14, 140, 4, '#495057'); }
        else { V.line(0, 112, 200, 112, 1.2); V.emoji('🏚️', 12, 92, 20, 0.4); V.line(181, 72, 181, 112, 1); V.line(199, 72, 199, 112, 1); V.line(30, 16, 170, 16, 1.2); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#ffd8a8', '#fff4e6'); V.ctx.fillRect(0, 0, 9999, 9999); },
      init(s) { s.pos = 0; s.tools = []; s.open = 0; s.t = 0; s.inT = 0; s.gap = 2; },
      beat(g) { return Math.max(0.24, 0.55 - g.lv * 0.01); },
      goal(g) { return 6 + Math.min(14, Math.floor(g.lv * 0.45)); },
      tick(s, g) {
        s.t++; s.inT = 0;
        for (const t of s.tools) { t.j++; if (t.j >= DROP.length) { t.done = true; if (t.c === s.pos) { L.miss(s, g, ['m' + s.pos, 'ouch']); } } }
        s.tools = s.tools.filter((t) => !t.done);
        s.open = (s.t % 10) < 4 ? 1 : 0;   // la puerta se abre un rato de cada diez pasos
        const max = Math.min(5, 1 + Math.floor(g.lv / 4)); s.gap--;
        if (s.gap <= 0 && s.tools.length < max) {
          // nunca dos seguidas que dejen al obrero sin un sitio a salvo al lado
          const c = 1 + Math.floor(Math.random() * 5);
          if (!s.tools.some((t) => Math.abs(t.c - c) <= 1 && t.j <= 1)) { s.tools.push({ c, j: 0 }); s.gap = Math.max(1, 4 - Math.floor(g.lv / 8)) + Math.floor(Math.random() * 2); }
        }
      },
      afterMiss(s) { s.tools = []; s.gap = 2; },
      press(s, g, id) {
        if (id === 'L' && s.pos > 0) s.pos--;
        if (id === 'R') { if (s.pos < 5) s.pos++; else if (s.pos === 5 && s.open) { s.pos = 0; s.inT = 1; L.score(s, g, 1, 190, 70); } }
      },
      lit(s) { const o = ['m' + s.pos]; for (const t of s.tools) o.push('k' + t.c + '_' + t.j); if (!s.open) o.push('door'); if (s.inT) o.push('in'); return o; },
      ai(s) {
        // ¿le cae algo en el próximo paso a este sitio o al siguiente?
        const hit = (p) => s.tools.some((t) => t.c === p && t.j === DROP.length - 1), soon = (p) => s.tools.some((t) => t.c === p && t.j === DROP.length - 2);
        if (s.pos === 5) return s.open ? 'R' : (hit(5) ? 'L' : null);
        if (hit(s.pos)) return !hit(s.pos + 1) ? 'R' : 'L';
        if (!hit(s.pos + 1) && !soon(s.pos + 1)) return 'R';
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Cruza sin que te caiga nada', deco: ['👷', '🔨', '🔧', '🚪', '⌚', '⚙️'], bg: ['#3b3024', '#1c160f'],
    music: { mode: 'major', bpm: 124, wave: 'square', style: 'arcade', root: 61 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Helmet', tag: 'Cross without getting hit', help: 'Take the worker from the shed to the door on the other side with <b>◀</b> and <b>▶</b>. Tools keep falling from the scaffolding: step out of the way before they land. The door only opens for a moment every so often: wait next to it and go in when it opens. Three hits and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move the worker.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven al obrero.',
    id: 'casco', title: 'Casco', emoji: '👷', color: '#fcc419', origin: 'Helmet (Game & Watch, 1981)',
    help: 'Lleva al obrero de la caseta a la puerta del otro lado con <b>◀</b> y <b>▶</b>. Del andamio caen herramientas sin parar: apártate antes de que lleguen abajo. La puerta solo se abre un rato de vez en cuando: espera al lado y entra cuando se abra. Con tres golpes se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
