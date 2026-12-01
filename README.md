# Ayame

**Live-Demo:** https://gluonjustforyou.github.io/ayame/

Eine einzelne, prozedural modellierte Iris auf reinem Schwarz. Drei aufrechte
Standards, drei herabfallende Blütenblätter und drei Griffelarme bilden die
Blüte. Violette Seidenadern, ein geschwungener Stiel, schmale Schwertblätter und
vereinzelte Lichtpartikel erzeugen die Atmosphäre. Die Silhouette wird als Ganzes sichtbar,
die Blütenblätter öffnen sich in rund vier Sekunden und ihre Adern und
Lichtkörner treten nach und nach hervor.

## Direkt öffnen – ohne Installation oder Hosting

`Ayame.html` im Projektordner per Doppelklick in einem aktuellen Browser öffnen.
Diese Datei enthält Three.js, CSS und die mitgelieferte MP3. Sie benötigt
keinen Server, kein Internet und keine weiteren Dateien. Du kannst sie auch
einzeln kopieren oder weitergeben. Neuladen spielt die Entfaltung erneut ab.
Die `index.html` im Projektordner öffnet beim Doppelklick automatisch die
benachbarte `Ayame.html`. Auch `dist/index.html` ist vollständig eingebettet
und lässt sich direkt öffnen.

## Interaktion

- Die Kamera hält den Auftakt, bis die Iris geöffnet ist. Dann setzt die
  Drehung langsam ein.
- Ziehen mit Maus oder einem Finger: frei drehen und neigen.
- Mausrad oder Zwei-Finger-Geste: zoomen.
- Zeiger über die Blume bewegen: nahe Lichtpunkte weichen aus und kehren zurück.
- Klicken oder tippen: kurzer Lichtimpuls durch Blüte und Partikelbahnen.
- **My Love** startet beim Öffnen, wenn der Browser es erlaubt. Sonst genügt
  der erste Klick oder Tipp auf die Seite. Der Hinweis „Antippen für Musik“
  blendet aus, sobald der Song läuft. Der Schalter pausiert den Song.
- Lange Songzeilen ziehen langsamer und weiter außen vorbei. Kurze Zeilen
  können näher um die Blüte kreisen. Beim ersten Refrain rückt die Ansicht
  näher heran und der größte Partikelschub setzt ein. Nach der letzten Zeile
  verschwinden die Partikel allmählich und die Drehung klingt aus.
- Nach Fokussieren der Szene: Leertaste pausiert die automatische Drehung,
  Pfeiltasten drehen, Enter löst einen Impuls aus.

Der Hintergrund ist reines `#000000`. Zwei schmale, aufsteigende Partikelströme
umspielen die Blume; weitere Lichtpunkte liegen direkt auf den sechs
Blütenblättern. Es gibt keine flächige Nebel- oder Hintergrundebene.

## Entwicklungsumgebung

Voraussetzung: Node.js 22.12+ oder 24 LTS und npm.

```sh
npm install
npm run dev
```

Die im Terminal angezeigte lokale Adresse im Browser öffnen. Neuladen startet
die Entfaltung erneut. Es werden keine externen Bilder, Fonts oder Dienste
zur Laufzeit geladen. Ein Browser mit WebGL 2 und Hardwarebeschleunigung ist nötig.

```sh
npm run build
npm run preview
```

`build` prüft TypeScript, erstellt die Anwendung in `dist/` und erzeugt daraus
die eigenständige `Ayame.html` im Projektordner. Nach Änderungen einfach erneut
`npm run build` ausführen. `preview` zeigt den Produktionsbuild lokal an.

## Projektstruktur

```text
index.html                 Dokument und Canvas-Container
src/
  main.ts                  Einstieg, Renderloop, Resize und Ressourcenfreigabe
  config.ts                Zentrale künstlerische Einstellungen
  scene.ts                 Kamera, Renderer und Beleuchtung
  flower.ts                Iris-Geometrien und Blüten-Shader
  foliage.ts               Geschwungener Stiel, Schwertblätter und Hüllblätter
  animation.ts             Entfaltung und organische Bewegung
  direction.ts             Kameradrehung, Refrain und Ausklang nach Songzeit
  interaction.ts           Drehung, Zoom und interaktives Partikelfeld
  ripples.ts               Lichtwellen und Funken am Berührungspunkt
  particles.ts             Deterministische Partikel und deren Shader
  beat-particles.ts        Partikel, die auf Bassschläge reagieren
  music.ts                 Wiedergabe und Bassanalyse
  lyrics.ts                Songzeilen, Zeitmarken und räumliche Textbahn
  postprocessing.ts        Bloom und Ausgabe-Farbtransformation
  style.css                Vollflächige schwarze Bühne
```

## Anpassen

Alle üblichen Regler stehen in `src/config.ts`:

- `colors.deep`, `violet`, `highlight`, `stem`: Farben der Blume.
- `particles.count`: Anzahl der Lichtpunkte; `size` und `opacity`: Erscheinung.
- `bloom.strength`: Intensität des Leuchtens; `radius`: Weichheit;
  `threshold`: Helligkeit, ab der ein Bereich zum Bloom beiträgt.
- `animation.revealSeconds`: Dauer der Entfaltung. `sway`: Stärke des seitlichen
  Wiegens.
- `renderer.maxPixelRatio`: Auflösungsgrenze; kleinere Werte sparen GPU-Leistung.

Die Blütenform entsteht in `petalPoint()` in `flower.ts`. Die Blattadern werden
ohne Texturen direkt im Fragment-Shader gezeichnet. Partikelfarben lassen sich
im Fragment-Shader in `particles.ts` ändern.

`createFlower()` liefert eine eigenständige Gruppe samt Animationsdaten und
kann später mehrfach für einen Strauß verwendet werden. Kamera und Animation
sind unabhängig davon organisiert. Die Musik liegt in `public/my-love.mp3`,
die zu dieser Aufnahme passenden Zeitmarken in `src/lyrics.ts`.

Die Animation läuft standardmäßig unabhängig von der Systemeinstellung für
reduzierte Bewegung. Setze `animation.respectReducedMotion` auf `true`, wenn
sie berücksichtigt werden soll: Die Blume erscheint dann bei aktivierter
Systemoption vollständig und bleibt still. Im Hintergrund wird das Rendern
übersprungen. Die Darstellung passt sich Hoch- und Querformat an.
