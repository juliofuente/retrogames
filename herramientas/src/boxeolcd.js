// Boxeo LCD|#2b1a1a
// @lcd
(function () {
  const L = Arcade.lcd.L;
  // el rival avisa del golpe (guante arriba o abajo) y lo suelta al paso siguiente: hay que tener la guardia a esa altura.
  // Si lo paras, se queda grogui dos pasos: ¡golpe! con 👊.
  Arcade.game({
    ...Arcade.lcd({
      label: Arcade.T('BOXEO', 'BOXING'), shell: '#c92a2a', cap: 30, stack: true,
      buttons: [{ id: 'U', side: 'l', label: '▲' }, { id: 'D', side: 'l', label: '▼' }, { id: 'A', side: 'r', label: '👊' }],
      keys(k) { return ({ ArrowUp: 'U', ArrowDown: 'D', ' ': 'A', Enter: 'A', ArrowRight: 'A' })[k]; },
      segs(S) {
        S('face', 100, 44, '😠', 30); S('dizzy', 100, 44, '😵', 30); S('hurt', 100, 44, '🤕', 30);
        S('wu', 70, 26, '🥊', 16, { flip: true }); S('wd', 70, 70, '🥊', 16, { flip: true });   // el aviso: guante echado atrás
        S('pu', 100, 60, '🥊', 22); S('pd', 100, 86, '🥊', 22);   // el golpe
        S('gu0', 72, 74, '🥊', 18, { flip: true }); S('gu1', 128, 74, '🥊', 18);   // tu guardia alta
        S('gd0', 72, 102, '🥊', 18, { flip: true }); S('gd1', 128, 102, '🥊', 18);   // tu guardia baja
        S('hit', 100, 30, '💥', 16); S('blk', 100, 76, '✨', 12); S('ow', 100, 110, '💫', 9);
      },
      decor(V, hd) { if (hd) { V.rect(0, 100, 200, 3, '#f8f9fa'); V.rect(0, 92, 200, 2, '#e03131'); } else { V.line(0, 96, 200, 96, 1); V.line(0, 101, 200, 101, 1); } V.emoji('🏆', 182, 16, 10, hd ? 1 : 0.4); },
      scene(V) { V.ctx.fillStyle = V.grad('#343a40', '#868e96'); V.ctx.fillRect(0, 0, 9999, 9999); V.emoji('💡', 30, 10, 8, 0.8); V.emoji('💡', 170, 10, 8, 0.8); },
      init(s) { s.guard = 'U'; s.st = 'idle'; s.k = 2; s.hi = true; s.t = 0; s.fx = null; },
      beat(g) { return Math.max(0.24, 0.5 - g.lv * 0.008); },
      goal(g) { return 10 + Math.min(20, Math.floor(g.lv * 0.6)); },
      tick(s, g) {
        s.t++; s.fx = null;
        if (s.st === 'idle') { if (--s.k <= 0) { s.st = 'wind'; s.hi = Math.random() < 0.5; s.k = g.lv > 12 && Math.random() < 0.4 ? 1 : 2; } return; }
        if (s.st === 'wind') { if (--s.k <= 0) { s.st = 'punch'; } return; }
        if (s.st === 'punch') {
          if ((s.hi && s.guard === 'U') || (!s.hi && s.guard === 'D')) { s.fx = 'blk'; s.st = 'dizzy'; s.k = 2; L.beep('ok'); }
          else { s.fx = 'ow'; s.st = 'idle'; s.k = 2; L.miss(s, g, ['ow', s.hi ? 'pu' : 'pd']); }
          return;
        }
        if (s.st === 'dizzy' || s.st === 'hurt') { if (--s.k <= 0) { s.st = 'idle'; s.k = 1 + Math.floor(Math.random() * 3); } }
      },
      afterMiss(s) { s.st = 'idle'; s.k = 2; },
      press(s, g, id) {
        if (id === 'U' || id === 'D') { s.guard = id; return; }
        if (id === 'A' && s.st === 'dizzy') { s.st = 'hurt'; s.k = 1; s.fx = 'hit'; L.score(s, g, 1, 100, 30); }
      },
      lit(s) {
        const o = [s.st === 'dizzy' ? 'dizzy' : s.st === 'hurt' ? 'hurt' : 'face'];
        if (s.st === 'wind') o.push(s.hi ? 'wu' : 'wd'); if (s.st === 'punch') o.push(s.hi ? 'pu' : 'pd');
        o.push(s.guard === 'U' ? 'gu0' : 'gd0', s.guard === 'U' ? 'gu1' : 'gd1'); if (s.fx) o.push(s.fx); return o;
      },
      ai(s) {
        if (s.st === 'dizzy') return 'A';
        if (s.st === 'wind' || s.st === 'punch') { const want = s.hi ? 'U' : 'D'; return s.guard === want ? null : want; }
        return null;
      },
    }),
    /*THEME*/ home: 'index.html', tag: 'Para el golpe y contraataca', deco: ['🥊', '😠', '😵', '🏆', '⌚', '💥'], bg: ['#2b1a1a', '#140c0c'],
    music: { mode: 'minor', bpm: 136, wave: 'square', style: 'march', root: 58 }, voice: { wave: 'square', mul: 1, echo: 0.1 },
    /*EN*/ en: { title: 'LCD Boxing', tag: 'Block and hit back', help: 'Your rival always warns you: he pulls his glove back high or low and throws the punch on the next step. Raise or lower your guard with <b>▲ ▼</b> to block it. If you block it, he is dizzy for a moment: hit him with <b>👊</b> before he recovers. Every punch you land is a point. Three punches taken and it is over. The <b>LCD ⇄ HD</b> switch changes the look.', tvHelp: '↑ ↓ guard · OK punches.', dict: {} },
    /*TV*/ tvHelp: '↑ ↓ guardia · OK golpea.',
    id: 'boxeolcd', title: 'Boxeo LCD', emoji: '🥊', color: '#ff6b6b', origin: 'Boxing / Punch-Out!! (Game & Watch, 1984)',
    help: 'Tu rival siempre avisa: echa el guante atrás arriba o abajo y suelta el golpe al paso siguiente. Sube o baja la guardia con <b>▲ ▼</b> para pararlo. Si lo paras, se queda grogui un momento: dale con <b>👊</b> antes de que se recupere. Cada golpe que das es un punto. Con tres golpes recibidos se acaba. El interruptor <b>LCD ⇄ HD</b> cambia el aspecto.',
  });
})();
