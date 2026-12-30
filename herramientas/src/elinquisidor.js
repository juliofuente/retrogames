// El inquisidor|#06323a
// @cartas
// Generado desde solitaire.db (inquisitor) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "run", "empty": "any"},
    stock: { to: "waste", n: 3, redeals: 2 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 10]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "UU", "UUU", "UUUU", "UUUUU", "UUUUUU", "UUUUUUU", "UUUUUUUU", "UUUUUUUUU", "UUUUUUUUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#0b7285", "#06323a"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y todo del mismo palo", deco: ["🃏", "🔍", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#0b7285", "#06323a"],
    music: { mode: 'dorian', bpm: 83, wave: 'sine', style: 'chill', root: 57 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Inquisitor", tag: "Two decks and all in suit", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You can move ordered cards <b>of the same suit</b> together. An empty column takes any card. Tap the stock to draw cards three at a time; you can turn it over two times. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'elinquisidor', title: "El inquisidor", emoji: '🔍', color: '#4dabf7', origin: "Inquisitor",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Puedes mover juntas las cartas en orden <b>del mismo palo</b>. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de tres en tres; puedes darle la vuelta dos veces. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
