// Canfield variado|#3a0f47
// @cartas
// Generado desde solitaire.db (variegatedcanfield) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "seq", "empty": "any", "autoFill": "res"},
    stock: { to: "waste", n: 3, redeals: 2 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["res", 1, {"fan": "none"}], ["tab", 5]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"res": 13, "ds": ["U", "U", "U", "U", "U"], "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#862e9c", "#3a0f47"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y con reserva", deco: ["🃏", "🎨", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 84, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Variegated Canfield", tag: "Two decks and with a reserve", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You can move cards that are already in order together. Empty columns refill themselves from the reserve. The <b>reserve</b> has 13 cards: its top card can be played at any time. Tap the stock to draw cards three at a time; you can turn it over two times. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'canfieldvariado', title: "Canfield variado", emoji: '🎨', color: '#ff6b6b', origin: "Variegated Canfield",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Puedes mover juntas las cartas que ya están en orden. Las columnas vacías se rellenan solas con la reserva. La <b>reserva</b> tiene 13 cartas: la de arriba se puede jugar cuando quieras. Toca el mazo para sacar cartas de tres en tres; puedes darle la vuelta dos veces. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
