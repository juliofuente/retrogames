// Solo a la izquierda|#2a1a0c
// @cartas
// Generado desde solitaire.db (singleleft) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "seq", "empty": "K", "autoFill": "waste"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 4], ["tab", 7]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "DU", "DDU", "DDDU", "DDDDU", "DDDDDU", "DDDDDDU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#5c3d1e", "#2a1a0c"], back: ["#5f3dc4", "#2b1873"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Un clásico de paciencia", deco: ["🃏", "⬅️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#5c3d1e", "#2a1a0c"],
    music: { mode: 'dorian', bpm: 84, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Single Left", tag: "A patience classic", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You can move cards that are already in order together. An empty column only takes a <b>K</b>. Tap the stock to draw cards one at a time; it cannot be turned over. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'soloalaizquierda', title: "Solo a la izquierda", emoji: '⬅️', color: '#ff6b6b', origin: "Single Left",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Puedes mover juntas las cartas que ya están en orden. Una columna vacía solo admite una <b>K</b>. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
