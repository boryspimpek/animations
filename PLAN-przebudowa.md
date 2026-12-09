# Plan: przebudowa systemu przed trzecim teledyskiem (ustalane 2026-12-08)

Cel: wspólny, prosty „program do montażu” dla wszystkich teledysków. Treść scen (miasto, klub, gagi, postacie) zostaje
w kodzie. Na osi czasu i w ustawieniach edytuje się **decyzje: kiedy, gdzie, ile**, a nie to, jak gag działa w środku.
Trzeci teledysk jest dopiero w głowie, więc system musi pasować i do „jedno miejsce + wstawki” (jak dwa obecne),
i do „każda scena inna”.

## Zasady (ustalone)
1. **Każdy moment akcji to sekundy od początku utworu**, zapisane w danych i widoczne na osi czasu. Nie ma
   „słowo ± przesunięcie”, numerów beatów ani cichego dociągania podczas odtwarzania. Słowa i beaty są pomocą w edytorze:
   ścieżka tekstu, siatka beatów, dociąganie *przy wstawianiu* znacznika.
   Wyjątek: wewnętrzny rytm, którego się nie stroi (litery w rytm śpiewu, bujanie na beat, kroki bohatera), sam idzie
   za muzyką.
2. **Bez modułów jednorazowych.** Do `src/core/` trafia tylko to, czego używa więcej niż jeden teledysk. Rzecz użyta
   raz zostaje w folderze teledysku albo jest usuwana.
3. **Teledysk = ciąg scen.** Scena to świat zbudowany w kodzie (klub, miasto, zapalniczka, maszyna…), a blok na ścieżce
   scen mówi, kiedy ją widać. Ten sam świat może mieć kilka bloków.
4. **Przesunięcie bloku sceny przesuwa jej ujęcia kamery i momenty.** W pliku dalej są sekundy od początku.
5. Edytowalne: bloki scen, przejścia między nimi, ujęcia kamery, momenty scen, ścieżki stanu, ustawienia, kolory,
   wygląd obrazu. Nieedytowalne (zostaje w kodzie, robimy to w rozmowie): jak coś się rusza i wygląda w środku.
6. Każdy etap kończy się porównaniem klatek przed i po. Obraz ma wyjść identyczny, poza świadomymi zmianami.

## Oś czasu (docelowo)
```
SCENY     [ klub          ][zapalnicz.][ klub        ][ maszyna ][ klub ...     ← bloki od–do + przejście na wejściu
KAMERA     ◆   ◆    ◆      ◆  ◆         ◆    ◆   ◆     ◆   ◆      ◆           ← ujęcia (reżyser), w świecie aktywnej sceny
MOMENTY                     │pstryk │dotyk          │kartka odpada             ← nazwane chwile scen i gagów, przeciągane
STAN      styl: komiks│blueprint│…   dęciaki: normal│mocno│…   diwa: jazz│…    ← „od chwili t obowiązuje X”
TEKST     Logic  threw it  away ...                                             ← podgląd, nie do edycji
BEATY     | | | | | | | | | | | | | | | | | | | | | | |
```
- Ścieżki pokazują się nad odtwarzaczem po włączeniu 🎬 Reżyseruj – u autora i u widza (u widza bez zapisu).
- Każda ścieżka ma wspólne narzędzia: wstaw w bieżącej chwili (klawisz ścieżki, np. K, T, 1/2/3, M), przeciągnij,
  ◀ ▶ o beat, usuń, cofnij (Ctrl+Z, jedna historia dla całej osi), skok do znacznika, dociąganie do beatu przy wstawianiu.
- **Zapętl blok**: odtwarzanie w kółko tylko jednej sceny, do strojenia.
- Ścieżki stanu zastępują trzy osobne panele: przejścia stylu (Pure), moc dęciaków i choreografię (Fix That). To jeden
  typ ścieżki z listą dozwolonych wartości i opcjonalnym efektem przejścia.

## Scena (szkic kontraktu)
```js
export default defineScene({
  id: 'maszyna',
  momenty: { kartkaOdpada: 65.4, pustyRulon: 68.0 },     // domyślne sekundy; użytkownik przesuwa je na osi
  ustawienia: { lampa: { pozycja: [-1.2, 1.4, 0.3] }, bursztyn: [0.6, 0, 2] }, // → folder w ⚙ (gizmo dla pozycji w etapie 7)
  wyglad: 'niemy-film',                                    // zestaw łańcucha obrazu, z poprawkami w ustawieniach
  build(ctx, { momenty, ustawienia }) {
    return { scene, update(t) {}, dispose() {} };          // kamerą steruje reżyser; scena może dać domyślne ujęcia
  },
});
```
- Szczegóły wewnątrz idą za momentem (ręka sięga beat przed „dotykiem”). To jest „jak gag działa”, więc zostaje w kodzie,
  ale zawsze względem widocznego momentu i bez ukrytego dociągania.
- Gagi w mieście też są momentami sceny „miasto” (na osi: znaczniki albo bloki od–do).
- Sceny budowane chwilę przed swoim blokiem (bez szarpnięcia przy wejściu) i zwalniane po nim. Snap i render dalej
  deterministyczne (wszystko z `t`).
- Przejścia między blokami: cięcie, przenikanie, mrugnięcie, przesłona, przewrócenie strony. Wykorzystują
  `przejscie-fx.js` (render poprzedniej sceny do bufora), który staje się częścią rdzenia, wspólną z przejściami stylu.
- Wspólne klocki używane przez kilka scen trafiają do rdzenia: postać z rurek (`makeHose`), toon i kontur,
  tekstury z canvasu, łańcuch obrazu (`obraz.js` + bloom z `kamera.js` Pure).

## Dane teledysku (szkic)
- `dane/os.json`: sceny (bloki + przejścia), ujęcia kamery, momenty, ścieżki stanu. Wszystko w sekundach.
- `dane/ustawienia.json`: wartości ustawień scen (tylko zmienione względem domyślnych w kodzie) i kolory ról
  (każdy teledysk; Fix That przechodzi ze stałych `C` na role).
- `dane/oryginal/`: zamrożona wersja obu plików (przycisk „przywróć zamrożoną”).
- Jeden endpoint zapisu `/__dane/<utwor>/<plik>` (biała lista folderów `dane/`) zamiast wpisu na każdy plik w vite.config.js.
- Stare pliki (`kamera.json`, `style.json`, `dety-moc.json`, `choreografia.json`, `kolory.json`) przenosi skrypt migracji,
  stare zostają w historii gita.

## Kolejność prac
0. ✅ **Siatka bezpieczeństwa** (09.12): `npm run porownaj` (scripts/porownaj.mjs) – klatki kontrolne obu teledysków
   co 1 s, różnica pikseli; tryb dokładny (SwiftShader, identycznie co do piksela) i `--szybko` (karta, z tolerancją).
1. ✅ **Sprzątanie na obecnym kodzie** (09.12; Pure identyczny co do piksela, w Fix That zmieniły się tylko klatki
   zapalniczki i maszyny – ruch już nie na dwójki; usunięte też: bloom Pure (był tylko w papierze i neonie), cienie
   i opcja `cast`, `idle()` gagów, dawne łatki beatów w panelach Fix That):
   - czasy ze słów i numerów beatów zamrożone do sekund (ok. 45 miejsc w Pure: klip.js, gagi/napisy.js, neon, samolot,
     drogowskaz, kot-taniec; drzwi `stopBeat: 153`, `BEATS[154]`, arkusz „+9 beatów”);
   - koniec ukrytego dociągania (dotyk w zapalniczce, wybuch hydrantu, start disko, zaglądania, przepaść);
   - ruch na dwójki (12 kl./s) w zapalniczce i maszynie usunięty razem z łatami (kamera w osobnym czasie, wózek);
   - usunięte nieużywane: style „papier” i „neon”, ruch „dramat”, suwak `?kroki`; jedna lista gagów zamiast `GAGS` + `IN_CLIP`;
   - beaty sięgają do końca utworu u źródła (`beaty.py` / `createSong`) zamiast trzech łatek;
   - jeden wspólny `nearestBeat` itp.
2. ✅ **Rdzeń osi czasu** (09.12; obraz obu teledysków bez zmian): model danych, ogólna ścieżka (znaczniki + stan), UI
   wielu ścieżek nad odtwarzaczem, jedna historia cofania, jeden endpoint zapisu. Migracja kolejno: moc dęciaków →
   choreografia → przejścia stylu → kamera.
   - `src/core/os.js` (`createTimeline`, `stateTrack`), `src/core/rezyser.js` bez własnego panelu (pas kamery na osi);
   - dane: `dane/os.json` + zamrożona `dane/oryginal/os.json` zamiast kamera.json / kamera-oryginal.json / style.json /
     dety-moc.json / choreografia.json i kopii w localStorage; endpoint `/__dane/<utwor>/<plik>`;
   - usunięte: dety-panel.js, choreografia-panel.js, przejscia.js, pure-absurdity/rezyser.js, przełączniki paneli w ⚙
     (`?dety`, `?choreo`, `?przejscia`), propozycja choreografii; `LIGHTS_ON` zamrożone do 9,288 s;
   - na później (etap 3): ścieżka scen, „zapętl blok”.
3. ✅ **Sceny** (09.12; Pure bez zmian, w Fix That zmieniły się tylko najazdy w zapalniczce i maszynie – zwykłe „zatrzymaj”
   zamiast podwójnego wygładzenia, wybór użytkownika): `defineScene`, ścieżka scen z przejściami, reżyser w świecie aktywnej
   sceny, leniwe budowanie. Klub i miasto jako długie sceny, zapalniczka i maszyna jako sceny (ich bloki `KAMERA`/`CAM`
   zamienione na ujęcia reżysera).
   - `src/core/sceny.js` (pas „sceny”, sekcja `sceny` w os.json), `src/core/przejscia.js` (cięcie, mrugnięcie – wspólne ze stylem);
   - ujęcie ma pole `scena`, krzywa reżysera tylko z ujęć widocznej sceny; scena dokłada swój ruch w `view` (podskok kadru,
     jazda za wózkiem);
   - przeciąganie bloku przesuwa jego ujęcia, uchwyt krawędzi – sam początek; „🔁 zapętl scenę”;
   - na później: przenikanie i przewrócenie strony między scenami (sceny z EffectComposer nie umieją jeszcze renderować do
     bufora), przesłona jako przejście (dziś własna przesłona filmu w scenach Fix That).
4. ✅ **Momenty** (09.12; obraz obu teledysków bez zmian): momenty scen Fix That i gagi Pure Absurdity jako znaczniki na osi.
   - pas „⏱ momenty” (`timeline.moments`, sekcja `momenty` w os.json; stały zestaw z kodu, ✕ = wartość z kodu);
   - przesunięcie momentu → przebudowa teledysku w tej samej chwili (`ctx.rebuild`), oś trzyma stan i historię w pamięci strony;
   - Pure: 56 momentów (bohater, ARRANGE, `MOMENTY` w drogowskazie, neonie, samolocie, napisach i tańcu kota), oś
     bohatera liczona z momentów w `createClip`; Fix That: światła, dotyk, plama, kartka, rulon (jadą z blokiem sceny);
   - usunięte: martwe pola `window` gagów (po warsztatach), suwaki „neon: zapalenie” i „kot: wskakuje” (są momentami);
   - na później: momenty jako bloki od–do (np. hydrant kapie → wybuch), grupowanie momentów gagu przy dużej liczbie.
5. ✅ **Ustawienia, kolory, wygląd** (09.12; obraz obu teledysków bez zmian):
   - `src/core/ustawienia.js`: foldery ⚙ deklarowane z opisem kluczy, zapis różnicy względem kodu w `dane/ustawienia.json`,
     „↺ z kodu” w każdym folderze, „Plik ustawień” (wszystko z kodu, przywróć / zamroź → `dane/oryginal/ustawienia.json`);
   - wszystkie dotychczasowe foldery ⚙ obu teledysków są ustawieniami (przełączniki z adresu zostały w adresie);
   - kolory: Pure – sekcje `kolory.<styl>` (kolory.json przeniesiony i usunięty), Fix That – role w `paleta.js` (klub, diwa,
     pianola, dęciaki, mikrofon; zmiana przebudowuje teledysk, ⚙ zostaje otwarte);
   - wygląd: zestawy `WYGLADY` w obraz.js (klub, niemy film, noir), ⚙ → Obraz → folder na scenę;
   - na później: kolory scen pełnoekranowych jako role, zestawy wyglądu dla Pure (dziś bez łańcucha obrazu).
6. ✅ **Na trzeci teledysk** (09.12; obraz obu teledysków bez zmian):
   - `npm run nowy -- --utwor <utwor>` (scripts/nowy.mjs, wzorce w `scripts/szablon/`): mp3, kopia timingów, puste dane
     i oryginal/, muzyka.js, scena zastępcza `start` (kostka na beat, moment „śpiew”), teledysk z całym rdzeniem;
     sprawdzony na próbnym utworze (karta, oś, K, ⚙, moment → przebudowa) i usunięty;
   - karta bez miniatury nie pokazuje pustego obrazka;
   - CLAUDE.md: rdzeń, nowy teledysk krok po kroku, kontrakt modułu; sekcje teledysków bez historii usuniętych plików.
7. **Gizmo:** przesuwanie pozycji z ustawień myszką w 3D (strzałki na obiekcie).

## Ustalone 2026-12-08 (dawne „do decyzji”)
- **Widz na stronie** ma tę samą oś ze ścieżkami i może ją edytować (sceny, ujęcia, momenty, stan, ustawienia), ale nic się
  nie zapisuje. Działa do odświeżenia strony, „↺ wróć do oryginału” przywraca wersję autora.
- **Pliki danych:** dwa na teledysk. `dane/os.json` – wszystko, co jest „kiedy” (sceny, przejścia, ujęcia, momenty,
  ścieżki stanu). `dane/ustawienia.json` – wszystko, co jest „gdzie / ile / jaki kolor” (ustawienia scen + kolory ról).
  Plus pliki liczone skryptami z muzyki (timings, wokal, nuty, dęciaki) – tych się ręcznie nie rusza.
- **Kopie bezpieczeństwa:** znika kopia w pamięci przeglądarki (localStorage) u autora – wczytywała się tylko przy pustym
  pliku, w praktyce nieużywana i myląca. Zostaje „zamrożona wersja” jak dziś `kamera-oryginal.json`, ale dla całej osi
  i ustawień (`dane/oryginal/`): przycisk „zamroź obecną wersję” (tylko autor, nadpisuje kopię) i „przywróć zamrożoną”
  (z cofnięciem). Historia w gicie zostaje jako druga linia.
- **Przesuwanie obiektów myszką w 3D (gizmo)** – na samym końcu, po szablonie trzeciego teledysku (etap 7).
