// Demonios y ladrones|#4a0b22
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "alt", "move": "seq", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 2 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 8], ["tab", 4], ["tab", 5, { tb: { build: 'suit', move: 'seq', empty: 'any' }, tbSay: Arcade.T("Los ladrones: en estas 5 columnas una carta va sobre otra de un número más y del mismo palo, y puedes mover juntas las que ya están en orden.", "The thieves: in these 5 columns a card goes on one one rank higher of the same suit, and you can move cards that are already in order together.") }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "U", "U", "U", "UUUUUUUU", "UUUUUUUU", "UUUUUUUU", "UUUUUUUU", "UUUUUUUU"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { split: 4, splitH: 0.4 }),
    status: P.autoStatus,
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: ["#a61e4d", "#4a0b22"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Medio Canfield y medio Cuarenta ladrones", deco: ["🃏", "👹", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#a61e4d", "#4a0b22"],
    music: { mode: 'dorian', bpm: 76, wave: 'sine', style: 'chill', root: 61 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Demons and Thieves", tag: "Half Canfield, half Forty Thieves", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. The table has two halves: in the <b>4 columns at the top</b> (the demons) a card goes on one one rank higher of the <b>opposite colour</b>; in the <b>5 below</b> (the thieves), one rank higher of the <b>same suit</b>. In both you can move cards that are already in order together. Tap the stock to draw cards one at a time; you can turn it over twice. <b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Por colocar: ': 'Left to place: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'demoniosyladrones', title: "Demonios y ladrones", emoji: '👹', color: '#ffa94d', origin: "Demons and Thieves",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. La mesa tiene dos mitades: en las <b>4 columnas de arriba</b> (los demonios) una carta va sobre otra de un número más y de <b>color contrario</b>; en las <b>5 de abajo</b> (los ladrones), de un número más y del <b>mismo palo</b>. En las dos puedes mover juntas las que ya están en orden. Toca el mazo para sacar las cartas de una en una; puedes darle la vuelta dos veces. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
