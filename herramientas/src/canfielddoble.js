// Canfield doble|#08381f
// @cartas
// Generado desde solitaire.db (doublecanfield) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "alt", "move": "seq", "empty": "any", "autoFill": "res"},
    stock: { to: "waste", n: 3, redeals: Infinity },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["res", 1, {"fan": "none"}], ["tab", 5]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"res": 13, "ds": ["U", "U", "U", "U", "U"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1c8f52", "#08381f"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y con reserva", deco: ["🃏", "😈", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1c8f52", "#08381f"],
    music: { mode: 'dorian', bpm: 84, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Double Canfield", tag: "Two decks and with a reserve", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You can move cards that are already in order together. Empty columns refill themselves from the reserve. The <b>reserve</b> has 13 cards: its top card can be played at any time. Tap the stock to draw cards three at a time; when it runs out you can turn it over as often as you like. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'canfielddoble', title: "Canfield doble", emoji: '😈', color: '#69db7c', origin: "Double Canfield",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Puedes mover juntas las cartas que ya están en orden. Las columnas vacías se rellenan solas con la reserva. La <b>reserva</b> tiene 13 cartas: la de arriba se puede jugar cuando quieras. Toca el mazo para sacar cartas de tres en tres; cuando se acaba, le das la vuelta las veces que quieras. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
