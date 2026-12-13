# Plyus – Design-Regeln

Plyus ist eine Lagekarte zum russisch-ukrainischen Krieg. Der Stil ist **schwarz, technisch und ruhig**: viel Schwarz, weiße Schrift, Rot und Blau nur für die Kriegsparteien. Alles hier ist aus dem bestehenden Stil abgeleitet (style.css, seiten.css, editor.html), nicht neu erfunden.

Neue Seiten und Änderungen halten sich an diese Werte. Steht ein Wert hier nicht, wird der nächstliegende genommen statt eines neuen.

## Farben

### Grundfarben
| Name (CSS) | Wert | Wofür |
|---|---|---|
| `--bg` | `#000000` | Seitenhintergrund |
| `--surface` | `#0b0b0b` | Flächen auf Seiten (Karten, Kästen) |
| Menü-Schwarz | `#09090a` | Menüs, Fenster und Rundknöpfe im Editor und auf der Karte |
| `--surface-2` | `#151515` | Eingabefelder, zweite Ebene |
| Knopf-Grau | `#1c1c1f` | Neben-Knöpfe in schwarzen Menüs |
| `--line` | `#232323` | feine Trennlinien |
| `--line-2` | `#3a3a3a` | Ränder von Feldern und Kästen |

### Schrift
| Name (CSS) | Wert | Wofür |
|---|---|---|
| `--fg` | `#f4f4f4` | Überschriften und normaler Text |
| Fließtext hell | `#c9c9c9` | längere Absätze auf den Infoseiten |
| `--muted` | `#909090` | Nebeninfos, Beschriftungen, Hinweise |
| `--faint` | `#5c5c5c` | nur Deko, nie für lesbaren Text (zu wenig Kontrast) |

### Kriegsparteien und Zustände
| Rolle | Wert | Wofür |
|---|---|---|
| Russland – Karte | `#d8344a` | Gebiete, Änderungen, Pfeile auf Karten und in Videos |
| Russland – Leuchten | `#ff3550` | Akzente in der Oberfläche: Punkte, Nummern, Glüh-Effekte |
| Ukraine – Karte | `#2f7fe0` | Gebiete, Änderungen auf Karten und in Videos |
| Ukraine – Leuchten | `#4aa3ff` | Akzente in der Oberfläche |
| Grauzone | keine Farbe | keine Fläche: die ungefärbte Lücke zwischen Blau (ukrainisch) und Rot (russisch); Lagedaten und Russland enden an derselben Grenze (Landgrenze aus OpenStreetMap, `tools/russland.sh`), ohne Lücke und ohne Überlappung; nicht in der Bild-Legende |
| Neue Grauzone (Änderung) | `#d6d6d6` | Frontänderung, nach der ein Gebiet umkämpft ist |
| Front zurückgenommen | `#ffffff` gestrichelt | keine Füllung, nur gestrichelter Rand; kein Gewinn, steht in keiner Liste, keinem Update und keiner Legende, nur im Editor verwaltbar |
| Hauptknopf | `#ffffff` auf Schwarz, Schrift `#09090a` | die wichtigste Aktion pro Menü |
| Warnung | `#ffb800` | Beta-Hinweis, Warnungen |
| Fehler / Löschen | `#ff5a6e` | Löschen-Knöpfe, Fehlermeldungen |

Rot und Blau stehen **nur** für Russland und die Ukraine. Für Knöpfe, Links oder Deko werden sie nicht benutzt.

## Schrift

- **Plyus Sans** (aus Inter) für allen Text: Regular 400, SemiBold 600, Bold 700.
- **Plyus Sans Display** für Überschriften und große Zahlen.
- Kleine Großbuchstaben-Zeilen (`.eyebrow`, Tags) mit Sperrung `.1em` bis `.14em`.

| Stufe | Größe | Wofür |
|---|---|---|
| Mini | 11px, Großbuchstaben | Tags, Eyebrows, Achsen |
| Klein | 12px | Beschriftungen, Menü-Knöpfe |
| Menü | 13px | Text in Menüs und Fenstern |
| Text | 15–16px | normaler Text (lange Absätze 16–18px) |
| Zwischentitel | 22–30px, Display | Abschnitte, Kartentitel |
| Titel | `clamp(30px, 4.6vw, 56px)`, Display | Abschnitts-Überschriften |
| Hero | `clamp(40px, 10.4vw, 168px)`, Display | großer Seitentitel |

Keine halben Pixel (10.5px, 11.5px, 12.5px …) für neue Stellen.

## Abstände

Raster aus **4px**: 4, 8, 12, 16, 24, 32, 48, 64. In Menüs sind 6px und 10px als Zwischenschritte erlaubt.

- Menüs: Innenabstand 14px, Abstand zwischen Zeilen 10px.
- Infoseiten: Inhalt höchstens 1200px breit, Fließtext höchstens 42em breit.

## Ecken

Alle Ecken werden mit `var(--ecke)` multipliziert. Das ergibt weiche Apple-Ecken, wo der Browser es kann.

| Wert | Wofür |
|---|---|
| `999px` | Knöpfe, Chips, Umschalter, Reiter |
| `50%` | runde Symbol-Knöpfe |
| `12px` | Eingabefelder, kleine Kästen, Vorschaubilder |
| `16px` | Menüs und Fenster (unten rechts: nur oben rund) |
| `22px` | große Karten-Kästen auf den Infoseiten |

## Bausteine

- **Hauptknopf:** weiß, schwarze Schrift, Pillenform. Einer pro Menü.
- **Neben-Knopf:** `#1c1c1f`, weiße Schrift, Pillenform.
- **Symbol-Knopf:** rund, 30–34px, `#1c1c1f`; aktiv weiß mit schwarzem Symbol. Immer mit `aria-label` oder `title`.
- **Umschalter (zwei bis vier Möglichkeiten):** Pille, gewählte Möglichkeit weiß.
- **Eingabefeld:** `--surface-2`, Rand `--line-2`, beim Anklicken weißer Rand.
- **Menüs im Editor und auf der Karte:** schwarz `#09090a`, ohne Rand, unten rechts, mit einem Klick einfahrbar, ohne Scrollen.
- **Tastatur:** jeder Knopf zeigt beim Anwählen mit Tab einen weißen Rand (`:focus-visible`).

## Symbole und Bilder

- Eigene Strich-Symbole: 24er-Raster, Strich 2.2, runde Enden, `currentColor`. Keine Emojis als Symbole.
- Fotos nur mit freier Lizenz. Keine fremden Logos nachbauen.
- Wortmarke PLYUS: schräge Blockbuchstaben (siehe `bild/logo.svg`).

## Bekannte Abweichungen (noch nicht vereinheitlicht)

- **Grautöne:** Für grauen Text gibt es über zehn ähnliche Werte (`#7a7a7a` … `#cfcfcf`) statt `--muted` und „Fließtext hell“.
- **Rot und Blau:** Für Russland gibt es rund zehn verschiedene Rottöne, für die Ukraine drei Blautöne, statt der zwei Rollen oben.
- **Schriftgrößen:** Zwölf Stufen zwischen 9.5px und 15px.
- **Drei Knopf-Stile:** Glas-Effekt (Anmeldung, Blog-Editor), schwarz (Editor) und weiß (Blog).
- **Weiße Seiten:** Blog und der „Reports“-Teil der Startseite sind hell, alles andere ist schwarz.
