# Bubble Crush

Buntes Blasen-Plattformspiel für Handy, Tablet und PC. Zwei Welten mit je zehn Räumen und Endgegner, dazu ein Design-Modus zum Testen aller Räume.

- Spielen: `https://alexander10091973.github.io/<Name des Repositorys>/` (sobald GitHub Pages eingeschaltet ist)
- Installieren: auf Android im Titelbild **App installieren** oder im Browsermenü **Zum Startbildschirm**, auf dem iPhone in Safari **Teilen → Zum Home-Bildschirm**. Danach läuft es auch offline.
- Starten am eigenen Rechner: `npm start`, dann http://localhost:8080
- Tests: `npm test`, darunter ein Bot, der alle Runden spielt

`game.js` Regeln · `bubbles.js` Blasen · `enemies.js` Monster · `boss.js` Endgegner · `physics.js` Bewegung · `level.js` Raumkarten ·
`powers.js` Werkzeuge · `bot.js` Testspieler · `input.js` Touch, Tastatur, Gamepad · `art.js` Grafik · `audio.js` Geräusche · `music.js` Melodie · `main.js` Bildschirm und Menüs

Grafik und Geräusche entstehen vollständig im Code. Die Schriften Lilita One und Nunito liegen in `fonts/` (SIL Open Font License).
Die Symbole in `icons/` erzeugt `tools/icons.html` aus der Spielgrafik.

## Veröffentlichen

1. Repository öffentlich stellen (Settings → General → Danger Zone), im kostenlosen Tarif ist das für GitHub Pages nötig.
2. Settings → Pages → Source: **GitHub Actions**.
3. Jeder Push auf `main` testet das Spiel und stellt es online.
