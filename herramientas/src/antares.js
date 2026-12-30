// Antares|#3a0f47
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "seq", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 4], ["tab", 4, { tb: { build: 'suit', move: 'any', empty: 'K' }, tbSay: Arcade.T("Las 4 columnas de la derecha van como el Escorpión: una carta va sobre otra de un número más y del mismo palo, y puedes llevarte cualquier carta a la vista con todas las que tiene encima. En un hueco solo cabe una K.", "The 4 columns on the right work like Scorpion: a card goes on one one rank higher of the same suit, and you can take any face-up card with all the cards on top of it. Only a K fits in an empty column.") }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUUUU", "UUUUUUU", "UUUUUUU", "UUUUUUU", "UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: ["#862e9c", "#3a0f47"], back: ["#5f3dc4", "#2b1873"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Medio Carta libre y medio Escorpión", deco: ["🃏", "🌟", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 61 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Antares", tag: "Half FreeCell, half Scorpion", help: "Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up. The table has two halves. In the <b>4 columns on the left</b> a card goes on one one rank higher of the <b>opposite colour</b>, and you can move cards that are already in order together; any card can fill an empty column. In the <b>4 on the right</b> it goes on one one rank higher of the <b>same suit</b>, and you can take any face-up card with all the cards on top; only a <b>K</b> fits in an empty column. <b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Por colocar: ': 'Left to place: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'antares', title: "Antares", emoji: '🌟', color: '#ffa94d', origin: "Antares",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista. La mesa tiene dos mitades. En las <b>4 columnas de la izquierda</b> una carta va sobre otra de un número más y de <b>color contrario</b>, y puedes mover juntas las que ya están en orden; un hueco admite cualquier carta. En las <b>4 de la derecha</b> va sobre una de un número más y del <b>mismo palo</b>, y puedes llevarte cualquier carta a la vista con todas las de encima; en un hueco solo cabe una <b>K</b>. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
