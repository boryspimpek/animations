# Film „jak to działa” – scenariusz

Wersja główna: YouTube 16:9, ok. 2:15–2:30. Narrator: TTS z ElevenLabs (po angielsku), pod spodem spokojne tło
muzyczne (osobno). Styl: rysunek techniczny – każda scena to **arkusz** (SHEET 01…13) na niebieskim papierze
z siatką, ramką z wymiarami i tabliczką w rogu. Tempo i język wizualny jak w próbce `ujecia` (arkusz 06).

## Materiał na ekranie – trzy rodzaje

| Znak | Co to jest | Jak powstaje |
|---|---|---|
| **[EDYTOR]** | prawdziwa strona z kursorem, kliknięciami i klawiszami | `film/film.mjs`, kroki w `film/sceny/<scena>.js` |
| **[KLIP]** | fragment gotowego teledysku, bez interfejsu, w ramce arkusza | ten sam skrypt z ukrytym UI (`hide-ui`), bez kursora |
| **[PLANSZA]** | sama animacja rysunku technicznego (schematy, liczby, karty) | `film/plansza.html` – nowe rodzaje elementów |

Napisy narratora: zawsze w pasie pod ramką, słowo pojawia się, gdy pada; wyróżnione słowa (żółte) – podane niżej
jako **pogrubione**. Objaśnienia (żółta ramka + strzałka + podpis) – podane jako ➜ PODPIS.

Czasy niżej są szacunkowe (ok. 2,6 słowa/s). Po dostarczeniu timingu z ElevenLabs akcje ustawiamy na prawdziwe słowa.

---

## SHEET 01 · COLD OPEN (ok. 0:00–0:08)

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

## SHEET 02 · THE CREW (ok. 0:08–0:30)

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

## SHEET 03 · DRIVEN BY THE AUDIO (ok. 0:30–0:46)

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

## SHEET 05 · THE CUTTING ROOM FLOOR (ok. 1:00–1:09)

> Of course, plenty of ideas got cut along the way—half the job was just telling the AI what not to do.

- **[PLANSZA]** Tablica odrzuconych pomysłów: na arkusz szybko „przypinają się” karty z małymi szkicami
  i podpisami – prawdziwe pomysły, które odpadły:
  THOUGHT BUBBLE OVER THE HERO · „CRAZY STREAK” · SCISSORS CUT THE PAGE · REWINDING THE PAPER ·
  A TAILCOAT FOR THE DIVA · BLOWING ON A BURNT HAND · A CHALKBOARD.
- Na **„cut”** każda dostaje koralową pieczątkę **CUT** (szybko, jedna po drugiej, w rytm podkładu).
- Na **„what not to do”** wszystkie karty spadają z arkusza (jak litery CHAOS w Pure), zostaje pusty papier.

## SHEET 06 · DIRECT IT YOURSELF (ok. 1:09–1:27) – *próbka gotowa (`ujecia`)*

> But the coolest part is that you can open this up and direct it yourself. Just open the timeline, pause wherever
> you want, frame a shot, and hit K. Add another keyframe, and the camera smoothly blends between them.

- **[EDYTOR]** Pure Absurdity – dokładnie jak w próbce: 🎬 ➜ DIRECTOR MODE, ➜ CAMERA TRACK, pauza, obrót
  i przybliżenie myszką, klawisz **K · SAVE FRAME** ➜ FRAME 1, → → (+4 s), drugi kadr, **K** ➜ FRAME 2,
  przewinięcie, ▶ ➜ ONE SMOOTH MOVE.
- Zmiany względem próbki: czasy kroków przesunąć na słowa z ElevenLabs; plansza końcowa PAUSE · FRAME · K · PLAY
  zostaje (to dobre podsumowanie przed blokiem „funkcji”).

## SHEET 07 · FREE CAM (ok. 1:27–1:36)

> You can also unlock the free cam and fly places nobody's supposed to see—backstage, under the stage, or all the
> way down the street.

- **[EDYTOR]** Fix That (klub): kursor klika 🎥 (albo klawisz **C**) ➜ FREE CAM. Na **„backstage”** przeciąganie
  obraca kamerę za kurtynę; na **„under the stage”** przesuw prawym przyciskiem w dół, pod podest.
- **[EDYTOR]** Cięcie na Pure: na **„all the way down the street”** kółko i przesuw – kamera odlatuje daleko wzdłuż
  ulicy, miasto maleje w perspektywie.
- Do sprawdzenia przed nagraniem: czy za kurtyną i pod sceną jest coś do pokazania (inaczej zmienić słowa
  w tekście, np. „behind the curtains”).

## SHEET 08 · BLUEPRINT ↔ COMIC (ok. 1:36–1:41)

> With one key, the whole look flips from a technical blueprint to a comic book.

- **[EDYTOR]** Pure, oś otwarta, w pasku „efekt (T)” wybrane przewrócenie strony. Na **„one key”** klawisz **T**
  (duży, jak K w próbce), na **„flips”** – przewrócenie strony w obrazie. ➜ BLUEPRINT → ➜ COMIC BOOK
  (podpisy po obu stronach zagięcia kartki).
- Opcjonalnie dwa szybkie powtórzenia T z innym efektem (cięcie, mrugnięcie) – bez słów, tylko klawisz i podpis CUT / FLICKER.

## SHEET 09 · REPAINT THE CITY (ok. 1:41–1:44)

> You can repaint the city in seconds,

- **[EDYTOR]** Pure: kursor klika ⚙ ➜ SETTINGS, rozwija folder kolorów bieżącego stylu i klika 3 kwadraciki z palety
  po kolei – budynki, niebo, okna zmieniają kolor przy każdym kliknięciu (szybko, na beat podkładu).
- Uwaga techniczna: natywne okienko wyboru koloru się nie nagra – klikamy tylko kwadraciki palety, które są częścią
  strony.

## SHEET 10 · CHOREOGRAPHY (ok. 1:44–1:50)

> change the diva's dance moves—Charleston, shimmy, can-can, pirouette—

- **[EDYTOR]** Fix That, oś otwarta, ścieżka ➜ DANCE TRACK. Na każde z czterech słów: wybór ruchu w pasku osi i
  klawisz **M** – na ścieżce pojawia się nowy blok, diwa zmienia ruch. Pod ramką nazwy ruchów w kinetic typography,
  każda w stylu ruchu (CHARLESTON kołysze się, SHIMMY drży, CAN-CAN kopie literą, PIROUETTE obraca się).
- Uwaga techniczna: rozwijana lista (select) nie rysuje się w nagraniu – wybór ustawiamy skryptem, a na planszy
  pokazujemy klawisz M z nazwą ruchu.

## SHEET 11 · LOUDER (ok. 1:50–1:55)

> turn up the brass, or make the crowd go wild.

- **[EDYTOR]** Fix That: klawisze **1 → 2 → 3** ➜ BRASS POWER – sekcja dęta coraz mocniej.
- **[EDYTOR]** Cięcie na Roast: klawisz **3** ➜ CROWD: ROAR – widownia wstaje, lecą „HA!”.

## SHEET 12 · RENDER (ok. 1:55–2:01)

> Once you're happy with your cut, it renders every frame ready for YouTube.

- **[PLANSZA]** Taśma filmowa z prawdziwymi klatkami teledysku przesuwa się przez arkusz; licznik
  `FRAME 0001 / 2148` biegnie do końca, każda klatka „odbija się” pieczątką ✓. Na **„ready for YouTube”** taśma
  zwija się w plik: **MP4 · 1080p · 4K**.

## SHEET 13 · OUTRO (ok. 2:01–2:15)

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

## Uwagi do tekstu narratora

1. O Claude konsekwentnie **he / him / his** (decyzja autora): „I'd tell **him** …, **he'd** build the scene,
   take screenshots of **his** own frames”. Pozostałe „it” w tekście dotyczą rzeczy (looked at it, direct it,
   tweaking it) i zostają. „Telling the AI what not to do” – rzeczownik, nie zaimek, więc pasuje.
2. „almost twenty thousand lines” – zgadza się (teraz ok. 19,5 tys. w `src` i `scripts`). Na liczniku w SHEET 01
   pokażemy dokładną liczbę z dnia renderu.
3. „the brass section only shows up when you can hear horns” – prawda: pierwsza wersja kiedy grają pochodzi z analizy
   nagrania, potem poprawiona ręcznie na osi. Bez zmian.
4. W ElevenLabs warto dać pauzy przed scenami z edytorem (np. `<break time="1.0s" />` przed „Just open the timeline”
   i przed „You can also unlock”), bo pokazanie kliknięć trwa dłużej niż zdanie – próbka miała 23 s na tekst,
   który czyta się w ok. 15 s.

## Wersja pionowa (Reels / Shorts / Facebook), ok. 60 s

Te same arkusze, przycięte: 01 → 03 (sam hydrant) → 06 (skrócone) → 08 → 10 → 13. Układ 9:16: arkusz 16:9
w środku, nad nim duży napis narratora, pod nim tabliczka. Narrator – skrócony tekst (osobne nagranie TTS).

## Kolejność pracy

1. Angielska wersja edytora (planowana) – dopiero po niej nagrywamy [EDYTOR] na czysto.
2. Do tego czasu: [PLANSZA] i [KLIP] (01, 02, 03, 04, 05, 12, 13) – nie zależą od interfejsu.
3. Timing z ElevenLabs → przestawienie czasów wszystkich arkuszy na słowa.
4. Złożenie arkuszy w jeden film + muzyka + narrator.
