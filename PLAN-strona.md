# Plan: teledyski jako strona internetowa (ustalone 2026-12-06)

Cel: oba teledyski na stronie (GitHub Pages) z gotowymi ujęciami autora; widz może się bawić online.
Strona i wersja lokalna (`npm run dev`) wyglądają IDENTYCZNIE – jeden układ, wygodny też dla autora.

## Kolejność prac
1. ✅ `git init` + pierwszy commit obecnego stanu (RAZEM z warsztatami – zostają w historii).
2. ✅ (zrobione 2026-12-07; Fix That ma teraz id `21-fixthat-teledysk`, 🎬 to na razie przełącznik w lil-gui –
   w punkcie 3 trafi na górny pasek) Porządki: usunąć warsztaty `12-pure-postac`, `13-pure-gagi`, `21-fixthat-postac` (teledyski od nich nie zależą).
   `22-fixthat-klub` to cały teledysk Fix That – zostaje, nazwa „Fix That · teledysk”, bez pomocniczych ujęć
   kamery (sala, stolik, góra…). Zaktualizować CLAUDE.md.
   Doprecyzowane 2026-12-07: znika lista `CAMS` i wybór „ujęcie” w ⚙ – w obu teledyskach jedyną kamerą jest
   reżyserowana (domyślna, dziś w Fix That domyślna jest `sala`). Przejazd `INTRO` + wejście świateł/ekranu diwy
   zostają (używa ich kamera reżyserowana). Panel reżysera w obu teledyskach otwierany przyciskiem 🎬 (w Pure
   Absurdity przestaje być widoczny na stałe).
3. ✅ (zrobione 2026-12-07) Nowy układ strony (niżej). Muzyka: 🔊 w odtwarzaczu (zamiast „♪ muzyka” w GUI), numeracja
   płyt tylko z adresu `?num=1`.
4. ✅ (zrobione 2026-12-07) Backup ujęć autora + przycisk „przywróć backup” (niżej).
5. ✅ (2026-12-07; repo github.com/boryspimpek/animations, publiczne; Actions zablokowane na koncie → publikacja
   `npm run publikuj` na gałąź gh-pages zamiast Action) GitHub: repozytorium (autor zakłada, decyduje publiczne/prywatne; darmowe Pages = publiczne),
   `piosenki/` poza repozytorium, GitHub Action budująca `dist/` i publikująca na Pages,
   `base: '/animations/'` w vite.config.js i ścieżki mp3 przez `import.meta.env.BASE_URL` (5 miejsc z `'/assets/...'`).

## Układ strony
- **Strona startowa: dwie miniatury** (Pure Absurdity, Fix That) do wyboru.
- Teledysk: obraz 16:9 na środku, cienki pasek u góry (przełącznik teledysków, 🎬 Reżyseruj, ⚙ Ustawienia,
  powrót do startu), na dole odtwarzacz (▶/pauza, czas, oś czasu ze znacznikami ujęć). Paski chowają się,
  gdy film gra i myszka stoi. Skróty klawiszowe zostają, lista skrótów pod „?”.
- Bez bocznego menu i listy skrótów na stałe.
- 🎬 Reżyseruj – obecny panel ujęć (+ panel przejść stylu w Pure Absurdity), dla wszystkich ten sam.
- ⚙ Ustawienia – WSZYSTKIE suwaki i kolory dostępne dla widza (uporządkowane w czytelne grupy;
  wyrzucić tylko czysto warsztatowe rzeczy, np. wybór kamery iso/bok/makieta, numeracja płyt).
- Zrzut PNG / nagranie WebM – w ⚙.

## Zapis – autor vs widz
- Autor (`npm run dev`): zapis jak dotąd do `dane/*.json`; commit + push → strona się aktualizuje (~1–2 min).
- U autora kolory i suwaki się nie zapisują – tylko ujęcia. Tak zostaje (bez zmian w tym zakresie).
- Widz: tylko zabawa online, **nic się nie zapisuje** (także nie w localStorage). Odświeżenie strony = reset
  do aktualnej wersji autora; zmiany autora dostaje od razu przy następnym wejściu/odświeżeniu.
  **Bez przycisków zapisz / pobierz / wczytaj plik**, bez linków z ujęciami, bez pytań „wczytać nowe?”.
  Brak komunikatu o błędzie zapisu na stronie.
- Widz ma przycisk „wróć do oryginału” → przywraca wersję autora (aktualną z repozytorium).

## Backup autora – przycisk „propozycja”
- Dziś „propozycja” wstawia ujęcia wyliczone automatycznie przez kod (`propose()` w klip.js / 22-fixthat-klub.js).
- Ma wstawiać **zamrożoną kopię obecnych ujęć autora** – stan z chwili wykonywania tego zadania
  (to już dobra wersja; backup na wypadek popsucia). Kopia w osobnym pliku, np. `dane/kamera-oryginal.json`,
  dla obu teledysków.
- Przycisk zostaje w panelu ujęć (jak teraz) i przywraca **tylko ujęcia** (nie kolory, suwaki ani przejścia stylu).
- Nazwę można zmienić, np. „przywróć backup”.
