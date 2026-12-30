// Keops|#0b3d1a
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    stock: { to: 'waste', n: 1, redeals: 1 }, autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    pair: (a, b) => { const R = Arcade.cartas.R, S = Arcade.cartas.S; return Math.abs(R(a) - R(b)) === 1 || Math.abs(R(a) - R(b)) === 12; }, pairSay: (cs, n) => Arcade.T("{n} van seguidos: tócalos y se van.".replace('{n}', n), "{n} are consecutive: tap them and they go.".replace('{n}', n)),
    piles: () => {
        const L = [], N = 7, INV = false, at = {};
        for (let r = 0; r < N; r++) for (let c = 0; c < (INV ? N - r : r + 1); c++) { at[r + ',' + c] = L.length; L.push({ k: 'grid', r, c }); }
        L.forEach((d) => { d.cov = (INV ? [[d.r + 1, d.c - 1], [d.r + 1, d.c]] : [[d.r + 1, d.c], [d.r + 1, d.c + 1]]).map(([r, c]) => at[r + ',' + c]).filter((j) => j != null); });
        return L.concat(P.mk([['stock', 1], ['waste', 1], ['disc', 1, { hide: true }]]));
      },
    deal(st, D, deck) { let k = 0; const N = 7;
        D.forEach((d, i) => { if (d.k === 'grid') st.p[i].push(deck[k++]); });
        
        const sk = P.of(D, 'stock')[0]; if (sk != null) while (k < deck.length) st.p[sk].push(P.down(deck[k++])); },
    won: (st, D) => D.every((d, i) => d.k !== 'grid' || !st.p[i].length),
    place(g, s, D, y0) {
        const N = 7, INV = false, extra = 0, avail = g.bot - y0 - 12, gap = 0.05;
        const rowsH = 1 + (N - 1) * 0.52 + (extra ? 1.25 + 0 * 0.28 : 1.25);
        const cw = Math.min((g.W - 16) / Math.max(N + 0.3, extra * 1.08), avail / (1.4 * rowsH), 90); s.cw = cw; const ch = cw * 1.4;
        D.forEach((d) => { if (d.k !== 'grid') return; const nr = INV ? N - d.r : d.r + 1; d.x = g.W / 2 - (nr * cw + (nr - 1) * cw * gap) / 2 + d.c * cw * (1 + gap); d.y = y0 + d.r * ch * 0.52; });
        const yb = y0 + (N - 1) * ch * 0.52 + ch * 1.25;
        P.of(D, 'tab').forEach((i, q) => { const d = D[i]; d.x = g.W / 2 - (extra * cw * 1.08) / 2 + q * cw * 1.08; d.y = yb; d.step = 0.28; });
        D.forEach((d) => { if (d.k === 'stock') { d.x = g.W / 2 - cw * 1.3; d.y = yb; } if (d.k === 'waste') { d.x = g.W / 2 + cw * 0.1; d.y = yb; } if (d.k === 'disc') { d.x = g.W - cw - 8; d.y = yb; } });
      },
    status: (st, D) => Arcade.T('Quedan: ', 'Left: ') + D.filter((d, i) => d.k === 'grid' && st.p[i].length).length,
    tutGoal: Arcade.T("🎯 Objetivo: desmontar el pirámide quitando parejas de números seguidos, de un número más o menos (la K y el A también van juntos). Toca una carta y luego su pareja. Solo valen las cartas que no tienen otra encima.", "🎯 Goal: take the pyramid apart by removing pairs of consecutive ranks, one higher or lower (K and A also go together). Tap a card and then its partner. Only cards with nothing on top count."),
    demoSay: Arcade.T("Parejas de números seguidos", "Pairs of consecutive ranks"), felt: ["#2b8a3e", "#0b3d1a"], back: ["#d9480f", "#7a2304"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Parejas de números seguidos", deco: ["🃏", "🏺", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'major', bpm: 83, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Cheops", tag: "Pairs of consecutive ranks", help: "Take apart the <b>pyramid</b> of 28 cards by removing <b>pairs of consecutive ranks</b>, one higher or lower (K and A also go together). Only <b>free</b> cards, with nothing on top, can be used. The top card of the waste also counts. Tap the stock to draw cards one at a time; you can turn it over once. <b>Tap</b> a card and then its partner, or drag one onto the other. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'keops', title: "Keops", emoji: '🏺', color: '#ffd43b', origin: "Cheops",
    help: "Desmonta el <b>pirámide</b> de 28 cartas quitando <b>parejas de números seguidos</b>, de un número más o menos (la K y el A también van juntos). Solo se pueden usar las cartas <b>libres</b>, las que no tienen ninguna encima. La carta de arriba del descarte también vale. Toca el mazo para sacar cartas de una en una; puedes darle la vuelta una vez. <b>Toca</b> una carta y luego su pareja, o arrastra una encima de la otra. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
