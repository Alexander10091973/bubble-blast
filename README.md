# Bubble Crush

Buntes Blasen-Plattformspiel für Handy, Tablet und PC. Fünf Welten mit je zehn Räumen und Endgegner.
Zum Testen aller Räume gibt es einen Design-Modus: siebenmal schnell auf den Titel tippen, dann erscheint sein Knopf auf diesem Gerät.

- Spielen: https://alexander10091973.github.io/bubble-crush/
- Installieren: auf Android im Titelbild **App installieren** (APK) oder im Browsermenü **Zum Startbildschirm**, auf dem iPhone in Safari **Teilen → Zum Home-Bildschirm**. Danach läuft es auch offline.
- Starten am eigenen Rechner: `npm start`, dann http://localhost:8080
- Schwierigkeit messen: `node tools/balance.mjs 21-30 3`, ein Testspieler mit der Reaktionszeit eines Menschen zählt Treffer je Raum
- Tests: `npm test`, darunter ein Bot, der alle Runden spielt

`game.js` Regeln · `bubbles.js` Blasen · `enemies.js` Monster · `boss.js` Endgegner und ihre Angriffe · `physics.js` Bewegung · `level.js` Raumkarten ·
`powers.js` Werkzeuge · `bot.js` Testspieler · `input.js` Touch, Tastatur, Gamepad · `art.js` und `bossart.js` Grafik · `audio.js` Geräusche · `music.js` Melodie · `save.js` Spielstand · `online.js` Bestenliste · `install.js` App und Updates · `main.js` Bildschirm und Menüs

Grafik und Geräusche entstehen vollständig im Code. Die Schriften Lilita One und Nunito liegen in `fonts/` (SIL Open Font License).
Die Symbole in `icons/` erzeugt `tools/icons.html` aus der Spielgrafik.

## Bestenliste

Firebase Realtime Database im kostenlosen Tarif, ohne Anmeldung. Die Adresse steht in `src/online.js` (`DB_URL`) und in der
`MainActivity.java`; sie ist kein Geheimnis, den Schutz übernehmen die Regeln in `database.rules.json`. Nach einer Änderung dort den Text in
der Firebase-Konsole unter *Regeln* ersetzen und veröffentlichen. Test der Regeln: siehe `test/online.test.js`.

## Android-APK bauen

```
ANDROID_HOME=/pfad/zum/sdk KEYSTORE=/pfad/zum/schluessel KEYSTORE_PASS=… android/build.sh
```

Braucht JDK 17+, `platforms;android-35` und `build-tools;35.0.0`. Das Ergebnis liegt in `dist/`, mit eigenem Schlüssel auch in
`downloads/`, von dort lädt es die Webseite. Ohne `KEYSTORE` entsteht ein Testschlüssel. Updates lassen sich nur installieren, wenn immer
derselbe Schlüssel benutzt wird. Er gehört nicht ins Repository.

Für eine neue Version die Nummer in `package.json` und `src/install.js` erhöhen, die APK bauen und alles zusammen hochladen. Die App meldet
das Update dann selbst.

## Veröffentlichen

1. Repository öffentlich stellen (Settings → General → Danger Zone), im kostenlosen Tarif ist das für GitHub Pages nötig.
2. Settings → Pages → Source: **GitHub Actions**.
3. Jeder Push auf `main` testet das Spiel und stellt es online.
