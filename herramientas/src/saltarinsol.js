// Saltarín|#4a1a05
// @cartas
// Generado desde solitaire.db (skippy) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    supermove: true,
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "any", "move": "one", "empty": "K"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["cell", 4], ["found", 8], ["tab", 16]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#c2410c", "#4a1a05"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y cuatro celdas", deco: ["🃏", "🐇", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#c2410c", "#4a1a05"],
    music: { mode: 'dorian', bpm: 70, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Skippy", tag: "Two decks and four cells", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. On the table, a card goes on another one one rank <b>higher</b>, any suit. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column only takes a <b>K</b>. The <b>four cells</b> hold one card each while you make room. Tap the stock to draw cards one at a time; it cannot be turned over. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'saltarinsol', title: "Saltarín", emoji: '🐇', color: '#63e6be', origin: "Skippy",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía solo admite una <b>K</b>. Las <b>cuatro celdas</b> guardan una carta cada una mientras haces sitio. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
