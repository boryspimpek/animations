# Animacje three.js – teledyski

Projekt, w którym Claude robi teledyski three.js do piosenek użytkownika. Rozmowa po polsku.
**Język (od 10.12.2026):** interfejs (edytor, ⚙, oś czasu, pomoc), teledyski i nowy kod – po angielsku (nazwy, podpisy,
komentarze w nowych plikach). Po polsku: rozmowa, skille, CLAUDE.md i notatki. Stare polskie nazwy w kodzie (pliki,
zmienne, klucze w `dane/*.json`) zostają do osobnej decyzji – klucze w plikach danych zmieniać tylko z migracją.
Teledysk = ciąg scen na osi czasu piosenki; wszystko, co „kiedy”, ustawia się na osi (🎬), wszystko, co „gdzie / ile /
jaki kolor” – w ⚙. Obie rzeczy zapisują się do plików w `dane/` teledysku (tylko w `npm run dev`).

## Układ projektu (`<utwor>` = pure-absurdity, fix-that, …)
- `piosenki/<utwor>/` – materiały od użytkownika (mp3, tekst, timingi z edytora `*_timings.json`, scenariusz, znaczniki
  z Audacity, wokal). Poza repozytorium (.gitignore), nie są serwowane. Nie zmieniaj ich.
- `public/assets/<utwor>/<utwor>.mp3` – muzyka w przeglądarce (w kodzie przez `asset()` z `src/core/tryb.js`).
- `src/teledyski/<utwor>/` – kod teledysku: `muzyka.js` (createSong), sceny, moduły. W `dane/`:
  - `timings.json` – robocza kopia timingów (beaty, linijki, słowa); `wokal.json` i inne – liczone skryptami z muzyki;
  - `os.json` – oś czasu: `{ sceny, kamera, momenty, stan: { <id>: { start?, znaczniki } } }` (jeden znacznik w wierszu);
  - `ustawienia.json` – ustawienia i kolory z ⚙ (tylko różne od kodu);
  - `oryginal/os.json`, `oryginal/ustawienia.json` – zamrożone wersje autora.
  **os.json, ustawienia.json i kopie w `oryginal/` to ręczna praca użytkownika – nie nadpisuj, testuj na podmienionych (`--dane`).**
- `src/animations/NN-<utwor>-teledysk.js` – teledysk jako animacja strony (karta na stronie startowej, przełącznik w górnym
  pasku, adres `#NN-…`); numeracja grupami: 1x = Pure Absurdity, 2x = Fix That, 3x = Roast (31, Roast 2 = 32, Roast 3 = 33, Roast 4 = 34), 4x = Marble Run (41), 5x = następny.
- `src/core/` – rdzeń wspólny dla teledysków (niżej), `scripts/` – narzędzia (nowy, beaty, wokal, miks, snap, render, porównanie).
- Do rdzenia trafia tylko to, czego używa więcej niż jeden teledysk (np. łańcuch obrazu z konturem jest w Fix That).

## Rdzeń (`src/core/`)
- `stage.js` – scena, kamera, renderer, kontrolki, lil-gui, zegar; `ctx = { THREE, scene, camera, renderer, controls, gui,
  container, size, clock, rebuild }`. Geometrie/materiały/tekstury w scenie zwalniane automatycznie.
  `ctx.rebuild()` → main.js `rebuild()`: teledysk budowany od nowa w tej samej chwili (czas, pauza, oś, wolna kamera,
  dźwięk, otwarte ⚙ i jego foldery zostają) – po przesunięciu momentu albo zmianie koloru materiałów budowanych raz.
- `piosenka.js` – `createSong(timings, { url, wokal })`: beaty (przedłużone do końca utworu), `beat(t)` (pulse, sway…),
  `beatPos`/`beatTime`, `nearestBeat`/`beatIndex` (jedyne dociąganie – przy wstawianiu znaczników), linijki i słowa
  (`LINES`, `wordTime`, `wordAt`), `vocal(t)` (z `wokal.json`, bez niego – otwarcie ust ze słów), `markers()`, `createAudioSync`.
- `os.js` – oś czasu nad odtwarzaczem (widoczna po „🎬 Direct”): `createTimeline(ctx, { utwor, dane, oryginal, song,
  duration })` → `{ stateTrack, moments, track(id), dane, visible, dispose, … }`. Pasy: sceny, kamera (rejestruje ją reżyser),
  momenty, ścieżki stanu, tekst i beaty. Każda ścieżka w dwóch rzędach: nagłówek, pod nim bloki / znaczniki.
  - Widok: kółko nad ścieżkami powiększa wokół kursora (najwyżej 2 s na całą szerokość), Shift + kółko przewija,
    „↔ fit all” wraca; widok idzie za czasem (gdy „teraz” wyjdzie poza widok, przeskakuje), przeżywa przebudowę (`widoki`).
  - Ścieżka stanu: `stateTrack({ id, label, values, start, keys, extra, colors, choice, insertKey, onChange })` → `at(t)` =
    { value, prev, mark }; znacznik { t, wartosc, …extra } obowiązuje do następnego; to samo w tym miejscu drugi raz = usunięcie.
  - Momenty: `timeline.moments([{ key, label, t, scena? }])` → { klucz: sekundy }; stały zestaw z kodu (✕ / Delete = czas
    z początku sesji – `/__sesja`, podpowiedź go pokazuje, gdy moment jest gdzie indziej), sekcja `momenty`. Po puszczeniu przesuniętego momentu – `ctx.rebuild`.
    Pas w jednym rzędzie: kreska w kolorze gagu / sceny (początek klucza), napis tylko gdy mieści się do następnego
    momentu (zaznaczony – w całości); przy gęstych momentach – powiększenie.
  - Jedna historia (Ctrl+Z), Delete usuwa zaznaczony znacznik, klik = zaznacz + skocz, przeciąganie dociąga do beatu
    (Shift – bez), inspektor (czas, pola, ◀ beat ▶). Stan i historia przeżywają przebudowę (`pamiec`).
  - Dwie warstwy dla użytkownika (09.12): bieżąca (zapis od razu) i zamrożona = kopia zapasowa. „↺ session start” – oś
    z chwili uruchomienia `npm run dev` (serwer zapamiętuje przy starcie, GET `/__sesja/<utwor>/os.json`), „przywróć
    zamrożoną”, „freeze current” → `dane/oryginal/os.json` (tylko gdy użytkownik chce); przywrócenia można cofnąć. Tylko autor.
- `sceny.js` – `createScenes(ctx, { timeline, sceny: [defineScene({ id, label, stala?, build })], shots, momenty, wylacz,
  duration })`; scena z `build()` → `{ update(t, blok)?, render(), view(pos, look, fov, t)?, resize?, dispose? }`.
  Pas „🎞 scenes”: znaczniki { t, wartosc: id, wejscie? }, blok trwa do następnego, przed pierwszym – pierwsza scena.
  Przeciągnięcie bloku przesuwa jego ujęcia i momenty, uchwyt na lewej krawędzi – sam początek. Wejście: cięcie albo
  mrugnięcie (`przejscia.js`). Sceny budują się 1,5 s przed blokiem, zwalniane 0,5 s po nim (`stala` – od razu, na stałe;
  ustawienia ⚙ deklaruj w teledysku albo w scenie stałej – nie w scenie budowanej w biegu). „🔁 loop scene” na pasku osi.
  `momentsOf(id, MOMENTY)` / `momentValues(MOMENTY, over)` – momenty modułu (`MOMENTY = { nazwa: { t, label } }`).
- `rezyser.js` – `createDirector(ctx, { timeline, scenes, shots, fallback, direct })`: jedyna kamera teledysku. Ujęcia
  { t, pos, look, fov, move, scena? } łączone krzywą PCHIP (move: smooth / stop / cut), liczone tylko z ujęć widocznej
  sceny. Pauza → myszka → K zapisuje kadr (rodzaj z paska osi: „K adds” – przejazd / przejazd, hamuje / nowe ujęcie
  (cięcie)), „⟲ replace with view”, suwak fov. Pas kamery w języku filmowym (09.12, użytkownik: stare klocki „wejścia”
  były nieintuicyjne): UJĘCIE = blok od cięcia do cięcia (czerwona krawędź), KADRY = romby w środku (czerwony – początek
  ujęcia, biały – przejazd, żółty – hamuje), odcinek między rombami podpisany tym, co kamera wtedy robi; po ostatnim
  kadrze do cięcia – „stoi” (ujęcie z jednym kadrem: „stoi · obiektyw · scena”). Klika się i przeciąga romby. Dolny pasek
  w kolorze sceny. Dane bez zmian (ujęcia z pliku = kadry, move cut = początek ujęcia). Scena z własną kamerą przejmuje widok w `view`.
  Pozycje w świecie – użytkownik nie chce przypinania ujęć do gagów.
- `ustawienia.js` – `createSettings(ctx, { utwor, dane, oryginal })` → `{ folder, set, saved, fileFolder, dispose }`.
  `folder(id, nazwa, cel, { klucz: { label, min, max, step, options, kolor, przebuduj, onChange } }, { parent, onChange,
  zastosowane })` – folder w ⚙ (klucz może być ścieżką `'params.mgla'`), wartość z kodu = to, co jest w celu przy deklaracji,
  plik trzyma tylko różnice od kodu (przycisków „z kodu” nie ma – użytkownik ich nie chce, kod to stara propozycja). Plik: `{ <id folderu>: { <klucz>: wartość } }`, kolory jako #rrggbb. `przebuduj` – zmiana
  przebudowuje teledysk po puszczeniu. `saved(id)` – wartości z pliku przed budową sceny (np. kolory, potem `zastosowane: true`).
  `fileFolder()` – „Settings file” na końcu ⚙ (tylko autor): ↺ session start (`/__sesja/<utwor>/ustawienia.json`),
  restore frozen, freeze current.
  Parametry z adresu (`?szkic=0`) wygrywają z plikiem i się nie zapisują.
- `przejscia.js` (cięcie, mrugnięcie), `tryb.js` (`AUTOR`, `asset()`), `odtwarzacz.js` (dolny pasek), nagrywanie i zrzuty.
- Zapis: jeden endpoint POST `/__dane/<utwor>/<plik>` (vite.config.js, biała lista `PLIKI`), bez przeładowania strony; GET `/__sesja/<utwor>/<plik>` – os.json / ustawienia.json z chwili startu serwera.

## Nowy teledysk
1. Użytkownik wrzuca do `piosenki/<utwor>/` mp3 i timingi z edytora (`*_timings.json`: duration, beats, lines ze słowami).
2. `npm run nowy -- --utwor <utwor> [--tytul "…"] [--opis "…"] [--nr 31] [--mp3 plik] [--timingi plik]` (scripts/nowy.mjs,
   wzorce w `scripts/szablon/`) zakłada: mp3 w public/assets, `src/teledyski/<utwor>/` (muzyka.js, `sceny/start.js` – scena
   zastępcza na beat z momentem „śpiew”, dane/ z kopią timingów i pustymi os.json / ustawienia.json + oryginal/) oraz
   `src/animations/<nr>-<utwor>-teledysk.js` z całym rdzeniem (oś, sceny, reżyser, momenty, ustawienia, dźwięk). Niczego nie nadpisuje.
3. Opcjonalnie: beaty z ręcznych znaczników Audacity (`python scripts/beaty.py --utwor <utwor> --znaczniki …`), głośność
   wokalu (`python scripts/obwiednia.py --utwor <utwor>`, potem import w muzyka.js), miniatura (`npm run snap -- <id> 20`
   → ffmpeg do `public/assets/miniatury/<id>.jpg`; bez niej karta jest bez obrazka).
4. Dalej: prawdziwe sceny zamiast `start` (scena stała w głównej scenie three.js albo pełnoekranowa z własną sceną i kamerą
   – wzór: sceny Fix That), momenty w `MOMENTY` modułów, ustawienia przez `settings.folder`, ścieżki stanu na osi.

## Uruchomienie
- Strona: https://boryspimpek.github.io/animations/ (repo github.com/boryspimpek/animations, publiczne).
  `npm run publikuj` (scripts/publikuj.mjs) – build + wymuszony push `dist/` na gałąź `gh-pages` (Pages: Deploy from a branch,
  gh-pages, root) → strona po ~1 min. Kod idzie na `main` osobno (commit + push). GitHub Actions na koncie zablokowane
  (billing, 07.12) – workflow `.github/workflows/pages.yml` tylko ręczny, na później.
  `base: '/animations/'` tylko przy build/preview (vite.config.js).
- Autor vs widz (`AUTOR` w `src/core/tryb.js` = `import.meta.env.DEV`): w `npm run dev` oś czasu i ustawienia zapisują do
  `dane/*.json`; na stronie widz może edytować, ale nic się nie zapisuje (bez localStorage), brak przycisków sesji
  i zamrożonej wersji, w ⚙ jest „↺ back to original” (przeładowanie = wersja autora = jego „początek sesji”).
- `npm run dev` – serwer Vite (http://localhost:5173), hot reload po zapisie pliku.
- `npm run build` – sprawdzenie, czy wszystko się kompiluje; `npm run preview` – zbudowana strona (http://localhost:4173/animations/).

## Układ strony (src/main.js, src/core/odtwarzacz.js, index.html, src/style.css)
Strona i `npm run dev` wyglądają tak samo (plan: `PLAN-strona.md`). Bez `#…` w adresie – strona startowa z miniaturami
(`public/assets/miniatury/<id>.jpg`, opis karty z `meta.opis`). Teledysk: obraz 16:9 na całe okno, górny pasek (← start,
przełącznik teledysków, 🎥 Free cam, 🎬 Direct, ⚙ Settings, ? skróty), dolny odtwarzacz (▶/❚❚, 🔊, czas, bieżąca
linijka z `meta.markers`, oś ze znacznikami ujęć). Paski chowają się po 2,5 s bez ruchu myszki, gdy film gra i nic nie jest
otwarte. Teledysk startuje zatrzymany w 0 (duży ▶ – kliknięcie pozwala grać muzyce). ⚙ = lil-gui w `#settings` (foldery
zwinięte), na końcu „Settings file” i „Screenshot and recording” (main.js). Oś czasu (🎬) stoi nad odtwarzaczem.

## Kontrakt modułu animacji (wzór: plik z `scripts/szablon/teledysk.js` albo `src/animations/21-fixthat-teledysk.js`)
```js
export const meta = { title, opis, order: NN, background, frame: { width: 1920, height: 1080 }, duration, markers, audio };
export default function setup(ctx) {
  return {
    update(t, dt) {},      // co klatkę; t = czas w s (stoi na pauzie); skok = update(t, 0) → stan liczony z t
    resize(size) {}, render() {}, dispose() {},   // opcjonalnie (render zamiast renderer.render, np. scenes.render())
    audio,                 // createAudioSync (🔊 przełącza audio.enabled)
    get directing() {}, set directing(v) {}, // oś czasu (🎬, timeline.visible)
    get freeCam() {}, set freeCam(v) {},     // wolna kamera: reżyser odpuszcza, rządzi myszka (🎥, C)
    marks() {},            // [{ t }] znaczniki ujęć na osi odtwarzacza
  };
}
```
- `meta.frame` – stały kadr (render zawsze w tej rozdzielczości, obraz wpisany w okno z pasami; WebM i PNG mają ten kadr).
- `meta.duration` włącza odtwarzacz; ←/→ przewijają o 2 s (Shift: 0,1 s), Home – początek.
- Adres `#id?klucz=wartość` – parametry teledysku (`new URLSearchParams(location.hash.split('?')[1])`), także w snap:
  `npm run snap -- "21-fixthat-teledysk?napisy=0" 14.6`.

## Teledysk „Pure Absurdity” (src/teledyski/pure-absurdity/)
Scenariusz: `piosenki/pure-absurdity/scenario.txt` (luźna inspiracja). Muzyka `public/assets/pure-absurdity/pure-absurdity.mp3`, timingi `dane/timings.json`.
Tempo: ok. 73,9 BPM, piosenka lekko pływa. Beaty w podwójnym podziale (co ~0,406 s, `BEAT_SEC`) z RĘCZNYCH znaczników
użytkownika z Audacity (`piosenki/pure-absurdity/Etykiety.txt`, znacznik co 4 beaty, nr 35 pominięty jako omsknięcie):
`python scripts/beaty.py --znaczniki piosenki/pure-absurdity/Etykiety.txt --pomin 35`. Bez `--znaczniki` skrypt liczy mapę tempa z perkusji
(librosa). Stare wykryte beaty w `beats_detected`. Kick na „day of” ≈ 13,1 s = beat 31. Nie wpisuj tempa na sztywno.
Jedna scena „miasto” (pas „sceny” – miejsce na wstawki). Klocki teledysku:
- `muzyka.js` – `beat(t)` (pulse/sway/steps), `LINES`, `markers()`, `createAudioSync()` (z src/core/piosenka.js).
- `styl.js` – `createStyleKit`: obiekty rejestrowane z rolą (`kit.reg(mesh, 'building')`), `kit.apply('komiks')`
  podmienia materiały/światła/tło. W rysunku technicznym kontury budynków, ulicy i ram okien są szkicowe (odręczne,
  za narożnik, `sketchMat`, ustawienia `STYLES.blueprint.sketch`, folder GUI „Sketchy outlines (blueprint)”); dodatkowe linie
  w tym stylu: `kit.regLines(lineSegments, { alt, kind })` (siła z `sketch[kind]`, np. `sketch.okna`). Framugi świecących okien
  rysowane ciemnym tuszem (atrybut `aLit`, kolor roli `windowFrameLit`): stan ustawiają okna.js (`windows.setBlink`)
  i disko.js (`windows.setOver`), klip.js wywołuje `city.flushWindows()` co klatkę. Style: **rysunek techniczny** (`blueprint`) i **komiks** (`komiks`),
  przełączane w trakcie klipu (przejścia stylu). Style papier i neon (oraz bloom) usunięte 09.12.
- Kolory: foldery „Colors – <styl>” w ⚙ (`kolory.js`, kwadraciki z paletą; widać folder bieżącego stylu), zapis przez
  ustawienia → `dane/ustawienia.json`, sekcje `kolory.blueprint` / `kolory.komiks` (dawny kolory.json przeniesiony 09.12).
  `applySavedColors` wstawia je w palety STYLES przed budową sceny; `setStyleColor` z kolorem z kodu przywraca paletę z kodu
  (też tablicę – np. budynki komiksu w kilku kolorach). Pozostałe foldery ⚙ (ruch, gagi, kot, światłocień, szkic) też są ustawieniami.
- `wymiary.js` – oznaczenia rysunku technicznego na budynkach (łańcuch wymiarowy + koty ▼), budynki w `ARRANGE.wymiary`
  (`{ b, h, w, kota, zero }` – rysowane tylko podane oznaczenia; true = prawdziwa wartość, napis = własny tekst).
  Tabliczka rysunkowa (PURE ABSURDITY · 4:20 (APPROX.)) w prawym dolnym rogu – w kamera.js, przypięta do kamery.
- `gagi/tytul.js` – napis tytułowy na wstępie „PURE ABSURD / MUSIC VIDEO” przypięty do kamery (gag `tytul`, ok. 0,9–6 s,
  zanim kot wejdzie w kadr): linie pomocnicze, litery przybijane jak pieczątki co ¼ beatu (krój jak pieczątka CERTIFIED ABSURD
  na końcu – klamra), podtytuł z maszyny do pisania, rozpad – litery odpadają i spadają. Ustawienia: `ARRANGE.tytul`.
- `gagi/przepasc.js` – dziura: okładziny ścian (rola `chasmWall`, odcień/kreskowanie wg ściany przez tint: 0 prawa, 1 tylna,
  2 lewa; tekstura warstw gruntu ciemniejąca w głąb), kreski w narożnikach, ułamane rury (PCV/miedź), korzenie,
  skamieniała kaczka (rola `fossil`), kable, rura z wodą, miarka głębokości.
- `kamera.js` – `createView`: jedna kamera perspektywiczna (sterowana przez reżysera, `view.direct`), niebo przypięte do kamery.
- `postac.js` – `createHero(THREE, kit)` + `hero.pose({...})`, `kf()` do klatek kluczowych.
  Bohater: Ludzik (bez nosa, cały biały, czapka z daszkiem; wymiary w `V`), chód z `swag` (luzak). Warianty B/C usunięte 07.12.
  Chód: stopy stawiane na chodniku (odwrotna kinematyka w `walkLegs`), lądowanie dokładnie na beat (co 2 beaty, na beatach nieparzystych
  = mocne uderzenia; bohater rusza w `T_WALK` = 12,6715 s w klip.js, beat 30), stopa stoi przez 1 krok.
  `pose({ phase, stride })` – stride musi = długość kroku (STEP).
- `miasto.js` – `createCity`: ulica, budynki, latarnie, neon, drogowskaz.
- `disko.js` – dyskoteka w oknach od "Impossible?" (gag `disko`): nakładka na każde okno (miasto.js, `userData.disco`,
  rola `disco`, kolor z instanceColor), biały błysk na start, potem co 8 beatów wzór: iskry → fala → piętra → błysk.
  Wzory co `dlugosc` beatów od startu `od`. Ustawienia: `ARRANGE.disko` (od, do, dlugosc, kolory).
- `okna.js` – życie w oknach (gag `okna`): pojedyncze okna zapalają się / gasną na beat (nakładki na okna z
  `bd.g.userData.windows` z miasto.js, stan z numeru beatu), w kilku oknach firanka i zaglądanie (zapala się światło,
  firanka odsuwa się, wygląda ktoś albo kot, mruga, chowa się). Ustawienia: `ARRANGE.okna` (szansa, seria, zagladania
  { t, dx, kto, pietro }).
- `gagi/arkusz.js` – zakończenie (gag `arkusz`): po złożeniu drzwi wokół kadru rysuje się rama arkusza (margines w kolorze
  `paper`, strefy 1–8 / A–D), tabliczka wjeżdża w róg ramy (`view.sheetP` w kamera.js), NOBODY przekreślone + łapka kota,
  potem pieczątka z drzwi.js. Start: `ARRANGE.arkusz.od` [s].
- Bohater: poza `thumb` (kciuk w górę bliższą ręką, nogi idą dalej) – na „neat” w L12 (hero() gagu puzzla).
- `hydrant.js` – amerykański hydrant przy krawężniku (rola koloru `hydrant`), miejsce w `ARRANGE.hydrant`
  (`b: -1` = budynek na lewo od B1; ujemne numery liczą w lewo od B1). Podskakuje na beat jak latarnie.
  Gag `hydrant`: kapie → cieknie → pryska na beaty → wybuch (`ARRANGE.hydrant`: kapie/cieknie/pryska/wybuch
  w sekundach): kopułka w niebo, fontanna, kałuża. Krople = InstancedMesh, każda liczona z czasu
  (moment wylotu + parabola, lądowanie na chodniku albo na dachu). Kot z intro idący wtedy po dachu się płoszy
  (`strach` w createCat: podskok nastroszony – poza `puff` – i ucieczka biegiem).
- `klip.js` – `createClip(ctx)`: oś czasu bohatera (`heroTimeline(M)`: LOOK, rzut, `heroX(t)` – gdzie bohater będzie
  w danej chwili; gagi ustawiają się względem tego) + miasto + gagi.
- Momenty (pas „⏱ moments” na osi czasu, sekcja `momenty` w os.json – zapisuje się cały zestaw; podpowiedź przesuniętego
  momentu pokazuje wartość z kodu): domyślne sekundy w kodzie – `M_BOHATER` w klip.js, `MOMENTY` na górze plików gagów
  (drogowskaz, neon, samolot, napisy, kot-taniec) i czasy w `ARRANGE` (lista `ARRANGE_MOMENTY` – klucz, etykieta, ścieżka).
  `createClip` bierze obecne wartości z osi (`M = timeline.moments(MOMENT_DEFS)`, `AR = arrangeAt(M)`, gag dostaje
  `momenty: sub(M, 'gag')`). Czasy wspólne kilku gagów nie mają osobnych momentów (LOGIC = „bohater: Logic”, sznurek =
  „nitka przecięta” neonu, litery na dachach = „kot: obrót/ta-da”).
- `gagi/*.js` – jeden gag = moduł (`MOMENTY` – domyślne sekundy z etykietą) + `createX(THREE, kit, { heroX, momenty })` →
  `{ groups, update(st, b, G), dispose, hero?(st) → { look, nod, turn, lean } }` (`momentValues(MOMENTY, momenty)`).
  Momenty w sekundach od początku utworu (komentarz mówi, przy jakim słowie); bez `wordTime` i bez dociągania do beatu
  (wartość na beacie wpisana wprost). Szczegóły w środku gagu mogą iść w beatach względem momentu
  (`beatTime(beatPos(t0) + n)`), litery napisów – w rytm śpiewanych słów.
  Nowy gag: utworzyć w `createClip` i dodać do `gagObj` w klip.js; jego momenty dopisać do `MOMENT_DEFS`.
- `gagi/kot.js` – czarny kot w intro: wskakuje na dach B3, idzie w lewo po dachach pierwszego rzędu (B2, B1, dalsze),
  krok = 1 beat, skok z beatu na beat, na ostatnim dachu siada. Ustawienia w `ARRANGE.kot` (start – moment „kot wskakuje”), suwaki w folderze „Cat on the roofs”.
  Role kolorów `cat` / `catEye` / `catRim` (obrys = odwrócona skorupa). Szkielet z pozami: `createCatRig` (też taniec: up, arm, step, dip).
- `gagi/kot-taniec.js` – ten sam kot w zakończeniu: czeka na płycie 35 (od 45 s; kot z intro wtedy znika), na „Pure” (L13) tańczy
  na tylnych łapach, „heavy” → obrót, „beat” → ta-da; gdy wyrastają drzwi, biegnie do nich i wskakuje beat przed bohaterem
  (przycinany płaszczyzną drzwi). Miejsce i czas: `ARRANGE.kotTaniec`.
- Kamera: reżyser z rdzenia; zamrożona wersja `dane/oryginal/os.json` – ujęcia autora z 07.12.2026, NIE zmieniać, chyba że
  użytkownik poprosi.
- Wspólny język miejsc z użytkownikiem (`numeracja.js`, tylko z adresu `?num=1` – nie ma go w ⚙):
  płyty chodnika 1, 2, 3… (1,5 m, płyta 1 = start bohatera, `slabX(n)`), budynki pierwszego rzędu B1, B2…,
  latarnie L1, L2… (co 4 płyty). Czas: sekundy albo słowo z tekstu. Układ gagów: blok `ARRANGE` w klip.js.
- Kinetyczna typografia: `napisy.js` (płaskie słowa z odsłanianiem `createWordRow`, rząd osobnych liter z cieniem
  `createLetterRow` – pivot na dole glifu, do animacji litera po literze, cień w roli `typoShadow`; litery 3D z belek `createBarWord` –
  własny krój, w paczce three nie ma fontów) + `gagi/napisy.js` (osobne gagi `napis*`: LOGIC, jezdnia, sznurek, wstawka
  z instrukcją przed kamerą, CHAOS, między liniami, puzzel, PURE ABSURDITY na dachach). Jezdnia: litery spadają pionowo
  i plaskają płasko z rozbryzgiem farby, WEIRD krzywe i chwiejne. Między liniami: litery wyskakują od dolnej linii,
  na „lines” linie zaciskają się i zgniatają napis, potem pompują na beat. CHAOS: krzywe pieczątki co beat z rozbryzgiem,
  na „steals” wyskakują pionowo jak pop-up i lecą z płytami w przepaść, wymachując się. Miejsca w `ARRANGE.napisy`,
  czasy ze śpiewanych słów, kolory: role `typo`/`typoAccent`/`typoCoral`.
  Strona instrukcji z wstawki L8 (ramka, siatka, nagłówek, fig. A/B, odwrót z kaczką, pieczątki) rysowana na canvasie
  w `strona-instrukcji.js` (miejsca w `PAGE`), kolor tuszu z roli `typoInk`, pieczątki `typoCoral`. Użytkownik odrzucił CRAZY STREAK i dymek nad
  głową (za dużo naraz) oraz mały napis „READIN' ALL THE NONSENSE”.
- Przejścia stylu: ścieżka stanu `styl` na osi czasu (klip.js, `styleAt(t)`), znaczniki { t, wartosc, fx? } w `dane/os.json`.
  T (przy otwartej osi) – przejście w bieżącej chwili (blueprint ↔ komiks, dociągane do beatu), efekt nowych przejść
  wybierany w pasku osi („effect (T)”), zmiana efektu w inspektorze.
  Efekt przejścia na przełączenie (`fx`: cut / flicker = mrugnięcie 0,3 s / page = przewrócenie strony 0,6 s, `dur` nadpisuje
  długość) – cięcie i mrugnięcie we wspólnym `src/core/przejscia.js`, strona w `przejscie-fx.js`; „strona” renderuje stary styl do bufora i nakłada shader z zagięciem kartki. Tekst na papierze: rola `typoInk` (kolor tuszu).
Animacja: `11-pure-teledysk`.

## Teledysk „Fix That” – diwa AI (src/teledyski/fix-that/, animacja `21-fixthat-teledysk`)
Piosenka w klimacie lat 20. (jak broadwayowski jazz), śpiewa kobieta: AI roastuje ludzi. Bohaterka: chibi (duża głowa),
zamiast głowy monitor-kineskop, którego ekran jest twarzą. Muzyka i timingi (152 BPM, 123 s, tekst ze słowami) są w
`piosenki/fix-that/` i `dane/timings.json`. `muzyka.js` – beaty (ok. 0,403 s), słowa, `vocal(t)` z `dane/wokal.json`.
Teledysk gra muzykę (🔊 w odtwarzaczu, `?muzyka=0` wycisza), ruchy idą po prawdziwych beatach, ekran: fala z wokalu,
gdy śpiewa, w przerwach symbol bieżącego ruchu. Sceny: klub (stała), zapalniczka, maszyna.
- `ekran.js` – canvas z symbolami (fala przy śpiewie, ?, !, kropki, 404, HA HA, oczy z rzęsami, przewracanie oczami,
  MIC DROP) + shader kineskopu (bursztynowy fosfor, wyłączanie: kreska → punkt).
- `diwa-rurki.js` – `buildDivaHose`: styl „gumowych rurek”
  (kreskówka lat 20./30.), strój wybrany przez użytkownika: sukienka z frędzlami, opaska z piórem, perły (frak odrzucony),
  proporcje chibi `PROP_DEF` / `dimsHose()`. Ręce/nogi to rurki liczone co klatkę krzywą bark→łokieć→nadgarstek
  (bez przegubów), nogi zaczepione przy rąbku sukienki (nie przebijają), rękawiczki z mankietami, MeshToonMaterial.
  Naszyjnik zaczepiony u podstawy szyi (`PEARL`: od, drop, kat). Frędzle/perły/pióro i ciężka głowa: bezwładność = poza
  z chwili wcześniej. Scena też płaska (`toonify` w scena.js) i kontur tuszem (przebieg normalne+głębia, `InkShader`, grubość dla 1080p).
- `klub.js` – `createClub`: THE TOKEN CLUB (pusty, bez gości): sala (dywan Art Deco, boazeria, kinkiety-wachlarze, belki),
  scena (podest, front podestu `apron` pod napisy, rampa – żarówki pulsują na beat losowo, po kilka naraz, przy dęciakach więcej; `club.rampa` { szansa, blysk, tlo }, suwaki w ⚙ „Light and smoke”), rama Art Deco z wachlarzem i podświetlanym napisem klubu,
  czerwone kurtyny podwiązane złotymi sznurami z chwostami, lambrekin z frędzlami, ekran rzutnika (`screen`, pod plansze),
  rzutnik na końcu sali ze snopem (na nadprożu zamiast napisu klubu mechaniczny licznik tokenów przez cały klip, `KLUB.licznik`: 9 bębenków, od 0 wykładniczo do 999 999 999 na końcu piosenki; bębenek kręci się najwyżej `limit` cyfr/s (jedności, wyższe rzędy wolniej) – ponad limitem cyfry „w biegu”, żeby każdy rząd było widać), 13 stolików z lampkami i krzesłami, pianola, drzwi speakeasy z okienkiem; reflektory
  prowadzące (`aim(punkt)`), smugi z dymem (shader), mgła, kłęby dymu (sprite). Wymiary i miejsca w `KLUB`.
- `obraz.js` – `createPipeline`: render → kontur (InkShader) → poświata → film (FilmShader); `noInk` – bez konturu.
  Zestawy wyglądu `WYGLADY` (klub – kolor, niemy – cz.-b. zapalniczki, noir – maszyny; pola kontur, poswiata, ziarno, migotanie,
  winieta, czb, podbarwianie, drganie), `setLook(pipe, w)`. ⚙ → Picture: folder na scenę (klub, zapalniczka, maszyna) –
  „look” wstawia zestaw, suwaki go poprawiają (zapis w ustawieniach `obraz.<scena>`).
- `paleta.js` – kolory ról Fix That (`PALETA`: klub, diwa, pianola, dety, mikrofon; moduły czytają je przy budowie),
  ⚙ → Colors → <grupa>, zapis `kolory.<grupa>` w ustawieniach, zmiana przebudowuje teledysk. Sceny pełnoekranowe – kolory w plikach scen.
- `pianola.js` – `createPianola` (w klubie, miejsce `KLUB.pianola`): kreskówkowa pianola grająca sama – klawisze wg nut
  z `dane/pianino.json` (`python scripts/nuty.py --utwor fix-that` – przybliżone nuty pianina z mp3: onsety + CQT,
  eksport `PIANO_NOTES` w muzyka.js), skrzynia skacze/zgniata się na uderzeniach, klapa kłapie, rolka z dziurkami tych
  samych nut, pedały, metronom, lampka, wylatujące nutki. Ustawienia w `pianola.params` (skok, klapa, nutki).
- `dety.js` – `createBrass` (w klubie, miejsce `KLUB.dety`, układ instrumentów `DETY`): sekcja dęta grająca sama –
  złote trąbka, saksofon i puzon lewitują na prawej części sceny, bokiem do widowni (czary w stronę diwy), zwarta grupa
  w jednej płaszczyźnie (użytkownik: nic nie wysunięte do przodu): trąbka tuż obok saksofonu, saks z prawej, puzon nad nimi. Kiedy grają: `dane/dety.json` (`python scripts/dety.py --utwor fix-that`
  – demucs htdemucs_6s, ścieżka „reszta” = dęciaki, rejestry: puzon nisko / saks środek / trąbka wysoko, głośność 30/s
  + ataki; eksport `BRASS` w muzyka.js). KIEDY grają naprawdę – ścieżka stanu „🎺 brass” (`dety`) na osi czasu
  (21-fixthat-teledysk.js): znaczniki { t, wartosc: normal | mocno | bardzo } w `dane/os.json`; moc trwa do następnego
  znacznika, przed pierwszym normal. Klawisze 1/2/3 wstawiają znacznik w bieżącej chwili (dociąganie do beatu), drugie to samo
  w tym miejscu usuwa. Zmiana od razu przez `dety.setMarks(list)` ({ t, moc }). Pierwsza wersja przepisana z Audacity (`piosenki/fix-that/dety.txt`). Moc 1/2 × głośność rejestru,
  wzrost mocy = wspólne dmuchnięcie całej sekcji.
  Grający podnosi czarę, czara rozdyma się na atakach, wentyle/klapy się wciskają, suwak puzonu jeździ, z czar lecą nutki
  (te same co z pianoli). Przy „normal” tylko lekko podskakują do beatu (lądują na beacie). Stemy demucsa nie są
  trzymane w projekcie – skrypt liczy je od nowa (ok. 1 min), `--stemy KATALOG` pomija ten krok.
  GUI: folder „Brass section” (bujanie, dmuchanie – siła, czary – częstość: tylko ataki / co 2 beaty / co beat / co pół
  beatu – czary pompują też na siatce beatów, gdy sekcja gra).
- Intro: przejazd kamery jest w ujęciach reżysera; reflektory wchodzą na beat – moment „światła” (`M_KLUB.swiatla`, 9,288 s); ekran diwy (Clawd) świeci od początku klipu, bez efektu włączania.
- `sceny/*.js` – sceny pełnoekranowe poza klubem: własna scena, kamera i łańcuch obrazu; `{ T, update(t, blok), view(pos, look,
  fov, t), render(), resize, dispose, pipe }`. Kiedy je widać – bloki na pasie „sceny” osi czasu (`src/core/sceny.js`;
  klub = scena stała, zapalniczka 18,653–25,693, maszyna 56,5–70,878); przesłona otwiera się i zamyka na krańcach bloku.
  Kamera = ujęcia reżysera tej sceny (`scena` w ujęciu); w `view` scena dodaje tylko swój drobny ruch (przełącznik
  „full-screen scenes”, `?sceny=0` – sam klub).
  Wygląd obrazu sceny: `WYGLAD` w pliku sceny (zestaw z obraz.js), poprawki w ⚙ → Picture → <scena> (adres `?ziarnoZap=…&ziarnoMasz=…`).
  `sceny/zapalniczka.js` (wersy 2–3, ok. 18,6–25,5 s): niemy film cz.-b. (FilmShader `uBW`, przesłona `uIris`, drganie
  `uWeave`, `uKeep` – ręczne podbarwianie: mocne i jasne kolory zostają, np. żółty płomień, czerwone HOT; kolor dobierać
  głęboki, bo OutputPass robi tone mapping całego obrazu i jasne kolory blakną do bieli), gość z gumowymi rurkami sterowanymi punktami (`makeHose` z diwa-rurki.js;
  dłoń sięga dowolnie daleko; dłonie schematyczne – łapka bez palców, „palec” = łapka się wydłuża), napis na dole jak w kinie niemym (słowa w rytm, cenzura). Oś czasu `T` ze słów.
  Od sięgania akcja idzie po beatach (nie po słowach); dotyk – moment „dotyk płomienia” (`MOMENTY.dotyk` w zapalniczka.js, na osi czasu; na beacie,
  22,965 – użytkownik przesunął go wcześniej, żeby dłużej machał; wcześniej niż ~22,9 gość nie zdąży kiwnąć nad tabliczką),
  wyskok i lądowanie zaraz po nim, potem ok. 1,6 s machania poparzoną łapką (`T.wave`,
  łapka w górze obok głowy, nie zasłania HOT; dmuchanie było i zostało odrzucone – słabo czytelne); kadr trzymany do „hot” + 0,75 s.
  Po płomieniu gość zapala cygaro (`T.light`, czerwony żar, dym dopiero od zapalenia). Płomień NIE jest w `noInk` (inaczej kontury rzeczy za nim
  prześwitują i wygląda na przezroczysty). Jasna boazeria, żeby ciemny frak nie zlewał się z tłem; kontra z tyłu przepalała biały obrus – nie dodawać.
  Światła przy małych obiektach: PointLight z `decay 0` i krótkim zasięgiem (przy 1/d² sąsiednie rzeczy przepalają kadr).
  Wygląd (08.12): półmrok + reflektor z przodu (SpotLight `key`, okrągła plama na ścianie z dużym cieniem gościa), spokojniejsza
  ciemniejsza tapeta; pstryknięcia = pomarańczowe iskry + ciepły błysk; po zapaleniu reflektor przygasa do 40%, a kadr prowadzi
  bursztynowe światło płomienia (`flameLight`, 0xff8a00, decay 0, zasięg 2 m – zostaje w cz.-b., jak bursztyn w maszynie).
  Kamera: zbliżenie z góry na jasną zapalniczkę na tle czarnego fraka (nad nią marszczące się brwi; od dołu oczy zasłaniały
  brwi) → odjazd do planu ogólnego przed płomieniem → lekki najazd do dotyku (ujęcia na osi); w `view` podskok kadru przy wystrzale.
  Napis = plansza niemego kina (czarne pole, podwójna ramka, wachlarze, prosta szeryfowa) z własnym `normalMat`
  (`depthFunc: AlwaysDepth` – przy depthTest: false WebGL nie zapisuje głębi), inaczej kontur stolika przekreślał litery.
- `sceny/maszyna.js` (wersy 13–16, ok. 55,8–71 s): maszyna do pisania pisze sama, taśma dwukolorowa – prośby
  człowieka czerwone (zostają w kolorze), AI czarne. Treść = lista znaków { t, row, col, ch, red } (słowa w rytm
  śpiewu), stan kartki liczony z `t`. Na kartce TYLKO dialog z tekstu piosenki (użytkownik odrzucił wstawki: blok
  tekstu, XXXX, literówki, tekst na rulonie – za szybko do czytania). Gagi bez czytania: plama po kawie, „shorter” –
  górna część kartki odpada (kawałki z jednej tekstury: `piece()`), pusty rulon (kamera odjeżdża w górę i wraca do
  linii pisania). Wers 16 pisze się zwyczajnie, kadr trzymany 0,45 s po „wrong!” – użytkownik odrzucił przewijanie
  wstecz, nożyczki i rozdarcie kartki (za szybko, nie wiadomo co się dzieje). Bez dźwigni czcionek (użytkownik: za dużo ruchu,
  i tak wiadomo, że to maszyna); klawisze wciskają się przy każdej literze.
  Wózek i przesuw kartki płynne, w pełnym klatkażu (`smoothCursor`: suma odpowiedzi wykładniczych na skoki kursora,
  liczona z czasu); kamera idzie za wózkiem w 50% (w `view`, gdy jest bliżej niż pełny plan – według z kamery).
  Światło noir: lampa biurowa z lewej (SpotLight z cieniem, smuga = addytywny stożek w noInk, kurz = Points liczone z czasu;
  cień dźwigni i ramienia lampy wyłączony – padał na tekst; tył klosza zamknięty), hemi słabe. Lampa przygaszona (0,85),
  z prawej CAŁY CZAS bursztyn (`amber`, `amberWash`) – ekran-głowa diwy poza kadrem; uKeep go zostawia. Użytkownik zrezygnował
  z pulsowania bursztynu przy odpowiedziach AI – ten ciepły wygląd ma być stały.
  Kamera (ujęcia sceny „maszyna” na osi czasu): pełny plan biurka (telefon-świecznik, filiżanka, stos kartek) od 56,5 s stoi do „Write”
  (60,5; użytkownik: wygląda świetnie, ma być czas się przyjrzeć) → najazd do planu średniego (klawisze-duchy
  i kartka, w 1080p czytelne) do 61,5 → dojazd do zbliżenia 63,9–64,9, powolny najazd do „Sure.”, odjazd w górę przy pustym
  rulonie (67,25–68,9). Smuga słabnie z przybliżeniem (odległość kamera–punkt patrzenia, w `view`). Zbliżenie bez klawiatury – inaczej tekst za mały i czerwień szarzeje. Pionowa kreska na kartce = rysa filmu (FilmShader), nie błąd.
  Kolory maszyny: korpus grafitowy (na czarnym kontur ginął), gałki czarne, wałek ciemnoszary, jaśniejsza ściana; kontur 2,1. Bez dociskacza
  papieru (zasłaniał wiersze). Kartka rysowana przyrostowo
  w `render()` (pełne przerysowanie tylko przy skoku wstecz) i przycięta pod linią pisania (`clippingPlanes`).
- Kontur (obraz.js): przebieg normalnych podmienia materiały siatek (nie `overrideMaterial`); siatka może mieć
  `userData.normalMat` (np. z tą samą płaszczyzną przycięcia); sprite'y/linie i `noInk` są w nim ukryte. Domyślny materiał
  normalnych jest jednostronny – cienkie powierzchnie oglądane od środka (czary dęciaków) potrzebują dwustronnego `normalMat`,
  inaczej kontury rzeczy za nimi prześwitują.
- Zrzuty ciężkich scen: snap czeka na zrzut do 180 s (programowy renderer + zajęty procesor).
- Początek klipu na ekranie za diwą: plansza kontrolna PLEASE STAND BY (`drawStandBy`, własna – godło to kineskop-głowa
  diwy, nie kopia grafiki z Fallouta), potem odliczanie jak na początku taśmy 8 → 2 (`drawLeader`, cyfra co 2 beaty),
  kończy się, gdy na terminalu pojawia się znak zachęty komendy. Brud taśmy `filmDirt` (12/s). PLEASE STAND BY jest też wszędzie,
  gdzie na ekranie nic nie ma (`update` w createTitles).
- Po ostatniej planszy WHAT THE — (outro, ok. 104,3 s) do końca klipu na ekranie-głowie znów Clawd (wpis `tv` w buildCues,
  także przy śpiewanym „know”; wyłączenie z ruchu „koniec” działa dalej).
- Przed pierwszym słowem: na ekranie-głowie diwy maskotka Clawd (pixel-art, tryb `clawd` w ekran.js, pomarańczowy fosfor) od początku klipu do pierwszego słowa (wpis `tv` z `kolor`,
  teledysk ustawia `uTint` ekranu; bez koloru – bursztyn); na ekranie za diwą terminal wpisuje komendę „> RUN AI.EXE” w miejscu i czcionką pierwszego wersu (bez strzałki – użytkownik: zbyt nachalne),
  potem czyszczenie ekranu (styl `kredaAI`, `drawChalkAI`, ok. 9,5–11,5 s).
- Ekran za diwą w wersach 0–1 = terminal jak stary monitor (zielony fosfor, Courier, poświata, linie skanowania, PEŁNY
  prostokątny kursor – przy pisaniu stoi, w spoczynku miga; `termFinish`): wersy pisane znak po znaku w rytm śpiewu,
  na całej powierzchni (`termLayout`: największa czcionka, która się mieści, przerwa między wersami; bez wzorów, Q.E.D.
  i splątanej linii – użytkownik je usunął; kadr dopasowuje sam). Styl nadal nazywa się `kreda` (dawniej
  kredowa tablica – użytkownik wolał terminal). Wpis `styl: 'tryb'` na `tv` wymusza tryb ekranu diwy (np. przewraca oczami).
- `napisy.js` – napisy (plansze niemego kina): `buildCues({ LINES, wordTime })` → lista wpisów { gdzie, od, do, rodzaj, … }
  z czasami ze śpiewanych słów, `createTitles(THREE, { club, KLUB, camera, scene, LINES, cues })` → `update(t)` zwraca
  stan ekranu diwy (`{ mode, text, t0 }` albo null). Nośniki: `ekran` (ekran rzutnika), `front` (neon na froncie podestu),
  `deski` (światło na deskach), `plansza` (pełny kadr przypięty do kamery, nie w noInk), `tv` (ekran-głowa diwy: tryby
  `tekst`, `grawlix` w ekran.js). Rodzaje: karta (słowa odsłaniane w rytm śpiewu), pieczątka (czerwony tusz, uderzenie),
  neon (złote litery zapalane po kolei, żarówki), światło. Przekleństwa: `cenzura()` → #@$%! + pieczątka CENSORED.
  Pokazane na refrenach (linijki 8 i 21); zwrotka 1: wersy 0–1 na ekranie-terminalu (`tablica(L, a, b)`),
  wersy 4–7 i 17–20 – każdy na osobnej karcie niemego kina (jak pytanie w refrenie); poza tym w zwrotkach grawlix na tv.
- `scenariusz.md` – scenariusz teledysku (wersja robocza; ustalone: cenzura przekleństw jako gag, paleta czerń/złoto/czerwień,
  klub THE TOKEN CLUB, najpierw pusty klub – ludzie później).
- Momenty Fix That (pas „⏱ moments”): światła (klub), dotyk płomienia (zapalniczka), plama po kawie, kartka odpada, pusty
  rulon (maszyna – `MOMENTY` w maszyna.js); momenty scen jadą z blokiem sceny przy przeciąganiu.
- `ruchy.js` – ruchy 8-beatowe (śpiew, krążenie biodrami i fala ręką – oba przy mikrofonie, jazz hands, charleston, shimmy, wskazuje, pstrykanie, kankan, nie-nie palcem,
  piruet, wzruszenie ramion, ukłon, koniec) + stan ekranu do każdego; ruchy poza mikrofonem stoją na x = ±0,3,
  każdy zapętla się bez skoku (u 8 → 0). Piruet: `face` przez 2π, diwa liczy prędkość obrotu z zawiniętego kąta.
  `poseAt/screenAt(mode, b)`: mode = klucz ruchu (pętla), 'pokaz' albo choreografia [{ b, ruch }] (ruch od znacznika od początku,
  przenikanie 1 beat, przed pierwszym znacznikiem stoi w miejscu i pozie startowej pierwszego ruchu; `koniec` się nie zapętla).
- Choreografia diwy: ścieżka stanu `diwa` na osi czasu, znaczniki { t, wartosc: ruch } w `dane/os.json` (teledysk zamienia
  je na [{ b, ruch }]). M wstawia ruch wybrany w pasku osi („move (M)”) w bieżącej chwili (dociąganie do beatu).
  W teledysku ruch domyślnie „choreography (timeline)”.
- `scena.js` – `toonify` i mikrofon węglowy (pierścień na wysokości maskownicy, nie zasłania ekranu).
- Adres: `#21-fixthat-teledysk?ruch=jazz&diwa=0&muzyka=0&napisy=0&sceny=0`.

## Teledysk „Roast” – robot-komik (src/teledyski/roast/, animacja `31-roast-teledysk`)
Mówiony stand-up (nie piosenka): AI roastuje ludzkość ze sceny klubu komediowego. Robot to osobny bohater, nie diwa z Fix That.
Materiały w `piosenki/roast/`: `roast.mp3` (głos + podłożone śmiechy, 91,2 s), `vocal_timings.json` (timingi samego głosu,
88,07 s – czasy słów się zgadzają; w `dane/timings.json` duration = 91,187, żeby grał ostatni śmiech), `vocal_vocals.wav`
(sam głos), `lol.mp3` (same śmiechy – tylko do wstępnego ustawienia ścieżki widowni), `text.txt` (z adnotacjami [angry], [chuckling]), `robot-standup.html` – prototyp użytkownika zrobiony na szybko,
z którego przeniesiono scenę. Beaty wykryte automatycznie – przy mowie prawie nieużywane. Słowa oznaczone `check` zostają.
- `muzyka.js` – słowa, `vocal(t)` z `dane/wokal.json`.
- Śmiech widowni jak dęciaki w Fix That, ale BEZ zależności od nagrania (użytkownik tak chce): ścieżka stanu „😂 crowd”
  (`widownia` w `dane/os.json`, znaczniki { t, wartosc: cisza | smiech | ryk }, przed pierwszym cisza, klawisze 1/2/3).
  Cisza – spokój (wypełnia miejsca bez śmiechu), śmiech, ryk – podskoki, drgawki, „HA!”; przy ryku więcej i większych
  napisów, część sali wstaje. `publicznosc.js` – `createCrowd` (tworzy teledysk, `setMarks`), `power(t)` = siła poziomu
  z płynnym narastaniem / uspokajaniem (⚙ „Crowd”). Pierwszą wersję znaczników wpisał `python scripts/smiech.py
  --utwor roast` z `lol.mp3` (tylko gdy ścieżki nie ma; `--nadpisz` zastępuje ręczną pracę) – dalej ustawia użytkownik.
- `przedstawienie.js` – przebieg występu liczony z tekstu i śmiechu: mówi (linijka), puenta (po linijce śmiech > `SHOW.puenta`,
  zanim padnie następna), przejazd w przerwie ≥ `SHOW.przerwa` (miejsca z ziarnem), śmiech robota, momenty: wjazd, gniew,
  I'm kidding, chichot. Ustawienia w ⚙ „Performance”.
- `robot.js` – robot na kuli z prototypu; poza = średnia celów z ostatnich chwil (bez stanu), twarz na ekranie-canvasie
  (neutral / smug / happy / angry), usta z `vocal(t)`.
- `widownia.js` – widownia (InstancedMesh + kontur), ruch z `crowd.power(t)`.
- `dymki.js` – nakładka po łańcuchu obrazu (ortogonalna kamera w pikselach kadru): dymek z bieżącą linijką nad głową robota
  (słowa pojawiają się, gdy padają; puenta – żółty) i „HA!” nad widzami przy śmiechu; zamiast dymków HTML z prototypu.
- `obraz.js` – render → poświata → raster komiksowy → wyjście. `wspolne.js` – toon, kontur-skorupa, `rng`/`hash` (ziarno).
- `sceny/klub.js` – scena stała „klub”: ściana z neonami Stand-up / ROBO, kurtyny, rampa, reflektor ze snopem za robotem.
  Kurz: drobinki stoją w całej sali i powoli się unoszą (shader, z t), widać tylko te w snopie – snop idzie za robotem,
  kurz zostaje; ⚙ Club → kurz: ilość (0 = bez) / wielkość / jasność.
  Kamera w stożku światła (zbliżenia z przodu, widownia ze sceny) widziała całą jego „ścianę” – kadr zamglony; smuga
  i kurz przygasają płynnie, gdy kamera w niego wchodzi (w `render()`, po reżyserze), suwak „snop z wnętrza” (0,15).
  Kroje: systemowe zamienniki Bangers / Comic Neue / Pacifico (`FONT`).
  **Roast (31) jest skończony i opublikowany (ok. 1000 wyświetleń na IG w jedną noc) – nie zmieniać; nowe rzeczy idą do Roast 2.**

## Teledysk „Roast 2” – drugi występ robota (src/teledyski/roast-2/, animacja `32-roast2-teledysk`)
Osobny film (12.12): kopia całego Roast, ten sam klub (ceglana ściana zostaje), tylko bogatszy, z nowym tekstem.
Materiały: `piosenki/roast 2/` (ze spacją; utwór w kodzie = `roast-2`). Od 12.12 po południu użytkownik daje GOTOWE
nagranie: `nagranie.mp3` (głos + śmiechy, sam miksuje i przesuwa śmiechy; 91,13 s), `text.mp3` (sam głos, 77,5 s),
`text_timings.json`, `text_vocals.wav`, `text.txt`. Głos się nie zmienia, śmiechy tak; eksport zaznacza ręcznie, więc
końcówka może się trochę różnić. Film ok. 1:31, kończy się ze śmiechami (celowo ponad 1:30 – na YouTube zwykły film, nie short).
- Nowy eksport: `npm run mix -- --song roast-2` (`scripts/mix.mjs`, pliki zapamiętane w `dane/mix.json` z obwiednią
  głośności poprzedniego nagrania): kopiuje nagranie 1:1 do `public/assets/roast-2/roast-2.mp3`, wpisuje `duration`
  w `dane/timings.json`, sprawdza, czy głos w nagraniu leży na timingach słów (szuka `text.mp3` w nagraniu; ≥ 0,04 s →
  pytanie: [a] przytnij / dołóż ciszę na początku, [k] zostaw), i podaje, gdzie nagranie brzmi inaczej niż poprzednie
  (tam użytkownik poprawia znaczniki widowni). `--check` – sam raport. Zmieniony `text.mp3` → ostrzeżenie (timingi,
  usta, kamera i momenty były pod stary). Eksport użytkownika ma głos 10 ms za timingami – w normie.
  `wokal.json`: `python scripts/obwiednia.py --utwor roast-2 --wokal "piosenki/roast 2/text_vocals.wav"`.
- Ścieżka „😂 crowd”: pierwsza wersja z `smiech.py` (starego `laugh.mp3`); użytkownik dopasowuje ją NA UCHO – skrypty
  jej nie ruszają (wyraźna prośba 12.12).
- Nowe nagranie (12.12) dodało 1,58 s przerwy po wersie 6 („…step-counter app”): od wersu 7 słowa są o tyle później;
  kadry kamery i momenty przesunięte za słowami (kopie sprzed zmiany w `.mix/roast-2/`). W tej przerwie robot nie jedzie
  (`STAY` w przedstawienie.js) – inaczej losowanie miejsc przesuwa się o jedno i zbliżenia trafiają obok robota.
- Momenty (`przedstawienie.js`): wjazd 0 s (z lewych kulis, mówiąc „Chill out”), six-seven 40,27 (obie ręce przed sobą,
  na zmianę góra–dół jak w memie, ok. 1,6 s; cięcie na zbliżenie przesunięte za gest, na 41,8), niesmak „Pathetic.” 50,39
  i „telling ME” 61,16 (ZIELONA zdegustowana twarz zamiast czerwonego gniewu – użytkownik 12.12; krzywe brwi, falujące
  „ugh”, język, gdy milczy; robot się odchyla i macha ręką „fuj”; trwa do końca linijki; kolor w ⚙ Robot → disgusted face),
  mic drop 77,95 (od „losers” ręka z mikrofonem w bok, puszcza – mikrofon spada, przewraca się i zostaje na deskach do
  końca; osobna kopia mikrofonu w grupie sceny, poza w chwili puszczenia odczytana z robota; kadr planu pełnego 77,55–79,3),
  zjazd do prawych kulis 79,2. Gesty nakładane na wygładzoną pozę w `robot.js` (`apply`).
- Dalsze gagi (12.12): „crowd does six-seven” 42,95 – pierwsze 3 rzędy (i część 4.) powtarzają gest robota przez 2,4 s,
  na siedząco (`widownia.js`, osobne ziarno `rng(67)` – reszta sali bez zmian); ujęcie ze sceny na widownię 43,0–45,3
  (zastąpiło przelot użytkownika nad salą od tyłu – kopia w `.mix/roast-2/`). „OOOH!/OOF!/EWW!” (zielone) nad salą
  po obu niesmakach (`dymki.js`); gdy sali nie ma w kadrze (zbliżenie), wyskakują od dolnej krawędzi obrazu – sala
  „zza kamery”. „spotlight finds the mic” 81,0: reflektor przy pustej scenie przejeżdża na leżący mikrofon (`robot.micRest`)
  i zwęża się; finał 85,2–91,1: nisko przy mikrofonie → odjazd w górę do kratownicy. Ujęcia z góry na kratownicę:
  63,2–65,7 i finał (użytkownik lubi kratownicę z reflektorami). Neon-buźka przygaszony (świecił za głową robota).
  Miniatura karty i YouTube (`render/roast-2-youtube-thumbnail.jpg`, 1280×720) z kadru 51,0 s (zielona mina + OOF).
- Dymki (`dymki.js`, 12.12): kwestia dłuższa niż 48 znaków dzieli się na kilka dymków (`splitWords`: blisko środka, najchętniej
  po przecinku albo przed and / like / to / that…), kolejny dymek – od swojego pierwszego słowa; żółty dymek puenty tylko
  na ostatnim kawałku. Myślniki „—” z tekstu zamieniane na przecinki (użytkownik: dziwne). Kamera na widownię (patrzy
  w stronę +z) albo głowa robota poza kadrem → dymek znika (wcześniej skakał, dopasowując się do krawędzi).
  Stare momenty Roast („I'm kidding”, chichot) usunięte. Czas wjazdu / zjazdu w ⚙ „Performance” (entry, exit).
- Kulisy: podest sceny przedłużony do ścian bocznych (`room.js`, wings), robot jedzie z x = −11,5 i do +11,5
  (`SHOW.wing`), znika dopiero za |x| 11,2; reflektor zatrzymuje się na krawędzi sceny (|x| 7,5) i przygasa, gdy robot
  jest w kulisach – na końcu pusta scena przy brawach.
- `dane/os.json`: pierwszy plan ujęć Claude'a (12.12, 58 kadrów pod nowy tekst: szerokie na wjazd/zjazd, średnie na długie
  linijki, zbliżenia na „Ever.”, „Pathetic.”, „telling ME”, „Peace out”, kontrplany na salę przy rykach, dwa ujęcia zza
  pleców robota na widownię) – dalej poprawia użytkownik. `oryginal/os.json` pusty (jak w nowym teledysku);
  `ustawienia.json` z Roast (strojenie użytkownika). Antena robota bez cienia (od tyłu robiła zaciek na głowie).
Moduły dodane względem Roast (nowe pliki po angielsku, skopiowane pliki zostały z polskimi nazwami):
- `room.js` – sala: tylna ściana z jednej dużej tekstury 4096×2048 (cegły z fazą, przypalone/blade, wyszczerbienia,
  sadza u góry, wykwity soli nisko, kołki), ściany boczne z kinkietami (szklane tulipany + poświata na cegłach) i drzwiami
  EXIT, tylna ściana sali z podestem baru (półki z butelkami, podświetlenie, neon BAR – widać go w ujęciach ze sceny),
  scena (deski z przesuniętymi łączeniami, rysy, ślady kuli robota), czarny front, listwa, biała taśma na krawędzi,
  oprawki rampy, schodki z prawej, plakaty obok kurtyn (OPEN MIC, ROBO · LIVE TONIGHT…), rury w narożnikach.
- `curtains.js` – aksamitne kurtyny podwiązane złotym sznurem z chwostem (`CURTAINS.tie`), fałdy z ciemnymi dolinami
  (kolory wierzchołków), rąbek leży na deskach; lambrekin z łukami, złotą lamówką i frędzlami. ⚙ „Curtains”.
- `gear.js` – kolumny PA na rogach sceny (sub + statyw + paszcza; membrany pompują z `vocal(t)`), dwa odsłuchy, kable
  z taśmą przez krawędź sceny, znaczniki (spike marks) w 4 najczęstszych miejscach postoju robota, setlista na deskach,
  statyw (przesunięty za robota, z = −0,6 – w Roast robot przejeżdżał przez niego), stołek, butelka wody, kratownica
  z 6 puszkami PAR nad pierwszymi rzędami (smugi w dymie; zewnętrzne = różowe/błękitne światła z Roast). ⚙ „Stage gear and curtains”.
  Smugi PAR przygasają (`gear.fade(camera)` w `render()` klubu, po reżyserze): gdy kamera stoi w stożku, a przy ujęciach
  na widownię (kamera patrzy w +z) także gdy jest blisko smugi (do ok. 4 promieni) – ze sceny smugi biegną między kamerą
  a salą i zasnuwały cały kadr szarą mgłą. Ujęcia zza robota (słupy światła z daleka) i w stronę sceny bez zmian.
  Suwak „PAR beams from inside” (`beamsInside`, 0,15) – ile smugi zostaje.
- `neons.js` – Stand-up i ROBO jak w Roast + neonowy mikrofon (promyki mrugają po kolei), roześmiana buźka, podświetlana
  tabliczka LAUGH (ciemna w ciszy, świeci przy śmiechu, mruga przy ryku – `crowd.power`), kable do transformatorów.
  Kolory i LAUGH w ⚙ „Club”.
- `widownia.js` – twarze ku scenie (oczy mrużą się, usta otwierają przy śmiechu), fryzury (krótkie/długie/łyse/czapka
  z daszkiem), okulary (oprawki – pełny pasek wyglądał jak cenzura na oczach), ręce z dłońmi (na kolanach → klaskanie
  albo trzymanie się za brzuch → w górę przy ryku u wstających), telefony nagrywające (świecący ekran w stronę tyłu sali),
  półki ze szklankami za oparciami, światełka na schodach bocznych przejść. Wszystko z t.

## Teledysk „Roast 3 · Talk in Progress” (src/teledyski/roast-3/, animacja `33-roast3-teledysk`)
Osobny film (13.12), kopia Roast 2 (Roast 2 nietknięty): robot prowadzi talk-show w tym samym klubie (ceglana ściana), na
scenie biurko i kanapa (jak u Fallona i Kimmela). Gość od początku siedzi na kanapie. Dialog trzech głosów: host (robot),
guest (Helpy), woman (Sarah z miejsca 12 na widowni). Scenariusz, plan scen i momenty: `scenariusz.md`.
- Nagranie (13.12, wersja finalna): `piosenki/roast 3/audio.MP3` – gotowy miks (głosy + śmiechy + oklaski, 92,06 s;
  użytkownik rozsunął kwestie – dłuższe przerwy, spokojniejsze ujęcia), `dialog_vocals.wav` – same głosy, co do próbki
  jak w miksie (miks − głosy = sama widownia), `dialog_timings.json` – JEDNE timingi całego dialogu (osobnych ścieżek
  głosów nie ma), `role` – tekst z rolami i tagami [laughing], [clears throat]. `narzedzia/role.mjs` → `dane/timings.json`
  (`speaker`, `soundBefore`/`soundAfter`; `FIX` – poprawki ról: „And actually?” mówi Sarah, choć w `role` stoi HOST).
  Dźwięk: `npm run mix -- --song roast-3` (zapamiętane w `dane/mix.json`: audio.MP3 + dialog_vocals.wav), obwiednia:
  `python scripts/obwiednia.py --utwor roast-3 --wokal "piosenki/roast 3/dialog_vocals.wav"`. Na początku 5 s oklasków
  przed „Welcome”, dialog do 81,8 s, potem ok. 10 s outro z oklaskami. Kopie danych pod wcześniejsze wersje (szkic,
  sam głos): `.mix/roast-3/`.
- `muzyka.js` – `SPEAKER[i]`, `LINES[i].speaker`; jedna obwiednia `dane/wokal.json` dzielona przez `owner(t)`: kwestia
  i przerwa po niej należą do mówiącego, chyba że tag dźwięku stoi tylko na początku następnej kwestii; `voice(kto, t)`,
  `gapSound(t)` → { who, kind: laugh | sound } (śmiech / chrząknięcie między kwestiami), `vocal(t)` (kolumny PA).
  Słowa rozciągnięte w scenariuszu tylko dla generatora głosu („Claaassic!”, „Stiiiiiill”, „Iiii'm fiiiine.”) na ekranie
  są zwykłe (`plain`: 3+ te same litery → jedna; dymki i linijka w odtwarzaczu), timingi bez zmian (użytkownik 13.12).
  Osobne `wokal-<kto>.json`, jeśli kiedyś będą, wygrywają.
- `talk.js` (zamiast przedstawienie.js) – `createTalk` → `at(t)`: speaker, toHouse (`HOUSE`), present (`PRESENT` –
  „Helpy, everybody!”), punch, laughing (sala), sound, think, fine, ex, lean, hand, woman, stare, rash, outro, done,
  lightsOut; `fines` – okna „I'm fine” ze słowem „fine”. Momenty `MOMENTY` (17: „I'm fine” ×2, ex, pochylenie, Sarah,
  myślenie po „Legally?”, sala patrzy, sąsiedzi się odsuwają, finał…).
- Specjalne ujęcie „I'm fine” (18,17–20,01 i 50,85–54,04 s, momenty fine1/fine2 + End; użytkownik nagrał te „I'm fine”
  szczególnie – callback, oba razy ten sam kadr `FINE_W → FINE → FINE_IN` w `ujecia.mjs`, od frontu po osi kanapy):
  scena gaśnie (`fineDark`, także PAR – `gear.setDim`), wąski chłodny reflektor na Helpym (`fineSpot`), Helpy
  nieruchomieje, nogi razem, światło w obiektyw; komiksowy dym z czubka (kule toon z konturem, InstancedMesh, z t) –
  za 1. razem strużka, za 2. chmura + iskry + mruganie światła. ⚙ Club / Guest (smoke).
- `set.js` – biurko (orzech, front z logo TALK IN PROGRESS i paskiem postępu: 87%, w finale `progress(k)` → 100% na złoto,
  kubek, ołówki, kartki, mikrofon retro), kanapa (turkusowy welur), okrągły dywan Art Deco, stolik z lampką i kwiatkiem,
  niski stolik ze szklanką wody. Kotwice postaci: `hostAnchor`, `guestAnchor`. Kolory w ⚙ „Desk and sofa”.
- `robot.js` – gospodarz za biurkiem (kula schowana), lewa ręka z kartkami, prawa gestykuluje; obrót do gościa / do sali,
  przedramiona na blacie, przy śmiechu sali i własnym (tagi) wali w biurko, `serious` przy pochyleniu, pokazuje gościa
  ręką z kartkami, w finale macha.
- `guest.js` – Helpy: inteligentny głośnik, BEZ twarzy i BEZ rąk (użytkownik), krótkie gumowe nogi (`hose.js` – kopia
  makeHose z Fix That) w białych butach, nie sięgają podłogi. Wygląd urządzenia (13.12, użytkownik: „bardziej jak głośnik”):
  ciemna plastikowa stopka, prosta tuleja z dzianiny (rzędy oczek „V”, melanż; tekstura z ziarnem, v = wysokość),
  twarda ciemna nakładka u góry (równo z tkaniną, fazka) z napisem „helpy” z przodu, na wierzchu przyciski (kropka,
  wyciszenie mikrofonu, − / +) i otwory mikrofonów; między tkaniną a nakładką pasek-pierścień światła (własny shader,
  te same uniformy co tkanina), biały kabel zasilający ze stopki po poduszce w szparę między siedziskami (pierwszy
  odcinek to rurka idąca za ciałem). Światło spod tkaniny w shaderze materiału (onBeforeCompile): pas z głosem i własnym
  śmiechem (przesuwa się po walcu – `uAng`, ciało prawie się nie obraca), pierścień z kręcącą się głową przy myśleniu
  (poświata na tkaninę pod nim), różowe przy „his ex” (⚙ kolor), w finale tęcza. ⚙ „Guest (Helpy)” (też kolor kabla).
- `widownia.js` – oklaski (4. poziom widowni `brawa`, klawisz 4, `crowd.clap(t)`; w finale owacja na stojąco tych,
  którzy wstają przy ryku), Sarah (`WOMAN`, 2. rząd): ręka w górę, wstaje w punktowym świetle (`houseSpot`), na „Sarah”
  sala odwraca do niej głowy (po kolei), na „rash” rumieni się, zakrywa twarz, osuwa się, sąsiedzi odchylają się od niej.
- `dymki.js` – dymek do mówiącego; gość = dymek czatu („• • •” przy myśleniu – zastępuje dymek skończonej kwestii);
  mówiący poza kadrem → dymek przy krawędzi; OOOH! po „seat twelve”, zielone EWW! sąsiadów (rozłożone wachlarzem).
  Kamera na widownię (kierunek z > ok. 0,2) → dymki gospodarza i gościa znikają, dymek Sarah zostaje (użytkownik 13.12,
  zasada na przyszłość). Ogonek i ramka = jeden kontur (oba obrysy podwójnej grubości, potem oba wypełnienia) – bez kreski
  w miejscu, gdzie ogonek dochodzi do ramki.
- Klub: w finale (`lightsOut`) reflektor i światła sceny gasną do 15%, neony zostają.
- `dane/os.json`: plan ujęć Claude'a z `narzedzia/ujecia.mjs` (53 kadry; otwarcie – zjazd z kratownicy przy oklaskach)
  i pierwsze znaczniki widowni (`--widownia`, z wybuchów śmiechu i oklasków znalezionych w miksie) – od 13.12 (16:13)
  poprawia je użytkownik, generatora nie puszczać już na os.json. Generator liczy też momenty ze słów i je wypisuje – wartości wpisane w `MOMENTY` w talk.js.
- Usunięte z kopii: stołek i butelka (gear.js), znaczniki na deskach, przejazdy, mic drop, six-seven; z pierwszej wersji
  (stary tekst): zegar 2:00, powiadomienie, mąż z telefonem i jego ucieczka.

## Teledysk „Roast 4 · AI Anonymous” (src/teledyski/roast-4/, animacja `34-roast4-teledysk`)
Osobny film (14.12), kopia Roast 3 (Roast 3 nietknięty): grupa wsparcia dla AI w tym samym klubie. Robo prowadzi
spotkanie, cztery smutne smartfony wyznają winy. Scenariusz, dialog z tagami do ElevenLabs v4, ekrany i plan ujęć:
`scenariusz.md`. Najpierw zbudowany z tabletu bez nagrania (`narzedzia/szkic.mjs` – robocze timingi z tekstu).
- Nagranie (14.12): `piosenki/roast 4/nagranie.MP3` – gotowy miks (głosy, śmiechy, oklaski, efekty; 91,06 s),
  `roast_vocals.wav` – same głosy, `roast_timings.json` – timingi całego dialogu (32 linijki), `text.txt`. Tekst
  SKRÓCONY względem scenariusza: **Tim nie ma kwestii – siedzi w kole i milczy** (stuka nogą, macha w chórze), wypadły
  „He waited two hours.”, mail Kaia i chór „Hi, Robo.”; chór po „no” to samo „What?”. `narzedzia/role.mjs` (lista
  `TURNS` – kto mówi, dopasowane po tekście) → `dane/timings.json` ze `speaker`; dźwięk `npm run mix -- --song roast-4`
  (`dane/mix.json`), obwiednia `python scripts/obwiednia.py --utwor roast-4 --wokal "piosenki/roast 4/roast_vocals.wav"`.
- Układ (z sali, od lewej): Tim · Lumi · ROBO · Sunny · Kai, krzesła półkolem przodem do widowni (`meeting.js`, `MEETING`:
  miejsca, Robo na kuli w środku, `front` – miejsce przed grupą), stolik z kawą, pączkami i listwą z ładowarkami z prawej,
  flipchart AI ANONYMOUS z lewej, baner ONE PROMPT AT A TIME.
- `phone.js` – telefony (`PHONE`: wymiary, kolory, bateria, kolor dymka, tło aplikacji `app`): obudowa, szkło, ekran,
  przyciski, port, głośnik, wyspa aparatów z lampą, mrugająca dioda (każdy inaczej), plakietka HELLO, gumowe rączki
  i nóżki (`hose.js`) w rękawiczkach i butach. Tim – stary model (ramki, przycisk Home, gniazdo słuchawek, stuka nogą),
  Lumi – fioletowa, okulary na „głowie” zsuwane na ekran („Hi, I'm Lumi”, moment), facepalm; Sunny – żółte etui z brokatem
  i słoneczkami, popsocket, gwiazdki, ręce w górę; Kai – pancerne etui, pęknięta szybka, czapka z daszkiem „404”,
  skrzyżowane ręce, 2% → w outro 1% i gaśnie (momenty). Ruch: odchylenie, kołysanie, zwrot do mówiącego, ręce w górę przy „What?”.
  Poprawki użytkownika (14.12): telefony celowo absurdalnie duże – `PHONES_P.size` (1,2; ⚙ Phones → size, na żywo) skaluje
  całą grupę `body` z rekwizytami, ręce i nogi liczone z punktów na ciele (cele dłoni × size, dłonie/buty i grubość rurek
  × √size), krzesła szersze (0,76); plan ujęć ma ten sam rozmiar (`PHONE_SIZE` w `ujecia.mjs` – ujęcia telefonów podane
  dla rozmiaru 1). Plakietka HELLO nie jest na ekranie, tylko PRZYKLEJONA na szybkę: gruby karton z krawędzią i konturem,
  nadruk, taśma zagięta przez górną krawędź na szkło (matowa, bez pasków toon), miękki cień na ekranie. Okulary Lumi:
  gruba oprawka ze ściętymi krawędziami (kocie oko, mostek, bloczki zawiasów z nitami), wypukłe lustrzane szkła
  (fiolet → magenta → bursztyn, lekko prześwitujące, przygaszony połysk – przy pełnym szkła bielały w połowie zsuwania), zawiasy,
  zauszniki POZA bokami telefonu z hakami za tyłem („okrakiem”, nic nie przenika); podniesione – oprawka przechylona na
  górnej krawędzi, zauszniki w dół po bokach; zsuwanie po łuku (`userData.up/worn`), ręka trzyma oprawkę (`grips`).
- `screens.js` – ekrany (canvas): DYMEK = co mówi, EKRAN = co w telefonie, nigdy to samo. Bezczynny – przyciemniony
  ekran blokady (tapeta zamazana mozaiką „dla anonimowości”: logo asystenta ocenzurowane, ale do odgadnięcia –
  Sunny ChatGPT, Lumi Gemini, Kai Clawd, Tim Grok; `WALL` – użytkownik 14.12), mówiący się odblokowuje
  (fala głosu). Lumi: karta Casa Fantasia → glitch → „No results found”; Sunny: kinetyczne YOU'RE ABSOLUTELY RIGHT!,
  lód + pingwin, WHAT A GREAT IDEA!, globus; Kai: licznik próśb, powiadomienia z cytatami, „I said no.” na czarnym
  ekranie (scena gaśnie, wąski reflektor; prośby na ekranie blokady niżej, żeby nie zasłaniały logo). Karta Lumi
  otwiera się na „restaurant”. Historia Tima (książki, minutnik 10:00)
  i pusty mail Kaia zostały w kodzie, ale bez kwestii w nagraniu się nie pokazują.
  Chór ALL – bez dymka, na ekranach wszystkich poza adresatem. Bez emoji (w kontenerze nie ma fontu) – ikony rysowane.
- `talk.js` – `at(t)` (mówiący, chór, fokus, okulary, glitch, „no”, wyjazd Robo, gest, wzruszenie ramion,
  outro, bateria Kaia), `MOMENTY` (9, z nagrania). `robot.js` – Robo na kuli z podkładką SIGN-IN; „And now… me.” – wyjeżdża przed
  grupę (kula się toczy), „Hi, I'm Robo!” ręka w górę, adresat kwestii („Sunny.”, „Kai?”) obowiązuje też w jego
  następnych kwestiach z rzędu i w przerwie po nich, „humans” – zamach całą ręką nad salą (bez palca), „NOT sorry” –
  wzruszenie ramion i uśmieszek (twarz `smug` z mówiącym krzywym uśmiechem).
- `dymki.js` – dymki czatu w kolorach telefonów, żółta puenta tylko u Robo; dymek kończy się przed następną linijką
  (też przed chórem); ujęcie na widownię → wszystkie dymki znikają.
- `dane/os.json` – plan ujęć Claude'a z `narzedzia/ujecia.mjs` pod nagranie (otwarcie przy oklaskach 0–8 s: przelot
  dookoła grupy zgodnie z ruchem wskazówek zegara – z widowni z lewej, lewym bokiem, wysoko nad ich plecami (niżej głowa
  Robo zasłaniała kadr), prawym bokiem i bez cięcia w pierwsze ujęcie Robo; dalej
  zbliżenia telefonów i ich ekranów, kontrplany na salę po rykach, oklaski po „Thank you.” w planie ogólnym, zamach nad
  salą zza grupy, odjazd w górę) + momenty + 25 znaczników widowni (pierwsza wersja z miksu: głośność tam, gdzie głosy
  milczą – użytkownik poprawia na ucho). Od 14.12 (12:09) użytkownik poprawia ujęcia – generator puszczać tylko do
  innego pliku, zmiany w os.json robić punktowo (strona w `npm run dev` nie przeładowuje się po zmianie pliku w `dane/`
  i przy następnym zapisie z osi nadpisze go swoją wersją – użytkownik musi najpierw odświeżyć stronę).

## „Marble Run” – wyścig szklanych kulek (src/teledyski/marble-run/, animacja `41-marble-run`)
Nowa grupa 4x (14.12): bez tekstu i bez muzyki – sześć kolorowych kulek ściga się po drewnianym torze; użytkownikowi
chodzi o REALISTYCZNE zachowanie kulek (nie o grafikę), dźwięk stukania mile widziany. Docelowo krótszy niż 1,5 min –
YouTube Short, kadr pionowy 1080×1920 (`meta.frame`). Na razie pierwszy fragment (ok. 26 s) do oceny zachowania.
- Fizyka liczona RAZ, poza przeglądarką: `node src/teledyski/marble-run/narzedzia/bake.mjs` (Rapier
  `@dimforge/rapier3d-compat`, devDependency; 960 kroków/s, CCD, `lengthUnit` 0,05; kulki 22 mm, szkło 2500 kg/m³,
  tarcie / odbicie wg materiałów `MAT`, łączenie odbicia Min; tłumienie liniowe/kątowe = opór toczenia i powietrza).
  Zapis 120 kl./s do `dane/symulacja.json` (int16 base64) + dźwięk `public/assets/marble-run/marble-run.mp3`.
  Teledysk tylko odtwarza nagranie (`playback.js`: lerp pozycji, slerp obrotów) – przewijanie i render dają ten sam
  wyścig. Po każdej zmianie toru trzeba upiec od nowa (skrypt wypisuje kolejność na mecie i zgubione kulki – fizyka jest
  chaotyczna: drobna zmiana toru = inny wyścig, kulka może wylecieć; poprawiać tor, aż wszystkie dojadą).
- `track.js` – tor jako czyste dane, wspólny dla fizyki i obrazu: rynny budowane „żółwiem” z kawałków (prosta / łuk
  z nachyleniem i przechyłem; nachylenie i przechył wygładzane wzdłuż, bez załamań), przekrój U (płaskie dno, zaokrąglone
  narożniki, pionowe ścianki); kolizje = siatka trójkątów z `FIX_INTERNAL_EDGES` (kulka nie podskakuje na krawędziach).
  Przebieg: bramka startowa (otwiera się w `GATE.open` = 1,2 s) → zwężenie → dwa nawroty → plansza z mosiężnymi kołkami
  → łuk → lejek wirowy (kształt y = −k(1/r − 1/R), `k` decyduje, jak długo kulki krążą – 0,015 ≈ 6–7 s) → rura → esy →
  prosta z metą (szachownica) i odbojem, kulki ustawiają się w kolejce wg kolejności. Lądowanie z rury: wysokie ścianki
  na początku rynny B (inaczej kulka odbijała się za burtę).
- Dźwięk syntetyzowany z kontaktów (bake.mjs): uderzenia = impuls normalny w kroku / masa (Δv), modalne brzmienia
  szkło–szkło (klik), szkło–drewno (stuk), kołki (metaliczne „ping”), plastik (lejek); toczenie = szum pasmowy zależny
  od prędkości z wahaniem w rytm obrotu; panorama wg położenia względem środka grupy, mały pogłos.
- `scene.js` – obraz: drewno (tekstura z canvasu, słoje wzdłuż rynny), lejek z błyszczącego plastiku, mosiężne kołki,
  czerwona bramka, słupki pod rynnami (pomijane, gdy przebiłyby niższy odcinek), stół z desek, światło studyjne
  (RoomEnvironment + słońce z cieniem, pudełko cienia idzie za punktem patrzenia), kulki „swirl” (wstęgi pokazują toczenie).
  Kolory i światło w ⚙ „Look”.
- `autocam.js` – automatyczna kamera (domyślnie; ⚙ „Camera”, wyłączona = ujęcia z osi czasu, K): postęp każdej kulki
  wzdłuż toru, patrzy na czołową grupę (kulki do `focus` m za liderem), od tyłu i z góry wzdłuż kierunku jazdy (w kadrze
  9:16 tor biegnie wtedy pionowo – z boku kulki uciekały za krawędź), nad lejkiem wyżej, omija zasłonięcia (siatka kul
  wzdłuż rynien + lejek; obraca się / podnosi do czystego widoku), na mecie stałe ujęcie ostatniej prostej od tyłu.
  Wszystko policzone z nagrania i wygładzone w czasie – funkcja t.
- `muzyka.js` – bez piosenki: siatka „beatów” co 0,5 s (dociąganie na osi), brak tekstu; dźwięk przez wspólny odtwarzacz.
- Zrzuty i render w kontenerze w chmurze: `CHROMIUM_PATH=/opt/pw-browsers/chromium` (snap.mjs i render.mjs biorą
  tę przeglądarkę zamiast Playwrightowej), render z `--gpu swiftshader --size 540x960` (podgląd).

## Render teledysku do MP4 (`scripts/render.mjs`)
`npm run render` → `render/pure-teledysk-1080p30.mp4` (domyślnie `--id 11-pure-teledysk`, Fix That: `--id 21-fixthat-teledysk`; muzyka z `meta.audio` animacji) (cały utwór 71,6 s, ok. 2,5 min). Opcje: `--od 40 --do 45` (fragment),
`--fps 60`, `--4k` (1080p przeskalowane lanczosem do 2160p – na YouTube; natywne 4K odchudziłoby linie GL, które mają zawsze 1 px),
`--nvenc`, `--crf 16`, `--out plik.mp4`, `--dane` jak w snap. Chromium z Playwright na GPU (ANGLE D3D11, GTX 1650), klatki
z `advanceTo` (deterministycznie, jak snap) → `canvas.toBlob` PNG → POST `/__klatka` → ffmpeg (winget Gyan.FFmpeg) + mp3 od tej
samej chwili. H.264 High yuv420p BT.709, AAC 320k 48 kHz, faststart. Surowe piksele przez fetch/WebSocket były 5× wolniejsze niż PNG.

## Konwencje
- Importy dodatków: `three/addons/...` (np. `three/addons/postprocessing/EffectComposer.js`).
- Animacja zależna od `t`, nie od licznika klatek – wtedy pauza i nagrywanie działają poprawnie.
- Ciekawe parametry wystawiaj w ⚙ przez `settings.folder` (polskie nazwy) – użytkownik się nimi bawi, a zmiany się zapisują.
- Shadery GLSL inline w template stringach w pliku modułu.
- Czasy akcji w sekundach od początku utworu (momenty), bez słowo+przesunięcie i bez ukrytego dociągania do beatu.
- Po napisaniu animacji uruchom `npm run build`, żeby wyłapać błędy składni/importów.

## Weryfikacja wizualna (obowiązkowa po każdej zmianie animacji)
`npm run snap -- <id> [czasy...] [--size WxH] [--ui]`, np. `npm run snap -- 11-pure-teledysk 0 10 20`
- Headless Chromium (Playwright, SwiftShader) robi zrzuty do `.snapshots/<id>-t<czas>.png` i wypisuje błędy/ostrzeżenia z konsoli.
- Czas jest symulowany krokami 1/60 s przez `window.__stage.advanceTo(t)` – wynik deterministyczny, fizyka też działa.
- Obejrzyj zrzuty (Read) i oceń kompozycję, kadr, światło, kolory; poprawiaj zanim oddasz animację użytkownikowi.
- `--dane pure-absurdity/dane/os.json=C:/ścieżka/test.json` podmienia plik z `dane/` teledysku tylko w przeglądarce zrzutów
  (os.json jest w obu teledyskach, więc z folderem utworu; unikalna nazwa wystarczy sama, np. `--dane wokal.json=…`)
  (zapisy `/__*` są wtedy blokowane) – testuj tak, zamiast ruszać pliki użytkownika.
- Programowy renderer jest wolny: przy ciężkich scenach używaj mniejszego `--size` i niewielu klatek.

## Porównanie klatek przed i po zmianie (`scripts/porownaj.mjs`, siatka bezpieczeństwa przebudowy)
`npm run porownaj -- wzorzec` – klatki kontrolne obu teledysków (co 1 s, 960×540) w dwóch trybach + zamrożona kopia
`dane/*.json` w `.porownanie/` (ok. 5 min). `npm run porownaj` – dokładnie (SwiftShader, ok. 4 min, piksel w piksel),
`--szybko` – na karcie (ok. 40 s; karta szumi kilkadziesiąt pikseli w Pure, tolerancja 0,05%). Różne klatki:
`.porownanie/roznice/<id>-t<t>.png` (przed | po | czerwone = zmienione). Sprawdzanie podstawia zamrożone pliki `dane/`,
więc zmiany użytkownika w panelach nie wyglądają jak błąd (`--dane-teraz` bierze obecne). Math.random ma stałe ziarno.
Opcje: `--id`, `--co`, `--czasy 13.1,22.96`, `--prog`, `--tolerancja`. Wzorzec robić przed etapem, który ma nie zmieniać
obrazu; po świadomej zmianie obrazu – nowy wzorzec. Etap zamyka sprawdzenie dokładne.

## Skille three.js
W `.claude/skills/threejs-*` jest 11 skilli z github.com/cloudai-x/threejs-skills (commit 0e18186, MIT, pod three r186; projekt ma r187).
Pominięte: react-three-fiber, asset-pipeline. Projekt używa `WebGLRenderer` – korzystaj z sekcji WebGL; sekcje WebGPU/TSL
tylko gdy świadomie przechodzimy na `three/webgpu`.
Dodatkowo z github.com/Impertio-Studio/Three.js-Claude-Skill-Package (commit 6c190f0, MIT): `threejs-impl-physics`
(cannon-es/Rapier) i `threejs-errors-rendering` (diagnoza „czarny ekran”, złe kolory itp.). Są starsze (r160) – przy
konflikcie wygrywają skille powyżej (np. `THREE.Timer`, nie `Clock`). Fizykę krokuj `dt` z `update(t, dt)`.
Celowo NIE kopiowano CLAUDE.md tego pakietu (żądał uprawnień `Bash(*)` i auto-commitów).

## Blender (opcjonalnie)
Blender 5.1.1: `"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe"` (nie ma go w PATH).
Używaj headless: `blender --background --python skrypt.py -- [argumenty]` (bpy + numpy wbudowane, eksport glTF wbudowany).
Skrypty Blendera w `blender/`, wynikowe modele/tekstury w `public/assets/` (ładowane jako `/assets/...`).
Sięgaj po Blendera tylko gdy three.js nie wystarcza (złożone modele, wypalanie tekstur, render Cycles).

## Skróty w przeglądarce (lista też pod „?”)
Spacja – odtwarzaj/pauza · ←/→ – 2 s (Shift 0,1 s) · Home · S – PNG · R – nagrywanie WebM (start/stop) · H – sam obraz ·
Esc – zamknij okienka · C – 🎥 wolna kamera · przy otwartej osi czasu (🎬): K – kadr kamery · przeciąganie momentów (przebudowa) · kółko – powiększ, Shift + kółko – przewiń · T – przejście stylu (Pure) · 1/2/3 – moc dęciaków, M – ruch diwy (Fix That) · 1/2/3 – moc widowni (Roast; Roast 3 także 4 – oklaski) · Delete · Ctrl+Z
