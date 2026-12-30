// Danza escocesa|#4a2a03
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    tab: { build: 'none', move: 'one', empty: 'none' }, autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    pair: (a, b) => { const R = Arcade.cartas.R, S = Arcade.cartas.S; return R(a) + R(b) === 11 || (R(a) > 10 && R(a) === R(b)); }, pairSay: (cs, n) => Arcade.T("{n} hacen pareja: tócalos y se van.".replace('{n}', n), "{n} make a pair: tap them and they go.".replace('{n}', n)),
    piles: () => P.mk([['tab', 10], ['disc', 1, { hide: true }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUUU", "UUUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU"]}),
    won: (st, D) => P.of(D, 'tab').every((i) => !st.p[i].length),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: (st, D) => Arcade.T('En la mesa: ', 'On the table: ') + P.of(D, 'tab').reduce((a, i) => a + st.p[i].length, 0),
    tutGoal: Arcade.T("🎯 Objetivo: vaciar todas las columnas quitando parejas que sumen 11 (A vale 1) o dos figuras iguales (J-J, Q-Q o K-K). Toca una carta y luego su pareja. Solo valen las cartas de arriba.", "🎯 Goal: clear every column by removing pairs that add up to 11 (A is 1) or two matching face cards (J-J, Q-Q or K-K). Tap a card and then its partner. Only top cards count."),
    demoSay: Arcade.T("Parejas que suman 11 en 10 columnas", "Pairs that add up to 11 in 10 columns"), felt: ["#c27c0e", "#4a2a03"], back: ["#5f3dc4", "#2b1873"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Parejas que suman 11 en 10 columnas", deco: ["🃏", "🏴", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#c27c0e", "#4a2a03"],
    music: { mode: 'major', bpm: 84, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Gay Gordons", tag: "Pairs that add up to 11 in 10 columns", help: "The cards are dealt into 10 columns. Clear them all by removing <b>pairs that add up to 11</b> (A is 1) or <b>two matching face cards</b> (J-J, Q-Q or K-K). Only the <b>top card</b> of each column counts. <b>Tap</b> a card and then its partner, or drag one onto the other. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'danzaescocesa', title: "Danza escocesa", emoji: '🏴', color: '#ffa94d', origin: "Gay Gordons",
    help: "Las cartas se reparten en 10 columnas. Déjalas vacías quitando <b>parejas que sumen 11</b> (A vale 1) o <b>dos figuras iguales</b> (J-J, Q-Q o K-K). Solo vale la <b>carta de arriba</b> de cada columna. <b>Toca</b> una carta y luego su pareja, o arrastra una encima de la otra. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
