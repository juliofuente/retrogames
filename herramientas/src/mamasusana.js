// Mamá Susana|#4a0b22
// @cartas
// Generado desde solitaire.db (mamysusan) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["res", 1, {"fan": "none"}], ["tab", 10]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"res": 5, "ds": ["UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#a61e4d", "#4a0b22"], back: ["#5f3dc4", "#2b1873"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y con reserva", deco: ["🃏", "👩‍🍳", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#a61e4d", "#4a0b22"],
    music: { mode: 'dorian', bpm: 71, wave: 'sine', style: 'chill', root: 53 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Mamy Susan", tag: "Two decks and with a reserve", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move <b>one card at a time</b>. An empty column takes any card. The <b>reserve</b> has 5 cards: its top card can be played at any time. Tap the stock to draw cards one at a time; it cannot be turned over. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'mamasusana', title: "Mamá Susana", emoji: '👩‍🍳', color: '#ff922b', origin: "Mamy Susan",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve <b>una carta cada vez</b>. Una columna vacía admite cualquier carta. La <b>reserva</b> tiene 5 cartas: la de arriba se puede jugar cuando quieras. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
