// Vía única|#0b3d1a
// @cartas
// Generado desde solitaire.db (singlerail) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "any", "move": "seq", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 4], ["tab", 4]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "U", "U", "U"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#2b8a3e", "#0b3d1a"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "El palo da igual", deco: ["🃏", "🛤️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'dorian', bpm: 80, wave: 'sine', style: 'chill', root: 54 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Single Rail", tag: "Suits do not matter", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b>, any suit. You can move cards that are already in order together. An empty column takes any card. Tap the stock to draw cards one at a time; it cannot be turned over. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'viaunica', title: "Vía única", emoji: '🛤️', color: '#69db7c', origin: "Single Rail",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Puedes mover juntas las cartas que ya están en orden. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
