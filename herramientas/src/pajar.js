// El pajar|#4a2a03
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 9], ["tab", 1, { tb: { build: 'free', move: 'one', empty: 'any', max: 8 }, fan: 'none', tbSay: Arcade.T("La reserva: aquí puedes dejar cualquier carta, una encima de otra, hasta 8. Solo se juega la de arriba.", "The reserve: you can put any card here, one on top of another, up to 8. Only the top one can be played.") }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUU", "UUUUUUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { topTab: 1 }),
    status: P.autoStatus,
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: ["#c27c0e", "#4a2a03"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Una reserva donde guardar 8 cartas", deco: ["🃏", "🌾", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#c27c0e", "#4a2a03"],
    music: { mode: 'dorian', bpm: 81, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Haystack", tag: "A reserve to keep 8 cards", help: "Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up and there is no stock. On the table, a card goes on one <b>one rank higher</b> of the <b>opposite colour</b>, and cards move <b>one at a time</b>. Any card can fill an empty column. At the top there is a <b>reserve</b> that starts with 8 cards: you can put any card on it, one on top of another, up to <b>8</b>. <b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Por colocar: ': 'Left to place: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'pajar', title: "El pajar", emoji: '🌾', color: '#ff8787', origin: "Haystack",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista y no hay mazo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>, y se mueven <b>de una en una</b>. Un hueco se llena con cualquier carta. Arriba hay una <b>reserva</b> que empieza con 8 cartas: puedes dejar en ella cualquier carta, una encima de otra, hasta <b>8</b>. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
