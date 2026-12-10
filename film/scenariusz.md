# Film „jak to działa” – scenariusz

Wersja główna: YouTube 16:9, ok. 2:15–2:30. Narrator: TTS z ElevenLabs (po angielsku), pod spodem spokojne tło
muzyczne (osobno). Styl: rysunek techniczny – każda scena to **arkusz** (SHEET 01…13) na niebieskim papierze
z siatką, ramką z wymiarami i tabliczką w rogu. Tempo i język wizualny jak w próbce `frame-your-shot` (arkusz 06).

## Materiał na ekranie – trzy rodzaje

| Znak | Co to jest | Jak powstaje |
|---|---|---|
| **[EDYTOR]** | prawdziwa strona z kursorem, kliknięciami i klawiszami | `film/film.mjs`, kroki w `film/scenes/<scene>.js` |
| **[KLIP]** | fragment gotowego teledysku, bez interfejsu, w ramce arkusza | ten sam skrypt z ukrytym UI (`hide-ui`), bez kursora |
| **[PLANSZA]** | sama animacja rysunku technicznego (schematy, liczby, karty) | `film/overlay.html` + `film/draw.js`, rysunek arkusza w `draw()` sceny |

Napisy narratora: zawsze w pasie pod ramką, słowo pojawia się, gdy pada; wyróżnione słowa (żółte) – podane niżej
jako **pogrubione**. Objaśnienia (żółta ramka + strzałka + podpis) – podane jako ➜ PODPIS.

Czasy niżej są szacunkowe (ok. 2,6 słowa/s). Po dostarczeniu timingu z ElevenLabs akcje ustawiamy na prawdziwe słowa.

**Najważniejsza zasada: widz musi zdążyć zobaczyć, co się dzieje.** Liczy się zrozumiała całość, a nie trafienie
każdego szczegółu idealnie w słowo narratora. Akcja może zacząć się chwilę przed słowem albo skończyć po nim. Po każdym
pokazanym kroku (kliknięcie, K, przewrócenie strony, zmiana koloru) obraz musi chwilę postać, zanim przyjdzie następny.
Gdy tekst biegnie szybciej niż obraz, rozsuwamy nagranie narratora (cięcie w pauzach), a nie przyspieszamy pokazu.

---

## SHEET 01 · COLD OPEN (ok. 0:00–0:08) – *szkic gotowy (`cold-open`)*

> Three music videos, almost twenty thousand lines of code, and I didn't write a single line myself.

- **[PLANSZA + KLIP]** Na pustym arkuszu rysują się trzy ramki obok siebie (jak trzy rysunki na jednym arkuszu);
  na **„Three music videos”** w każdej rusza klip, cięty na beat:
  - Pure Absurdity – wybuch hydrantu (11,0–12,5 s),
  - Fix That – piruet diwy (38,0–39,5 s),
  - Roast – widownia ryczy ze śmiechu (15,2–16,7 s).
- Na **„twenty thousand lines of code”** ramki odjeżdżają w górę, na środku licznik bębenkowy (jak licznik tokenów
  w Fix That) kręci się od 0 do **19 521**, pod nim podpis LINES OF CODE.
- Na **„didn't write a single line”** obok pojawia się rubryka tabliczki `WRITTEN BY ME:` i wbija się pieczątka
  **0** (koralowa, krzywo – jak CERTIFIED ABSURD z Pure).

## SHEET 02 · THE CREW (ok. 0:08–0:30) – *szkic gotowy (`the-crew`)*

> I basically acted as the director, and Claude was my entire crew. I'd tell him what I wanted to see, he'd build
> the scene, take screenshots of his own frames to spot mistakes, and fix them before I even looked at it. Then I'd
> watch the render, give notes, and we'd go back and forth until it looked right.

- **[PLANSZA]** Schemat jak organigram na planie zdjęciowym:
  - u góry skrzynka **DIRECTOR – ME**,
  - pod nią na **„entire crew”** rozkłada się rząd skrzynek: SET DESIGN · CAMERA · LIGHTING · ANIMATION · EDITING ·
    QA, a nad nimi wspólny nawias z podpisem **CLAUDE** (jedna „osoba” na wszystkich stanowiskach – to jest żart).
- Na **„take screenshots of his own frames”**: siatka 4×3 prawdziwych zrzutów kontrolnych (z `npm run porownaj`
  / `.snapshots`), wjeżdżają po kolei. Jedna dostaje czerwone kółko i ✗ (prawdziwa para przed/po z
  `.porownanie/roznice/` – czerwone piksele zmian), na **„fix them”** zmienia się na wersję poprawioną i ✓.
- Na **„before I even looked at it”**: mała ikonka oka przekreślona (ja jeszcze nie patrzę).
- Na **„give notes … back and forth”**: pętla narysowana strzałkami: NOTE → BUILD → CHECK → SHOW ↺,
  a przy strzałce NOTE pojawiają się kolejno 3–4 prawdziwe uwagi z pracy (krótkie, po angielsku, jak notatki
  na marginesie):
  - „Hold the shot here – people need time to look.”
  - „The brass should stay in one line. Nothing sticking out.”
  - „Too much at once.”
  - „Make it a terminal, not a chalkboard.”
  Przy każdej obrót pętli i licznik wersji `REV. 1 → 2 → 3 …` w tabliczce.

## SHEET 03 · DRIVEN BY THE AUDIO (ok. 0:30–0:46) – *szkic gotowy (`driven-by-audio`)*

> Everything is driven by the audio. Claude maps out every beat and lyric first, so the whole city reacts to the
> music—a cat jumps across the roofs on the beat, windows light up with the drums, and a fire hydrant bursts right on cue.

- **[PLANSZA]** Na **„driven by the audio”** przez arkusz rysuje się fala dźwięku Pure Absurdity (z mp3).
  Na **„every beat”** spadają na nią pionowe kreski beatów (co 4. dłuższa), na **„and lyric”** nad falą wskakują
  słowa tekstu w swoich miejscach (z `timings.json`). Podpis: ➜ BEATS · ➜ WORDS.
- **[KLIP] ×3**, każdy z „metronomem” pod ramką (pasek beatów z tego samego pliku – kreska błyska, gdy pada beat,
  i w tej samej chwili błyska znacznik ➜ ON THE BEAT przy akcji):
  - **„a cat jumps across the roofs”** – Pure 0,2–4,5 s (kot wskakuje na B3 i skacze po dachach),
  - **„windows light up with the drums”** – Pure 45,1–48 s (dyskoteka w oknach),
  - **„a fire hydrant bursts right on cue”** – Pure 10,0–12,5 s (pryska na beaty → wybuch 11,45). Na wybuch
    pieczątka ON CUE.

## SHEET 04 · THE DIVA AND THE BAND (ok. 0:46–1:00)

> There's a diva with an old TV for a head whose screen ripples as she sings. The player piano actually plays the
> notes pulled from the track, and the brass section only shows up when you can hear horns in the mix.

- **[KLIP]** Fix That, diwa śpiewa (ok. 11,7–15 s). Objaśnienie ➜ VOICE → SCREEN prowadzi od małej fali wokalu
  (narysowanej obok ramki, z `wokal.json`) do ekranu-głowy – obie falują razem.
- **[KLIP]** Pianola w zbliżeniu (ujęcie do ustawienia – osobny kadr kamery tylko w nagraniu). Obok ramki rolka
  z nutami: te same nuty z `pianino.json` przesuwają się i zapalają razem z klawiszami. ➜ NOTES FROM THE TRACK.
- **[KLIP]** Dęciaki: wejście na „bardzo” (ok. 5,9 s). Pod ramką trzy paski głośności z `dety.json`
  (TRUMPET / SAX / TROMBONE) – instrument podnosi czarę dokładnie wtedy, gdy jego pasek rośnie. ➜ HORNS IN THE MIX.

## SHEET 05 · THE CUTTING ROOM FLOOR (ok. 1:00–1:09) – *szkic gotowy (`cutting-room`)*

> Of course, plenty of ideas got cut along the way—half the job was just telling the AI what not to do.

- **[PLANSZA]** Tablica odrzuconych pomysłów: na arkusz szybko „przypinają się” karty z małymi szkicami
  i podpisami – prawdziwe pomysły, które odpadły:
  THOUGHT BUBBLE OVER THE HERO · „CRAZY STREAK” · SCISSORS CUT THE PAGE · REWINDING THE PAPER ·
  A TAILCOAT FOR THE DIVA · BLOWING ON A BURNT HAND · A CHALKBOARD.
- Na **„cut”** każda dostaje koralową pieczątkę **CUT** (szybko, jedna po drugiej, w rytm podkładu).
- Na **„what not to do”** wszystkie karty spadają z arkusza (jak litery CHAOS w Pure), zostaje pusty papier.

## SHEET 06 · DIRECT IT YOURSELF (ok. 1:09–1:27) – *próbka gotowa (`frame-your-shot`)*

> But the coolest part is that you can open this up and direct it yourself. Just open the timeline, pause wherever
> you want, frame a shot, and hit K. Add another keyframe, and the camera smoothly blends between them.

- **[EDYTOR]** Pure Absurdity – dokładnie jak w próbce: 🎬 ➜ DIRECTOR MODE, ➜ CAMERA TRACK, pauza, obrót
  i przybliżenie myszką, klawisz **K · SAVE FRAME** ➜ FRAME 1, → → (+4 s), drugi kadr, **K** ➜ FRAME 2,
  przewinięcie, ▶ ➜ ONE SMOOTH MOVE.
- Zmiany względem próbki: czasy kroków przesunąć na słowa z ElevenLabs; plansza końcowa PAUSE · FRAME · K · PLAY
  zostaje (to dobre podsumowanie przed blokiem „funkcji”).

## SHEET 07 · FREE CAM – *napisany (`free-cam`), do nagrania*

> You can also unlock the free cam and fly places nobody's supposed to see: backstage, under the stage, or all the
> way down the street.

- **[EDYTOR]** Fix That (klub, od 41,2 s): kursor klika 🎥 ➜ FREE CAM; przeciąganie obraca kamerę wokół sceny,
  na **„backstage”** dalej do tyłu i przybliżenie, na **„under the stage”** kamera schodzi nisko w dół.
- **[KLIP]** Cięcie na Pure (od 33 s) z kamerą ustawioną tylko w nagraniu: przelot od bohatera daleko wzdłuż ulicy
  na **„all the way down the street”**.
- Do sprawdzenia przy nagraniu: co widać za kurtyną i pod sceną (ruchy myszki do poprawienia po pierwszym nagraniu).

## SHEET 08 · BLUEPRINT ↔ COMIC – *napisany (`blueprint-comic`), do nagrania*

> With one key, the whole look flips from a technical blueprint to a comic book.

- **[EDYTOR]** Pure (od 37,2 s, rysunek techniczny): kursor klika 🎬, w pasku osi wybiera „effect (T)” → page turn
  ➜ TRANSITION: PAGE TURN. Na **„flips”** klawisz **T** – strona przewraca się w komiks, ➜ STYLE TRACK na nowym
  znaczniku; drugi **T** – z powrotem w rysunek (AND BACK).

## SHEET 09 · REPAINT THE CITY – *napisany (`repaint`), do nagrania*

> You can repaint the city in seconds,

- **[EDYTOR]** Pure (od 48 s, komiks): ⚙ ➜ SETTINGS, folder „Colors – Comic” ➜ COLORS, potem po kolei
  budynki, oświetlone okna, bohater i jeszcze raz budynki dostają nowe kolory, film gra dalej.
- Natywne okienko koloru się nie nagra – kursor „klika” kwadracik (klik tylko na planszy), a kolor wpisuje skrypt.

## SHEET 10 · CHOREOGRAPHY – *napisany (`choreography`), do nagrania*

> change the diva's dance moves: Charleston, shimmy, can-can, pirouette.

- **[EDYTOR]** Fix That (od 44,2 s, klub, w nagraniu jedna kamera na diwę i bez ruchów autora po 44 s): 🎬,
  przy każdym słowie wybór ruchu w „move (M)” ➜ MOVE i klawisz **M** z nazwą ruchu ➜ DIVA TRACK.
  Narrator rozcięty na słowa, żeby każdy ruch miał ok. 2 s.

## SHEET 11 · LOUDER – *napisany (`louder`), do nagrania*

> Turn up the brass, or make the crowd go wild.

- **[EDYTOR]** Fix That (od 12,3 s, kamera na dęciaki, w nagraniu bez znaczników 12–20 s): 🎬, klawisz **3**
  ➜ VERY LOUD, ➜ BRASS TRACK.
- **[KLIP]** Cięcie na Roast (od 27,6 s): widownia ryczy (znacznik ryk 28,43 s), na planszy klawisz **3** ➜ ROAR.

## SHEET 12 · RENDER (ok. 1:55–2:01) – *szkic gotowy (`render`)*

> Once you're happy with your cut, it renders every frame ready for YouTube.

- **[PLANSZA]** Taśma filmowa z prawdziwymi klatkami teledysku przesuwa się przez arkusz; licznik
  `FRAME 0001 / 2148` biegnie do końca, każda klatka „odbija się” pieczątką ✓. Na **„ready for YouTube”** taśma
  zwija się w plik: **MP4 · 1080p · 4K**.

## SHEET 13 · OUTRO (ok. 2:01–2:15) – *szkic gotowy (`outro`)*

> You don't need to know how to code—you just need a clear idea and enough patience to keep tweaking it.
>
> If you want to mess around with it yourself, I put the link in the description.

- **[PLANSZA]** Duża kinetic typography na środku arkusza:
  - **„don't need to know how to code”** – słowo CODE przekreślone ręczną kreską,
  - **„a clear idea”** – rysuje się żarówka z linii technicznych,
  - **„enough patience”** – licznik REV. w tabliczce kręci się szybko (prawdziwa liczba poprawek, jeśli policzymy),
- **[PLANSZA + KLIP]** Ostatni arkusz: strona startowa z trzema kartami teledysków w ramce, pod nią adres
  `boryspimpek.github.io/animations` i strzałka w dół ➜ LINK IN THE DESCRIPTION. Tabliczka: SHEET 13 · THE END.

---

## Tekst narratora dla ElevenLabs (z pauzami)

Do wklejenia w całości. Pauzy `<break time="…s" />` są tam, gdzie obraz potrzebuje czasu: dłuższe przy scenach
z edytorem, krótkie między przykładami. Tagi `<break>` działają w modelach Multilingual v2, Turbo i Flash
(najwyżej 3 s na jedną pauzę). W modelu v3 nie działają – tam pauzę robi się nowym akapitem albo wielokropkiem.
Przy bardzo wielu pauzach głos czasem przyspiesza albo zmienia barwę. Wtedy lepiej wygenerować tekst w kilku
kawałkach (po akapicie) i skleić. Szacunkowa długość z pauzami: ok. 2:40. Jeśli gdzieś zabraknie czasu na obraz,
rozcinasz nagranie w pauzie i rozsuwasz.

```text
Three music videos, almost twenty thousand lines of code, and I didn't write a single line myself. <break time="1.2s" />

I basically acted as the director, and Claude was my entire crew. <break time="0.8s" /> I'd tell him what I wanted to see, he'd build the scene, take screenshots of his own frames to spot mistakes, and fix them before I even looked at it. <break time="1.2s" /> Then I'd watch the render, give notes, and we'd go back and forth until it looked right. <break time="1.5s" />

Everything is driven by the audio. <break time="0.8s" /> Claude maps out every beat and lyric first, <break time="1.0s" /> so the whole city reacts to the music. <break time="0.6s" /> A cat jumps across the roofs on the beat, <break time="1.5s" /> windows light up with the drums, <break time="1.5s" /> and a fire hydrant bursts right on cue. <break time="1.8s" />

There's a diva with an old TV for a head whose screen ripples as she sings. <break time="1.5s" /> The player piano actually plays the notes pulled from the track, <break time="1.5s" /> and the brass section only shows up when you can hear horns in the mix. <break time="1.8s" /> Of course, plenty of ideas got cut along the way. <break time="0.5s" /> Half the job was just telling the AI what not to do. <break time="2.0s" />

But the coolest part is that you can open this up and direct it yourself. <break time="1.0s" /> Just open the timeline, <break time="1.2s" /> pause wherever you want, <break time="1.0s" /> frame a shot, <break time="1.5s" /> and hit K. <break time="2.0s" /> Add another keyframe, <break time="2.5s" /> and the camera smoothly blends between them. <break time="3.0s" />

You can also unlock the free cam <break time="1.0s" /> and fly places nobody's supposed to see: <break time="0.5s" /> backstage, <break time="1.2s" /> under the stage, <break time="1.2s" /> or all the way down the street. <break time="2.0s" /> With one key, <break time="0.8s" /> the whole look flips from a technical blueprint to a comic book. <break time="2.0s" /> You can repaint the city in seconds, <break time="2.0s" /> change the diva's dance moves: <break time="0.5s" /> Charleston, <break time="0.8s" /> shimmy, <break time="0.8s" /> can-can, <break time="0.8s" /> pirouette. <break time="1.0s" /> Turn up the brass, <break time="1.5s" /> or make the crowd go wild. <break time="2.0s" />

Once you're happy with your cut, it renders every frame, <break time="1.0s" /> ready for YouTube. <break time="1.5s" />

You don't need to know how to code. <break time="0.5s" /> You just need a clear idea <break time="0.8s" /> and enough patience to keep tweaking it. <break time="1.5s" />

If you want to mess around with it yourself, I put the link in the description.
```

Zmiany względem Twojego tekstu (poza pauzami): półpauzy (—) zamieniłem na kropki i dwukropki, bo przy tagach `<break>`
ElevenLabs czyta je równiej. „Turn up the brass” zaczyna nowe zdanie po liście ruchów diwy. Słowa są te same.

## Uwagi do tekstu narratora

1. O Claude konsekwentnie **he / him / his** (decyzja autora): „I'd tell **him** …, **he'd** build the scene,
   take screenshots of **his** own frames”. Pozostałe „it” w tekście dotyczą rzeczy (looked at it, direct it,
   tweaking it) i zostają. „Telling the AI what not to do” – rzeczownik, nie zaimek, więc pasuje.
2. „almost twenty thousand lines” – zgadza się (teraz ok. 19,5 tys. w `src` i `scripts`). Na liczniku w SHEET 01
   pokażemy dokładną liczbę z dnia renderu.
3. „the brass section only shows up when you can hear horns” – prawda: pierwsza wersja kiedy grają pochodzi z analizy
   nagrania, potem poprawiona ręcznie na osi. Bez zmian.
4. Pauzy są już w tekście wyżej. Sceny z edytorem potrzebują ich najwięcej: próbka (arkusz 06) miała 23 s obrazu
   na tekst czytany w ok. 15 s.

## Wersja pionowa (Reels / Shorts / Facebook), ok. 60 s

Te same arkusze, przycięte: 01 → 03 (sam hydrant) → 06 (skrócone) → 08 → 10 → 13. Układ 9:16: arkusz 16:9
w środku, nad nim duży napis narratora, pod nim tabliczka. Narrator – skrócony tekst (osobne nagranie TTS).

## Kolejność pracy

1. Angielska wersja edytora (planowana) – dopiero po niej nagrywamy [EDYTOR] na czysto.
2. Do tego czasu: [PLANSZA] i [KLIP] (01, 02, 03, 04, 05, 12, 13) – nie zależą od interfejsu.
3. Timing z ElevenLabs → przestawienie czasów wszystkich arkuszy na słowa.
4. Złożenie arkuszy w jeden film + muzyka + narrator.
