// Tryb pracy: autor (npm run dev) – panele zapisują do plików w dane/ (i kopii w localStorage);
// strona (npm run build, GitHub Pages) – widz bawi się online, nic się nie zapisuje ani nie wczytuje z przeglądarki,
// odświeżenie strony = aktualna wersja autora. Plan: PLAN-strona.md.
export const AUTOR = import.meta.env.DEV;

/** ścieżka pliku z public/ (np. 'assets/x.mp3') z uwzględnieniem podkatalogu strony (base w vite.config.js) */
export const asset = (p) => import.meta.env.BASE_URL + p.replace(/^\//, '');
