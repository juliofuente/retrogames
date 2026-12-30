// La aguja|#3a0f47
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 9], ["tab", 1, { tb: { build: 'free', move: 'one', empty: 'any', max: 18 }, fan: 'none', tbSay: Arcade.T("La reserva: aquí puedes dejar cualquier carta, una encima de otra, hasta 18. Solo se juega la de arriba.", "The reserve: you can put any card here, one on top of another, up to 18. Only the top one can be played.") }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUU", "UUUUUUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { topTab: 1 }),
    status: P.autoStatus,
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: ["#862e9c", "#3a0f47"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Una reserva donde guardar muchas cartas", deco: ["🃏", "🪡", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 74, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Needle", tag: "A reserve to keep lots of cards", help: "Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up and there is no stock. On the table, a card goes on one <b>one rank higher</b> of the <b>opposite colour</b>, and cards move <b>one at a time</b>. Any card can fill an empty column. At the top there is a <b>reserve</b> that starts with 8 cards: you can put any card on it, one on top of another, up to <b>18</b>. <b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Por colocar: ': 'Left to place: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'aguja', title: "La aguja", emoji: '🪡', color: '#69db7c', origin: "Needle",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista y no hay mazo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>, y se mueven <b>de una en una</b>. Un hueco se llena con cualquier carta. Arriba hay una <b>reserva</b> que empieza con 8 cartas: puedes dejar en ella cualquier carta, una encima de otra, hasta <b>18</b>. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
