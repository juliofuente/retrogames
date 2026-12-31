// Incendio|#3a2f28
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // la trayectoria de los que saltan: de la ventana al primer rebote, tres botes y a la ambulancia
  function path() {
    const a = L.arc(26, 34, 48, 92, 34, 4), b = L.arc(48, 92, 100, 92, 30, 6), c = L.arc(100, 92, 152, 92, 34, 6), d = L.arc(152, 92, 178, 84, 58, 4);
    return a.concat(b.slice(1), c.slice(1), d.slice(1));
  }
  let P = null, BOUNCE = null;   // índices de la trayectoria en los que hay que poner la lona: 0, 1, 2
  const LONA = [48, 100, 152];
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('INCENDIO', 'FIRE RESCUE'), shell: '#b3261e', cap: 30,
      segs(S) {
        const L0 = Arcade.lcd.L; P = path(); BOUNCE = {};
        [4, 10, 16].forEach((i, n) => { BOUNCE[i] = n; });
        P.forEach(([x, y], i) => S('p' + i, x, y, '🤸', 13, { rot: (i % 4) * Math.PI / 2 }));
        LONA.forEach((x, n) => {
          S('t' + n, x, 101, '', 0, { draw(ctx, cx, cy, kk, color, hd) {
            const w = 24 * kk; ctx.lineCap = 'round';
            ctx.strokeStyle = hd ? '#f8f9fa' : color; ctx.lineWidth = 3 * kk; ctx.beginPath(); ctx.moveTo(cx - w / 2, cy - 4 * kk); ctx.quadraticCurveTo(cx, cy, cx + w / 2, cy - 4 * kk); ctx.stroke();
            L0.icon(ctx, '👷', cx - w / 2 - 4 * kk, cy + 2 * kk, 14 * kk, color, hd, false); L0.icon(ctx, '👷', cx + w / 2 + 4 * kk, cy + 2 * kk, 14 * kk, color, hd, true);
          } });
          S('f' + n, x, 112, '😵', 10);
        });
        S('in', 186, 90, '🙌', 9);
      },
      decor(V, hd, s) {
        if (hd) { V.rect(0, 10, 30, 105, '#8d5a3b'); for (let r = 0; r < 4; r++) V.rect(5, 18 + r * 22, 12, 12, r === 0 ? '#ffd43b' : '#ffe8a3', 2); V.emoji('🔥', 12, 10, 14); V.emoji('🔥', 24, 22, 10); V.emoji('🚑', 186, 100, 28); V.rect(0, 114, 200, 6, '#495057'); }
        else { V.rect(0, 12, 30, 1.2); V.line(30, 12, 30, 114, 1.2); for (let r = 0; r < 4; r++) V.line(5, 18 + r * 22, 17, 18 + r * 22, 1); V.emoji('🔥', 12, 9, 12, 0.55); V.emoji('🚑', 186, 100, 26, 0.55); V.line(0, 114, 200, 114, 1.2); }
      },
      scene(V) { V.ctx.fillStyle = V.grad('#ff9a5c', '#ffd8a8'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('☁️', 80, 20, 16, 0.8); V.emoji('☁️', 140, 14, 12, 0.7); },
      init(s, g) { s.j = []; s.t = 0; s.pos = 1; s.gap = 0; },
      beat(g) { return Math.max(0.22, 0.5 - g.lv * 0.01); },
      goal(g) { return 6 + Math.min(20, Math.floor(g.lv / 2)); },
      tick(s, g) {
        s.t++;
        for (const j of s.j) j.i++;
        for (const j of s.j) {
          const b = BOUNCE[j.i];
          if (b != null && b !== s.pos) { L.miss(s, g, ['p' + j.i, 'f' + b]); j.dead = true; }
          if (j.i >= P.length) { j.done = true; L.score(s, g, 1, 186, 86); }
        }
        s.j = s.j.filter((j) => !j.dead && !j.done);
        // sale otro por la ventana (más a menudo con el nivel), sin pisar a los que ya van
        const lv = g.lv, every = Math.max(4, 9 - Math.floor(lv / 3)), max = Math.min(5, 2 + Math.floor(lv / 5));
        s.gap--;
        // cada bote tiene que dejar tiempo para llevar la lona: entre dos botes en sitios distintos, tantos pasos como sitios haya que moverse
        const B = [4, 10, 16], fits = s.j.every((j) => j.i >= 3 && B.every((b) => b <= j.i || B.every((b2) => { const dp = Math.abs(BOUNCE[b] - BOUNCE[b2]); return !dp || Math.abs((b - j.i) - b2) >= dp; })));
        if (s.gap <= 0 && s.j.length < max && fits) { s.j.push({ i: 0 }); s.gap = every + Math.floor(Math.random() * 4); }
      },
      afterMiss(s) { s.j = []; s.gap = 3; },
      press(s, g, id) { if (id === 'L' && s.pos > 0) s.pos--; if (id === 'R' && s.pos < 2) s.pos++; },
      lit(s) { const o = ['t' + s.pos]; for (const j of s.j) o.push('p' + j.i); if (s.t % 2) o.push('in'); return o; },
      ai(s) {
        let best = null;
        for (const j of s.j) for (const i in BOUNCE) { const d = i - j.i; if (d >= 0 && (!best || d < best.d)) best = { d, b: BOUNCE[i] }; }
        if (!best || best.b === s.pos) return null;
        return best.b < s.pos ? 'L' : 'R';
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Que no toque el suelo nadie', deco: ['🔥', '🤸', '👷', '🚑', '⌚', '🏢'], bg: ['#3a2f28', '#1d1612'],
    music: { mode: 'major', bpm: 120, wave: 'square', style: 'arcade', root: 60 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'Fire Rescue', tag: 'Nobody touches the ground', help: 'People jump out of the burning building. Move the two firefighters and their trampoline with <b>◀</b> and <b>▶</b> so everyone bounces three times and lands in the ambulance. Everything moves in steps, like on the old LCD handhelds. Three misses and it is over. The <b>LCD ⇄ HD</b> switch changes between the classic handheld and the modern look.', tvHelp: '◀ ▶ move the trampoline.', dict: {} },
    /*TV*/ tvHelp: '◀ ▶ mueven la lona.',
    id: 'incendio', title: 'Incendio', emoji: '🔥', color: '#ff6b3d', origin: 'Fire (Game & Watch, 1980)',
    help: 'La gente salta del edificio en llamas. Mueve a los dos bomberos y su lona con <b>◀</b> y <b>▶</b> para que todos boten tres veces y lleguen a la ambulancia. Todo se mueve a saltos, como en las maquinitas de cristal líquido. Con tres fallos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia entre la maquinita clásica y la vista moderna.',
  });
})();
