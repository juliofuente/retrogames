// Porcelana|#06323a
// @cartas
// Generado desde solitaire.db (chinaman) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "notsuit", "move": "seq", "empty": "K"},
    stock: { to: "waste", n: 3, redeals: 1 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 4], ["tab", 7]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "DU", "DDU", "DDDU", "DDDDU", "DDDDDU", "DDDDDDU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#0b7285", "#06323a"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Un clásico de paciencia", deco: ["🃏", "🏺", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#0b7285", "#06323a"],
    music: { mode: 'dorian', bpm: 79, wave: 'sine', style: 'chill', root: 53 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Chinaman", tag: "A patience classic", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of a <b>different suit</b>. You can move cards that are already in order together. An empty column only takes a <b>K</b>. Tap the stock to draw cards three at a time; you can turn it over once. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'porcelana', title: "Porcelana", emoji: '🏺', color: '#ffd43b', origin: "Chinaman",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>otro palo</b>. Puedes mover juntas las cartas que ya están en orden. Una columna vacía solo admite una <b>K</b>. Toca el mazo para sacar cartas de tres en tres; puedes darle la vuelta una vez. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
