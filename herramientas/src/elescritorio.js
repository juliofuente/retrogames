// El escritorio|#3a0f47
// @cartas
// Generado desde solitaire.db (bureau) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "alt"},
    tab: {"build": "alt", "move": "seq", "empty": "none"},
    stock: { to: "waste", n: 1, redeals: 1 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 13]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#862e9c", "#3a0f47"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y sin huecos nuevos", deco: ["🃏", "🗄️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 82, wave: 'sine', style: 'chill', root: 56 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Bureau", tag: "Two decks and no refilling gaps", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, alternating colours. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You can move cards that are already in order together. Empty columns <b>cannot be filled again</b>. Tap the stock to draw cards one at a time; you can turn it over once. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'elescritorio', title: "El escritorio", emoji: '🗄️', color: '#ff6b6b', origin: "Bureau",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, alternando colores. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Puedes mover juntas las cartas que ya están en orden. Las columnas vacías <b>no se pueden volver a llenar</b>. Toca el mazo para sacar cartas de una en una; puedes darle la vuelta una vez. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
