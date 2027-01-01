// El domador|#3a2a12
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // 4 jaulas (0 arriba izq · 1 abajo izq · 2 arriba der · 3 abajo der) con un león en cada una. Los leones empujan la
  // puerta (3 pasos); el domador, con la silla, los devuelve al fondo al ponerse en su puerta. Si uno sale, es un fallo.
  const CY = [48, 92], CXL = [12, 30, 48], CXR = [188, 170, 152];
  const cell = (n, j) => [(n >> 1 ? CXR : CXL)[j], CY[n % 2]];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('EL DOMADOR', 'LION TAMER'), shell: '#e8590c', cap: 30, stack: true,
      buttons: [{ id: 'UL', side: 'l', label: '▲' }, { id: 'DL', side: 'l', label: '▼' }, { id: 'UR', side: 'r', label: '▲' }, { id: 'DR', side: 'r', label: '▼' }],
      keys(k, s) { const side = s.pos >> 1, row = s.pos % 2; return ({ ArrowUp: side ? 'UR' : 'UL', ArrowDown: side ? 'DR' : 'DL', ArrowLeft: row ? 'DL' : 'UL', ArrowRight: row ? 'DR' : 'UR' })[k]; },
      segs(S) {
        for (let n = 0; n < 4; n++) { for (let j = 0; j < 3; j++) { const [x, y] = cell(n, j); S('l' + n + '_' + j, x, y, '🦁', 14, { flip: n >> 1 === 1 }); } const [x, y] = cell(n, 2); S('t' + n, x + (n >> 1 ? -26 : 26), y, '🪑', 13, { flip: n >> 1 === 0 }); S('o' + n, x + (n >> 1 ? -12 : 12), y - 12, '💢', 9); }
        S('man0', 86, 70, '🤠', 20); S('man1', 114, 70, '🤠', 20); S('run', 100, 112, '🏃', 10);
      },
      decor(V, hd) {
        for (let n = 0; n < 4; n++) { const [x, y] = cell(n, 0), x2 = (n >> 1 ? CXR : CXL)[2] + (n >> 1 ? -8 : 8); for (let i = 0; i < 4; i++) V.line(Math.min(x, x2) - 6, y - 12 + i * 8, Math.max(x, x2) + 6, y - 12 + i * 8, hd ? 1.5 : 0.8, hd ? '#868e96' : undefined); }
        V.emoji('🎪', 100, 22, 18, hd ? 1 : 0.35); if (hd) V.rect(0, 112, 200, 8, '#c2a16b'); else V.line(0, 112, 200, 112, 1);
      },
      scene(V) { V.ctx.fillStyle = V.grad('#ffe8cc', '#ffa94d'); V.ctx.fillRect(0, 0, 9999, 9999); for (let x = 0; x < 200; x += 24) V.rect(x, 0, 12, 14, 'rgba(201,42,42,.35)'); },
      init(s) { s.pos = 0; s.lion = [0, 0, 0, 0]; s.t = 0; s.run = 0; s.push = -1; },
      beat(g) { return Math.max(0.24, 0.5 - g.lv * 0.008); },
      goal(g) { return 30 + Math.min(40, Math.floor(g.lv * 1.2)); },
      tick(s, g) {
        s.t++; s.run = 0; s.push = -1;
        // empujan uno o dos leones; solo puede haber uno a punto de salir (paso 2) a la vez
        const moves = 1 + (Math.random() < Math.min(0.55, g.lv * 0.02) ? 1 : 0);
        for (let m = 0; m < moves; m++) {
          const n = Math.floor(Math.random() * 4); if (n === s.pos) continue;
          if (s.lion[n] === 2) { s.lion[n] = 0; s.run = 1; L.miss(s, g, ['l' + n + '_2', 'run']); return; }
          if (s.lion[n] === 1 && s.lion.some((v, i) => i !== n && v === 2)) continue;
          s.lion[n]++;
        }
      },
      afterMiss(s) { s.lion = [0, 0, 0, 0]; },
      press(s, g, id) {
        s.pos = { UL: 0, DL: 1, UR: 2, DR: 3 }[id];
        if (s.lion[s.pos] > 0) { L.score(s, g, s.lion[s.pos]); s.lion[s.pos] = 0; s.push = s.pos; }
      },
      lit(s) { const o = ['t' + s.pos, 'man' + (s.pos >> 1)]; for (let n = 0; n < 4; n++) o.push('l' + n + '_' + s.lion[n]); if (s.push >= 0) o.push('o' + s.push); if (s.run) o.push('run'); return o; },
      ai(s) { let best = -1, bv = 0; for (let n = 0; n < 4; n++) if (n !== s.pos && s.lion[n] > bv) { bv = s.lion[n]; best = n; } return bv >= 1 && best >= 0 ? ['UL', 'DL', 'UR', 'DR'][best] : null; },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no se escape ningún león', deco: ['🦁', '🤠', '🪑', '🎪', '⌚', '💢'], bg: ['#3a2a12', '#1c1409'],
    music: { mode: 'major', bpm: 126, wave: 'square', style: 'march', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Lion Tamer', tag: 'No lion gets out', help: 'Four lions keep pushing the doors of their cages, one step at a time. Use the four buttons (<b>▲ ▼</b> on each side) to put the tamer and his chair at the door of the lion that is closest to getting out: the further it got, the more points for pushing it back. If one gets all the way out, it is a miss. Three and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: 'Arrows choose the cage.', dict: {} },
    /*TV*/ tvHelp: 'Las flechas eligen la jaula.',
    id: 'domador', title: 'El domador', emoji: '🦁', color: '#ff922b', origin: 'Lion (Game & Watch, 1981)',
    help: 'Cuatro leones empujan sin parar la puerta de sus jaulas, paso a paso. Con los cuatro botones (<b>▲ ▼</b> a cada lado) pon al domador y su silla en la puerta del león que está más cerca de salir: cuanto más lejos haya llegado, más puntos por devolverlo al fondo. Si uno sale del todo, es un fallo. Con tres se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
