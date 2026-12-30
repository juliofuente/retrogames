// Las esquinas|#08381f
// @cartas
// Generado desde solitaire.db (corners) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "any", "move": "one", "empty": "any", "autoFill": "waste"},
    stock: { to: "waste", n: 1, redeals: 2 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 4], ["tab", 5]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "U", "U", "U", "U"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1c8f52", "#08381f"], back: ["#212529", "#000000"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "El palo da igual", deco: ["🃏", "📐", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1c8f52", "#08381f"],
    music: { mode: 'dorian', bpm: 84, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Corners", tag: "Suits do not matter", help: "Build the <b>4 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. On the table, a card goes on another one one rank <b>higher</b>, any suit. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. Tap the stock to draw cards one at a time; you can turn it over two times. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'lasesquinas', title: "Las esquinas", emoji: '📐', color: '#69db7c', origin: "Corners",
    help: "Completa las <b>4 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de una en una; puedes darle la vuelta dos veces. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
