// El marinero forzudo|#0f2c4a
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // desde el balcón le tiran regalos por 3 columnas (4 pasos) y el marinero tiene que cogerlos; el matón aparece encima
  // de una columna (aviso) y al paso siguiente golpea: no estés ahí.
  const CX = [60, 100, 140], IY = [30, 48, 66, 84], GIFT = ['❤️', '🎵', '🌼'];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('EL MARINERO', 'THE SAILOR'), shell: '#1864ab', cap: 30,
      segs(S) {
        CX.forEach((x, c) => { IY.forEach((y, j) => S('g' + c + '_' + j, x, y, GIFT[c], 10)); S('p' + c, x, 100, '🧔', 18); S('w' + c, x, 40, '🦹', 16); S('h' + c, x, 86, '💥', 14); S('x' + c, x, 112, '💦', 9); });
      },
      decor(V, hd) { V.emoji('👩', 100, 12, 14, hd ? 1 : 0.5); if (hd) { V.rect(70, 18, 60, 3, '#f8f9fa'); V.rect(0, 110, 200, 10, '#1971c2'); V.emoji('⛵', 178, 100, 16); } else { V.line(70, 20, 130, 20, 1); for (let x = 0; x < 200; x += 14) V.line(x, 112, x + 7, 112, 1); V.emoji('⛵', 178, 100, 14, 0.4); } },
      scene(V) { V.ctx.fillStyle = V.grad('#74c0fc', '#e7f5ff', 0, 110); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('⚓', 22, 96, 12, 0.9); },
      init(s) { s.pos = 1; s.gifts = []; s.brute = null; s.t = 0; s.gap = 1; s.bgap = 4; s.lost = -1; },
      beat(g) { return Math.max(0.24, 0.52 - g.lv * 0.009); },
      goal(g) { return 12 + Math.min(24, Math.floor(g.lv * 0.7)); },
      tick(s, g) {
        s.t++; s.lost = -1;
        if (s.brute) { if (s.brute.st === 'warn') s.brute.st = 'hit'; else s.brute = null; }
        if (s.brute && s.brute.st === 'hit' && s.brute.c === s.pos) L.miss(s, g, ['h' + s.pos]);
        for (const x of s.gifts) { x.j++; if (x.j >= IY.length) { x.done = true; if (x.c === s.pos) L.score(s, g, 1); else { s.lost = x.c; L.miss(s, g, ['x' + x.c]); } } }
        s.gifts = s.gifts.filter((x) => !x.done);
        // el matón: nunca encima de la columna en la que cae un regalo justo cuando golpea
        if (!s.brute && --s.bgap <= 0 && g.lv >= 2) {
          const c = Math.floor(Math.random() * 3);
          if (!s.gifts.some((x) => x.c === c && x.j >= IY.length - 3)) { s.brute = { c, st: 'warn' }; s.bgap = Math.max(3, 8 - Math.floor(g.lv / 5)) + Math.floor(Math.random() * 4); }
        }
        const max = Math.min(4, 1 + Math.floor(g.lv / 4)); s.gap--;
        if (s.gap <= 0 && s.gifts.length < max) {
          const c = Math.floor(Math.random() * 3);
          if (!s.gifts.some((x) => x.j === 0) && !(s.brute && s.brute.c === c)) { s.gifts.push({ c, j: 0 }); s.gap = Math.max(1, 4 - Math.floor(g.lv / 8)) + Math.floor(Math.random() * 3); }
        }
      },
      afterMiss(s) { s.gifts = []; s.brute = null; s.gap = 2; s.bgap = 5; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 2) s.pos++; },
      lit(s) { const o = ['p' + s.pos]; for (const x of s.gifts) o.push('g' + x.c + '_' + x.j); if (s.brute) o.push(s.brute.st === 'warn' ? 'w' + s.brute.c : 'h' + s.brute.c); if (s.lost >= 0) o.push('x' + s.lost); return o; },
      ai(s) {
        const danger = (c) => s.brute && s.brute.c === c;
        const x = s.gifts.slice().sort((a, b) => b.j - a.j)[0];
        let want = x ? x.c : s.pos;
        if (danger(want) && !(x && x.j === IY.length - 1)) want = [0, 1, 2].filter((c) => !danger(c)).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
        if (want === s.pos) return null; return want < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Coge los regalos y esquiva al matón', deco: ['🧔', '❤️', '🦹', '⚓', '⌚', '🎵'], bg: ['#0f2c4a', '#071627'],
    music: { mode: 'major', bpm: 120, wave: 'square', style: 'march', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'The Strong Sailor', tag: 'Catch the gifts, dodge the bully', help: 'From the balcony she throws hearts, notes and flowers down three columns. Move the sailor with <b>◀ ▶</b> to catch every one. The bully shows up above a column and hits it on the next step: get out of that column in time. Dropping a gift or taking a hit is a miss. Three and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '◀ ▶ move.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ para moverte.',
    id: 'marinero', title: 'El marinero forzudo', emoji: '⚓', color: '#4dabf7', origin: 'Popeye (Game & Watch, 1981)',
    help: 'Desde el balcón le tiran corazones, notas y flores por tres columnas. Mueve al marinero con <b>◀ ▶</b> para cogerlos todos. El matón aparece encima de una columna y al paso siguiente golpea: sal de esa columna a tiempo. Dejar caer un regalo o llevarte un golpe es un fallo. Con tres se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
