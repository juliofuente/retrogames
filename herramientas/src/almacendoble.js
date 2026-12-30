// Almacén doble|#3a0f47
// @cartas
// Generado desde solitaire.db (doublestorehouse) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 2, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "suit", "move": "run", "empty": "any", "autoFill": "res"},
    stock: { to: "waste", n: 1, redeals: 2 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["res", 1, {"fan": "none"}], ["tab", 4]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"res": 19, "ds": ["U", "U", "U", "U"], "twos": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#862e9c", "#3a0f47"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y con reserva", deco: ["🃏", "📦", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 70, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Double Storehouse", tag: "Two decks and with a reserve", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> starting from 2, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You can move ordered cards <b>of the same suit</b> together. Empty columns refill themselves from the reserve. The <b>reserve</b> has 19 cards: its top card can be played at any time. Tap the stock to draw cards one at a time; you can turn it over two times. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'almacendoble', title: "Almacén doble", emoji: '📦', color: '#ffd43b', origin: "Double Storehouse",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> empezando por el 2, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Puedes mover juntas las cartas en orden <b>del mismo palo</b>. Las columnas vacías se rellenan solas con la reserva. La <b>reserva</b> tiene 19 cartas: la de arriba se puede jugar cuando quieras. Toca el mazo para sacar cartas de una en una; puedes darle la vuelta dos veces. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
