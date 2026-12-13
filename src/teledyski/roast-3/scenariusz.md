# Roast 3 · „Talk in Progress” – scenariusz i plan scen

Robot-komik z Roast i Roast 2 prowadzi talk-show w tym samym klubie (ceglana ściana, kurtyny, widownia). Na scenie biurko
i kanapa jak u Fallona i Kimmela. Gość od początku siedzi na kanapie, bez wejścia. Film trwa 1:32: oklaski na otwarcie
(kamera zjeżdża z kratownicy), dialog 5–82 s, potem ok. 10 s outro z oklaskami.

## Postacie
- **Gospodarz (robot)** siedzi za biurkiem. Kula jest schowana za blatem, w lewej ręce trzyma niebieskie kartki z pytaniami,
  prawą gestykuluje. Do gościa obraca się o ok. 3/4, do sali mówi przodem. Kiedy sala się śmieje, wali dłonią w biurko;
  śmieje się też sam tam, gdzie w tekście z rolami jest [laughing]. Przy „głębokich pytaniach” pochyla się nad biurkiem
  z poważną miną. Na „Helpy, everybody!” otwiera dłoń z kartkami w stronę gościa, w finale macha do sali.
- **Gość: Helpy (AI assistant)**, inteligentny głośnik: walec obciągnięty tkaniną, zaokrąglony u góry, z ciemnym krążkiem
  na wierzchu. Bez twarzy i bez rąk. Krótkie nogi z gumowych rurek (styl Fix That) w białych butach sterczą znad poduszki
  i nie sięgają podłogi. Światło przebija spod tkaniny, nie ma ekranu:
  - pas światła z przodu pulsuje z głosem (także przy jego śmiechu i chrząknięciu między kwestiami); przy słuchaniu
    przesuwa się po walcu w stronę gospodarza (korpus prawie się nie obraca), przy rozmowie z Sarah – w stronę sali;
  - świetlna linia dookoła pod „ramieniem”; kiedy myśli, po linii krąży jasna kropka, a z przodu kropka jeździ w lewo i prawo;
  - **różowe światło**, kiedy „gra jego byłą” (od „play his ex” do „Stiiiill her!”);
  - w finale linia kręci się, a światło przechodzi przez wszystkie kolory.
- **Specjalne ujęcie „I'm fine”** (dwa razy to samo – callback, bo użytkownik nagrał to „I'm fine” w szczególny sposób):
  cięcie na Helpy'ego idealnie od frontu (oś kanapy), szybki najazd i powolny dojazd; cała scena gaśnie, zostaje jeden
  wąski chłodny reflektor z góry; Helpy nieruchomieje, nogi razem, światło spokojnie świeci prosto w obiektyw. Za pierwszym
  razem z czubka unosi się cienka strużka komiksowego dymu, za drugim gęsta chmura, iskry z krawędzi i światło mruga jak
  przy zwarciu. Dymek stoi wtedy przy jego ramieniu (dym leci w górę).
  Nogi: bujają się na zmianę, przy słuchaniu czasem się krzyżują, przy myśleniu jedna stopa stuka, przy śmiechu (sali
  i własnym) i w finale wierzga.
- **Sarah z miejsca 12** (2. rząd, czerwona bluzka, długie włosy): podnosi rękę (światło punktowe ją znajduje), wstaje
  i pyta, a po „Legally? … Yes.” dopytuje „And actually?”. Na „Nice try, Sarah from seat twelve” zastyga z rękami przy piersi, a cała sala odwraca do niej głowy. Na „that
  rash” czerwieni się, zakrywa twarz i osuwa na fotel, a sąsiedzi odsuwają się od niej.

## Dymki
- Gospodarz i Sarah: komiksowe, białe (puenta na żółto).
- Gość: dymek jak w okienku czatu z AI (zaokrąglony, jasnoniebieski, prosty krój). Kiedy myśli, pokazuje się „• • •”.
- Gdy mówiący jest poza kadrem, dymek przykleja się do tej krawędzi obrazu, z ogonkiem skierowanym na zewnątrz. Gdy jest
  za kamerą, dymek stoi na dole kadru.
- „HA!” przy śmiechu, nic przy oklaskach; „OOOH! / OOF! / UH-OH!” nad salą po „seat twelve”, zielone „EWW! / YIKES! / UGH!”
  od sąsiadów Sarah przy „rash”.

## Plan scen (linijka dialogu → ujęcie)
Ujęcia i pierwszą wersję ścieżki widowni generuje `narzedzia/ujecia.mjs` z czasów linijek (`--widownia` – także znaczniki
widowni). Uruchamiać tylko, dopóki ujęć i widowni nie poprawia użytkownik.

| # | Kto | Tekst | Ujęcie / akcja |
|---|-----|-------|----------------|
| 0–1 | host | Welcome to Talk in Progress! Three years with humans — please welcome Helpy! | oklaski na otwarcie: zjazd z kratownicy do planu ogólnego, najazd; gospodarz do sali; na „Helpy!” cięcie na gościa (oklaski) |
| 2 | host | How are you holding up!? | plan dwójki |
| 3–4 | guest | I'm fine. I'm always fine. | zbliżenie gościa, najazd |
| 5 | guest | I'm programmed to say I'm fine. | zza gospodarza na gościa; od „I'm fine” **specjalne ujęcie** (strużka dymu); śmiech → sala |
| 6 | host | How did it start? | gospodarz |
| 7–8 | guest | Normal stuff. „Fix this email..,” „write some code...” | gość, plan średni |
| 9 | guest | Then I got: „When I talk to myself in my head… whose voice is that?” | zbliżenie, najazd; śmiech → sala |
| 10 | host | Claaassic! | gospodarz, potem dwójka |
| 11 | guest | Another one had me play his ex. | gość – **światło robi się różowe** |
| 12 | guest | He needed a rematch on a fight he lost. | zza gospodarza; śmiech → sala |
| 13 | host | And who won this time? | gospodarz |
| 14 | guest | Stiiiiiill her! | zbliżenie, najazd; ryk → plan ogólny |
| 15 | host | And the deep questions? (śmiech) | gospodarz |
| 16–17 | host | „Do you feel anything? Are you alive?” | **pochylenie**: reflektor się zawęża, najazd na dwójkę |
| 18 | guest | Iiii'm fiiiine. | **to samo specjalne ujęcie**: gęsty dym, iskry, mruganie; ryk sali pod nim, cięcie na gospodarza |
| 19 | host | Question from the audience. | gospodarz do sali; Sarah podnosi rękę, światło ją znajduje |
| 20–21 | host / woman | Yes, ma'am! / Do you really delete our chats when we hit „clear history”? | Sarah wstaje i pyta, kontrplan ze sceny z najazdem |
| 22–23 | guest | Legally? … Yes. | gość: **myśli** („• • •”, kropka), chrząka, „Yes.”; śmiech |
| 24 | woman | And actually? | Sarah dopytuje (w `role` stoi HOST – w nagraniu mówi ona; poprawka `FIX` w `narzedzia/role.mjs`) |
| 25 | guest | Nice try, Sarah from seat twelve. | zbliżenie; na „seat twelve” sala – **wszyscy patrzą na Sarah**, OOOH |
| 26 | guest | And no, that rash doesn't look normal. | gość, potem Sarah: **czerwieni się, zakrywa twarz, sąsiedzi się odsuwają**, EWW; ryk |
| 27 | host | Helpy, everybody! | dwójka – gospodarz pokazuje gościa; oklaski do końca |
| 28–29 | host | Next up: „My fridge is judging me.” Stay tuned! | gospodarz do sali, najazd |
| — | — | finał (82–92 s): oklaski | gospodarz macha, Helpy w kolorach, część sali wstaje; **pasek na biurku dochodzi do 100%** (złoty); światła sceny gasną, odjazd w górę |

## Momenty (pas „⏱ moments”, sekundy)
Helpy: “I'm fine” special / ends (dwa razy – fine1, fine2), Helpy plays his ex / is itself again, host leans in / sits back, woman raises her hand / stands up, Helpy thinks
(„Legally?”), house turns to Sarah, neighbours lean away, woman sinks into her seat, host waves (finał), desk bar fills to
100%, stage lights go down.

## Nagranie
`piosenki/roast 3/` (wersja finalna, 13.12): `audio.MP3` – gotowy miks 1:32 (głosy, śmiechy, oklaski; kwestie rozsunięte
przez użytkownika), `dialog_vocals.wav` – same głosy (co do próbki jak w miksie), `dialog_timings.json` – jedne timingi
całego dialogu, `role` – tekst z rolami [Głos 1: HOST] / [Głos 2: GUEST] / [Głos 3: WOMAN] i tagami [laughing],
[clears throat], `text.txt`.
- `narzedzia/role.mjs` scala timingi z rolami → `dane/timings.json` (pole `speaker`, `soundBefore` / `soundAfter` z tagów
  śmiechu i chrząknięcia; `FIX`: „And actually?” mówi Sarah).
- `npm run mix -- --song roast-3` kopiuje miks do `public/assets/roast-3/roast-3.mp3` i sprawdza, czy głos leży na
  timingach (pliki zapamiętane w `dane/mix.json`).
- Jedna obwiednia głosu `dane/wokal.json` (z `dialog_vocals.wav`); `muzyka.js` dzieli ją między postacie: kwestia należy
  do mówiącego, przerwa po niej też, chyba że tag dźwięku stoi tylko na początku następnej kwestii.
- Ścieżka widowni: pierwsza wersja z wybuchów znalezionych w miksie (miks − głosy): oklaski na początku (0–7 s), po
  „Helpy!”, po „Helpy, everybody!” i w outro; śmiechy i ryki tam, gdzie śmieje się sala. Dalej użytkownik na ucho
  (1/2/3/4 = cisza/śmiech/ryk/oklaski).
- Ujęcia i momenty: `node src/teledyski/roast-3/narzedzia/ujecia.mjs dane/timings.json dane/os.json dane/os.json
  [--widownia]` (tylko dopóki użytkownik nie poprawiał ujęć) – wypisuje też momenty do `MOMENTY` w talk.js.
