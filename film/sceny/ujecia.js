// Scena filmu „jak to działa”: UJĘCIA – pauza, kamera myszką, K, drugi kadr, play → płynny przejazd.
// Czasy w sekundach od początku tej sceny (T). Czas teledysku (t) idzie sam od app.start, dopóki nie zatrzyma go pauza.
//
// slowa – narrator (na razie tymczasowe czasy; potem zastąpi je timing z ElevenLabs). * przed słowem = wyróżnienie.
// kroki – co robi kursor i klawiatura w prawdziwym edytorze (film/film.mjs wykonuje je w przeglądarce):
//   { t, idz: selektor | [x, y], czas }      – kursor jedzie do celu (środek elementu) i jest tam w t + czas
//   { t, klik: true }                         – kliknięcie w miejscu kursora
//   { t, ciagnij: [dx, dy], czas, przycisk? } – przeciąganie (lewy = obrót kamery, right = przesuw)
//   { t, kolko: dy, czas }                    – kółko myszy (przybliżenie)
//   { t, klawisz: 'KeyK', napis: 'K', opis }  – klawisz + nakładka z klawiszem na filmie
//   { t, ukryj: true }                        – kursor znika z kadru
//   { t, idzCzas: 23.4, czas }                – kursor jedzie nad pasek odtwarzacza w miejsce chwili teledysku
// objasnienia – strzałki z podpisem do elementów edytora (rysunek techniczny): { od, do, cel, tekst, strona }
export default {
  id: 'ujecia',
  dur: 23,
  arkusz: { nr: '06', tytul: 'FRAME YOUR SHOT' },
  app: {
    id: '11-pure-teledysk',
    start: 20.6,
    size: [1440, 810],
    at: [240, 60],
    // dane tylko w przeglądarce nagrania: bez dwóch kadrów autora w tym miejscu, żeby było widać przejazd przez nowe
    dane: {
      'pure-absurdity/dane/os.json': (os) => ({ ...os, kamera: os.kamera.filter((s) => s.t !== 26.043 && s.t !== 29.746) }),
    },
  },
  slowa: [
    ['Anyone', 1.6, 1.95], ['can', 1.95, 2.15], ['*direct.', 2.15, 2.75],
    ['Open', 2.95, 3.2], ['the', 3.2, 3.3], ['*timeline.', 3.3, 3.95],
    ['*Pause.', 4.45, 5.0],
    ['Frame', 5.6, 5.9], ['your', 5.9, 6.05], ['*shot.', 6.05, 6.6],
    ['Press', 7.85, 8.15], ['*K.', 8.15, 8.6],
    ['Add', 9.4, 9.65], ['*another…', 9.65, 10.4],
    ['and', 15.3, 15.45], ['the', 15.45, 15.55], ['camera', 15.55, 15.95], ['blends', 15.95, 16.35], ['them', 16.35, 16.6],
    ['into', 16.75, 16.95], ['one', 16.95, 17.15], ['*smooth', 17.15, 17.55], ['*move.', 17.55, 18.2],
  ],
  kroki: [
    { t: 0.8, skad: [1500, 900] },
    { t: 1.5, idz: '#btn-rez', czas: 1.7 },
    { t: 3.4, klik: true },
    { t: 3.8, idz: '#play', czas: 0.75 },
    { t: 4.6, klik: true },
    { t: 4.9, idz: [820, 330], czas: 0.6 },
    { t: 5.55, ciagnij: [-75, -22], czas: 1.5 },
    { t: 7.2, kolko: -700, czas: 0.6 },
    { t: 8.25, klawisz: 'KeyK', napis: 'K', opis: 'SAVE FRAME' },
    { t: 9.7, klawisz: 'ArrowRight', napis: '→', opis: '+2 S' },
    { t: 10.05, klawisz: 'ArrowRight', napis: '→', opis: '+4 S' },
    { t: 10.4, idz: [640, 330], czas: 0.5 },
    { t: 10.95, ciagnij: [70, 26], czas: 1.4 },
    { t: 12.5, kolko: 300, czas: 0.5 },
    { t: 13.3, klawisz: 'KeyK', napis: 'K', opis: 'SAVE FRAME' },
    { t: 13.9, idzCzas: 23.4, czas: 0.7 },
    { t: 14.65, klik: true },
    { t: 14.95, idz: '#play', czas: 0.5 },
    { t: 15.5, klik: true },
    { t: 16.2, idz: [1340, 140], czas: 1.2 },
    { t: 21.6, ukryj: true },
  ],
  objasnienia: [
    { od: 2.2, do: 4.0, cel: '#btn-rez', tekst: 'DIRECTOR MODE', strona: 'lewo-dol' },
    { od: 3.7, do: 5.6, cel: '.os-lane.os-kamera', tekst: 'CAMERA TRACK', strona: 'lewo-gora' },
    { od: 8.35, do: 9.6, cel: '.os-lane.os-kamera .os-kadr.sel', tekst: 'FRAME 1', strona: 'gora' },
    { od: 13.4, do: 14.6, cel: '.os-lane.os-kamera .os-kadr.sel', tekst: 'FRAME 2', strona: 'gora' },
    { od: 15.8, do: 21.5, cel: '.os-lane.os-kamera', tekst: 'ONE SMOOTH MOVE', strona: 'lewo-gora' },
  ],
};
