// Signora|#1b1e21
// @cartas
// Generado desde solitaire.db (signora) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "alt", "wrap": true},
    tab: {"build": "alt", "move": "one", "empty": "any", "autoFill": "res"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["res", 1, {"fan": "none"}], ["tab", 9]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"res": 11, "ds": ["U", "U", "U", "U", "U", "U", "U", "U", "U"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#495057", "#1b1e21"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y con reserva", deco: ["🃏", "👒", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#495057", "#1b1e21"],
    music: { mode: 'dorian', bpm: 77, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Signora", tag: "Two decks and with a reserve", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), alternating colours. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move <b>one card at a time</b>. Empty columns refill themselves from the reserve. The <b>reserve</b> has 11 cards: its top card can be played at any time. Tap the stock to draw cards one at a time; it cannot be turned over. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'signora', title: "Signora", emoji: '👒', color: '#69db7c', origin: "Signora",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), alternando colores. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve <b>una carta cada vez</b>. Las columnas vacías se rellenan solas con la reserva. La <b>reserva</b> tiene 11 cartas: la de arriba se puede jugar cuando quieras. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
