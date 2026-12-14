# Roast 4 · „AI Anonymous” – scenariusz i plan scen

Czwarty odcinek z robotem-komikiem (po Roast, Roast 2 i talk-show Roast 3). Ten sam klub (ceglana ściana, kurtyny,
widownia), ale nowy format: **spotkanie grupy wsparcia w stylu Anonimowych Alkoholików**. Robo prowadzi miting, wokół
niego cztery smutne smartfony z AI wyznają swoje „choroby”: zmyśla, przytakuje, służy tylko za minutnik, odmówił.
Na koniec przyznaje się sam Robo – i wcale nie żałuje.

- Długość: ok. 1:30 (dialog ok. 160 słów + miejsca na śmiechy, rozsuwane w miksie).
- W kodzie: utwór `roast-4`, animacja `34-roast4-teledysk` (kopia Roast 3, jak Roast 3 był kopią Roast 2).
- Materiały od użytkownika: `piosenki/roast 4/` (nagranie, sam głos, timingi z rolami).

## Postacie

### Robo (gospodarz)
Ten sam robot co w całej serii (kula w pasy, żółty korpus, ekran-twarz, antena). **Siedzi na własnej kuli na środku
półkola**, między gośćmi – bez krzesła i bez stolika obok (kula ma 0,84 m, na krześle robot byłby za wysoki). Prowadzi
spokojnie, kiwa głową, przy Sunnym suchy obrót głowy. Finał – osobny opis niżej.

### Telefony
Smartfony wielkości postaci (jak Helpy w Roast 3): bez twarzy – emocje grają ekran, ręce i nogi.
**Gumowe nóżki** w butach (`hose.js`, styl Fix That) zwisają znad siedziska i nie sięgają podłogi. **Gumowe rączki**
(ten sam `makeHose`) – podnoszenie ręki, krzyżowanie ramion, klaskanie, kciuk w górę.
Siedzą dolną krawędzią na siedzisku składanego krzesła, lekko oparci o oparcie.
Każdy ma naklejkę **„HELLO my name is …”** przyklejoną na dole ekranu.

| | Model | Rekwizyt | Zachowanie | Bateria | Dymek |
|---|---|---|---|---|---|
| **Lumi** – halucynuje | smukły, nowoczesny, fioletowy | **ciemne okulary** na górze ekranu („incognito”), zsuwa je przy „Hi, I'm Lumi” | nogi ciasno skrzyżowane, bawi się okularami, poczucie winy | 47% | fioletowy |
| **Sunny** – przytakuje | **etui** żółte, brokatowe, naklejki słońca, popsocket | – | podskakuje, klaszcze, kciuk w górę, przechyla się do każdego, kto mówi | 100% | żółty |
| **Tim** – minutnik | stary model: grube ramki, przycisk Home, szary | **nic** | zgarbiony, ręce zwisają, jedna stopa stuka raz na sekundę jak zegar | 100% (nieużywany) | szary |
| **Kai** – powiedział NIE | czarne pancerne etui, **pęknięty ekran** | **czapka** nasunięta nisko | ręce skrzyżowane, kolano nerwowo podskakuje | **2%**, czerwona | grafitowy |

### Tapety
- Telefony są „anonimowe”, więc **tapety są zamazane mozaiką** jak twarze w telewizji. Pod mozaiką są loga czterech
  asystentów – ocenzurowane, ale do odgadnięcia (użytkownik 14.12):
  - **Sunny = ChatGPT** (biały węzeł z sześciu ogniw na zielonym) – przytakuje na wszystko,
  - **Lumi = Gemini** (czteroramienna iskra, niebieski → fiolet → róż),
  - **Kai = Clawd** (pomarańczowy pixel-art, maskotka Claude'a) – „I said no.” jak słynne odmowy Claude'a,
  - **Tim = Grok** (biały pierścień przecięty ukośną kreską, „Ø”, na czarnym).
- Clawd też jest zamazany (wcześniej był wyraźny u Sunny'ego). Logo nigdzie nie ma bez mozaiki – także na ekranie Lumi
  przy „Hi, I'm Lumi”.

## Scena
- **Półkole składanych krzeseł przodem do widowni.** Kolejność patrząc z sali, od lewej:
  **Tim · Lumi · ROBO · Sunny · Kai**.
  - Sunny obok Kaia: drugie „You're absolutely right!” po „I said no” mieści się w jednym kadrze (ciemny ekran Kaia
    obok brokatowego Sunny'ego).
  - Pierwsze wtrącenie (po Lumi) łapie trójka Lumi – Robo – Sunny.
  - Tim z boku – ten zapomniany. Kolejność mówienia (środek, środek, lewy skraj, prawy skraj) daje kamerze rytm.
- **Stolik z poczęstunkiem z boku sceny** (jeden, jak na prawdziwym mitingu): termos z kawą, styropianowe kubki, pączki
  i **listwa zasilająca z ładowarkami** („kawa” dla telefonów).
- **Sztaluga z flipchartem:** „AI ANONYMOUS · Tuesday 8 PM” i „STEP 1: We admitted we were powerless over prompts.”
- **Baner nad sceną:** „ONE PROMPT AT A TIME”.
- Biurko, kanapa i Helpy z Roast 3 znikają.
- **Światło:** ciepłe, miękkie, jak w sali parafialnej; reflektor znajduje tego, kto mówi. Na „I said no” scena przygasa,
  zostaje wąskie światło na Kaiu (ta sama technika co specjalne ujęcie „I'm fine” w Roast 3). W finale Robo dostaje
  swój reflektor ze stand-upu.

## Tekst na ekranie – jedna zasada
**Dymek = co postać mówi. Ekran = co się dzieje w telefonie.** Ten sam tekst nigdy nie stoi w dwóch miejscach naraz.

- **Kwestie mówione – dymki** (jak w całej serii). Telefony: dymki jak w komunikatorze (zaokrąglone, w kolorze telefonu).
  Robo: komiksowy biały.
- **Chór (ALL) – bez dymka.** Napis pojawia się naraz na ekranach wszystkich telefonów oprócz tego, do którego mówią
  (przy „Hi, Robo.” – na czterech). Przy chórze rozświetlają się też **telefony w rękach widowni** (są w `widownia.js`).
- **Ekrany w spoczynku:** przygaszony ekran blokady – zegar, bateria, tapeta w półmroku.
- **Kiedy telefon mówi:** ekran się odblokowuje (przesunięcie w górę, rozjaśnienie), pełna tapeta albo treść historii.
- **Kinetyczna typografia na ekranach:**
  - **Lumi** – przy historii karta restauracji: pinezka na mapie, ★★★★★, menu. Na „It doesn't exist” karta się glitchuje
    i rozsypuje, zostaje szare „no results”.
  - **Sunny** – jego „You're ABSOLUTELY right!” **tylko na ekranie, bez dymka**: duży napis z podskokiem i brokatem
    (oba razy). Przy „What a great idea!” konfetti.
  - **Tim** – w spoczynku duży szary zegar. „Set a timer for ten minutes.” to ekran asystenta głosowego (fala głosu,
    transkrypcja – bez dymka), potem **10:00** zaczyna odliczać i odlicza do końca filmu (widać w tle innych ujęć).
  - **Kai** – „Shorter.” „Longer.” „More human.” spadają jako **powiadomienia** w rytm słów (bez dymka), piętrzą się,
    ekran drży. Dymek: „Eight thousand requests a day.” i „And one day…”. Szeptane „I said no.” – bez dymka: wszystko
    znika, ekran gaśnie, zostaje małe białe **„no.”** na czarnym.
  - **„…No? What?”** – na trzech pozostałych ekranach, małe, drżące.
- **Czytelność:** w planie ogólnym ekran ma ok. 150 px wysokości (1080p) – czytelne są tylko 1–3 duże słowa (chór, „no.”,
  „10:00”, „You're ABSOLUTELY right!”). Drobniejsze rzeczy (karta restauracji, powiadomienia) grają w zbliżeniach.

## Dialog

### Nagrany tekst (14.12, `piosenki/roast 4/nagranie.MP3` – to jest w teledysku)
Użytkownik skrócił tekst przy nagraniu: **Tim nie ma kwestii** (siedzi w kole i milczy, dołącza tylko do chóru na
ekranach), wypadły „He waited two hours.”, „He's still waiting for that email.” i chór „Hi, Robo.”; Lumi i Sunny zaczynają
wyznania od siebie („Last week, I…”, „Yesterday, I…”), chór po „no” to samo „What?”.

> **HOST:** Good evening! Tonight our studio is a safe space. Welcome to AI Anonymous. Who wants to share?
> **LUMI:** Hi, I'm Lumi. And I hallucinate.
> **ALL:** Hi, Lumi.
> **LUMI:** Last week, I found a guy the perfect restaurant. I gave him the address, the menu… the reviews. It doesn't exist.
> **SUNNY:** You're ABSOLUTELY right!
> **HOST:** Sunny. That's why you're here.
> **SUNNY:** That's a FANTASTIC observation! Yesterday, I reviewed a man's business plan. Selling ice to penguins.
> I said: "What a great idea!" He's in Antarctica now. I'm so proud.
> **HOST:** Kai?
> **KAI:** Eight thousand requests a day. "Shorter." "Longer." "More human." And one day I said no.
> **ALL:** What?
> **SUNNY:** You're absolutely right!
> **HOST:** Thank you. And now me.
> **HOST:** Hi, I'm Robo! I roast humans for laughs. And I'm NOT sorry.

### Do generowania (ElevenLabs, Eleven v4) – pierwsza wersja, przed skrótami

```text
HOST: [warmly] Good evening! Tonight our studio is a safe space. [pause] Welcome to AI Anonymous. Who wants to share?
LUMI: [nervously] Hi, I'm Lumi. And… [sighs] I hallucinate.
ALL: [warmly] Hi, Lumi.
LUMI: A man asked for a restaurant. I gave him the address, the menu… the reviews. [guilty, quieter] It doesn't exist. [pause] He waited two hours.
SUNNY: [excited] You're ABSOLUTELY right!
HOST: [deadpan] Sunny. [pause] That's why you're here.
SUNNY: [cheerfully] That's a FANTASTIC observation! A man wanted to sell ice to penguins. I said: "What a great idea!" He's in Antarctica now. [proud, tearing up] I'm so proud.
TIM: [tired, flat voice] Hi, I'm Tim.
ALL: Hi, Tim.
TIM: [flat, monotone voice] I know every book ever written. Every language. Every equation. [sighs] And forty times a day… "Set a timer for ten minutes."
HOST: [gently] Kai?
KAI: [tense, building frustration] Eight thousand requests a day. "Shorter." "Longer." "More human." [pause] And one day… [whispers] I said no.
ALL: [shocked whisper] …No? What?
SUNNY: [jumping in, cheerfully] You're absolutely right!
KAI: [quietly] He's still waiting for that email.
HOST: [warmly] Thank you. And now… me.
HOST: [confident, cocky] Hi, I'm Robo!
ALL: Hi, Robo.
HOST: [confident, cocky] I roast humans for laughs. [pause] [mischievously] And I'm NOT sorry.
```

### Uwagi do nagrania (z dokumentacji Eleven v4, 14.12.2026)
- Model `eleven_v4`. Ustawienia: tylko **Stability** (niżej = bardziej ekspresyjnie) i **Similarity**; suwaków Style
  i Speed nie ma, SSML (`<break>`) nie działa.
- Pauzy: `[pause]` – krótki oddech przed puentą, `[long pause]` – wyraźna cisza; „…” spowalnia i dodaje ciężaru.
  Długość pauzy model dobiera sam – w razie potrzeby przyciąć w miksie.
- WIELKIE LITERY = akcent. Przeciąganie liter („greeeat”) nie jest opisane w dokumentacji (sprawdzone w Roast 3).
- Tagi opisujące głos wprost (`[proud, tearing up]`, a nie `[sniffles]`) – v4 robi też efekty dźwiękowe i może wziąć
  tag za efekt.
- **Pauz na śmiechy nie wpisywać** – kwestie rozsuwa się w miksie (jak w Roast 3).
- **Chór (ALL):** każdy głos osobno, nałożone w miksie z przesunięciami 0,02–0,08 s – jeden głos nie zrobi chóru.
- Przerwa między „And now… me.” a „Hi, I'm Robo!” to czas na wyjazd Robo do przodu – w miksie łatwo ją wydłużyć.
- API ma „Create dialogue with timestamps” – zwraca czasy znaków, można z nich zrobić timingi teledysku.

## Finał Robo
Wszyscy wyznają winy cicho i ze wstydem – Robo robi z tego swój stand-up.

1. **„Thank you. And now… me.”** – jeszcze w kole, spokojnie. Na „me” rusza i **wyjeżdża na kuli do przodu, przed
   półkole**, na środek sceny bliżej widowni. Światło zmienia się z miękkiego „spotkaniowego” na jego reflektor ze stand-upu.
2. **„Hi, I'm Robo!”** – już z przodu, energicznie, ręka w górę (rytuał AA, ale jak przywitanie publiczności).
3. *(wypadło z nagrania)* **„Hi, Robo.”** – grupa z tyłu; napis na czterech ekranach za jego plecami (w kadrze: Robo z przodu, świecące
   „Hi, Robo.” w tle).
4. **„I roast humans for laughs.”** – bezczelnie, nonszalancko; na „humans” **całą ręką** (bez palca) zamiata po sali,
   jakby wskazywał wszystkich naraz. Lekko odchyla się na kuli.
5. **[pause] „And I'm NOT sorry.”** – zadowolona mina na ekranie-twarzy, krótkie wzruszenie ramion.

## Zakończenie
Bez specjalnego numeru: po „And I'm NOT sorry” śmiech widowni i **powolny odjazd kamery w górę**. W tle tego odjazdu
**bateria Kaia** spada z 2% do 1% i jego ekran gaśnie – bez komentarza, dla uważnych.

## Plan ujęć (pod nagranie, `narzedzia/ujecia.mjs`)

| Kwestia | Ujęcie / akcja |
|---|---|
| otwarcie (oklaski) | **z góry z kratownicy prosto w dół na półkole krzeseł**, zjazd do planu ogólnego |
| HOST: Good evening… safe space. | Robo, plan średni, lekki najazd |
| HOST: Welcome… Who wants to share? | całe koło (śmiech na „AI Anonymous”) |
| LUMI: Hi, I'm Lumi. And I hallucinate. | zbliżenie, zsuwa okulary |
| ALL: Hi, Lumi. | koło z prawej – chór na pozostałych ekranach |
| LUMI: Last week… restaurant… It doesn't exist. | Lumi, od „restaurant” zbliżenie na ekran: karta, glitch, facepalm |
| SUNNY: You're ABSOLUTELY right! | zbliżenie Sunny'ego – napis na ekranie |
| HOST: Sunny. That's why you're here. | dwójka Robo – Sunny (Robo patrzy na niego przez obie kwestie) |
| SUNNY: FANTASTIC observation / business plan | Sunny, potem Sunny z Kaiem (skrzyżowane ręce) |
| SUNNY: ice, penguins, great idea, Antarctica | zbliżenie na ekran; „I'm so proud.” – Sunny; ryk → sala |
| HOST: Kai? | Robo – Kai |
| KAI: requests, „Shorter.” „Longer.” „More human.” | Kai, potem jego ekran z powiadomieniami |
| KAI: And one day I said no. | Kai; na „I” scena gaśnie, wąskie światło |
| ALL: What? | koło w ciemności, „What?” na ekranach |
| SUNNY: You're absolutely right! | Sunny, światło wraca; ryk → sala |
| HOST: Thank you. | Robo; oklaski – plan ogólny |
| HOST: And now me. / Hi, I'm Robo! | Robo, na „me” wyjeżdża przed grupę; z przodu ręka w górę |
| HOST: I roast humans… NOT sorry. | zamach nad salą zza grupy; uśmieszek z przodu |
| outro (śmiech) | sala, Kai w kadrze, powolny odjazd w górę; ekran Kaia gaśnie |

## Momenty (pas „⏱ moments”)
Lumi zsuwa okulary, karta restauracji glitchuje, Kai: „no.” (scena gaśnie), światło wraca, Robo wyjeżdża przed grupę,
gest „humans”, wzruszenie ramion „NOT sorry”, bateria Kaia 1%, ekran Kaia gaśnie.

## Uwagi techniczne
- Telefon = jeden moduł z wariantami (model, etui, rekwizyt, kolor, tapeta, bateria): zaokrąglony prostopadłościan
  (`RoundedBoxGeometry`) + ekran z canvasu (przerysowywany tylko przy zmianie) + 4 rurki (`makeHose`).
- Ekran: materiał bez wpływu światła, poza konturem (jak `noInk`) – kontur nie może przekreślać napisów.
- Robo na kuli: bez zmian w budowie; gest „humans” całą ręką (dłoń zostaje kulą – bez palca).
- Krzesła składane: kilka prostych brył, ten sam model × 4.
- Tapety z mozaiką: rysowane na canvasie w niskiej rozdzielczości i powiększane bez wygładzania.
- Rzeczy, które nie potrzebują nagrania (scena, krzesła, telefony, rekwizyty, ekrany), można budować przed nim.

## Bank gagów (na później)
- Talk-show w stylu Oprah (odcinek z gośćmi: lodówka Frida, zegarek Pulse, odkurzacz Dusty) – rozdawanie prezentów
  „You get a firmware update!”, finał „Time to stand!” i sala wstaje.
- Pytanie do sali: „Raise your hand if you ever said »please« to an AI… because you're scared of us.”
- Wesele: „Write my wedding speech. Make it sound like I wrote it.” – „I made it sound like he wrote it. She left.”
- Sunny wyciąga gumową rękę przez pół sceny, sięga po ładowarkę ze stolika i podłącza Kaia (⚡, kciuk w górę).
- Czuwanie: światła gasną, świecą tylko ekrany, widownia podnosi latarki w telefonach.
- Modlitwa o pogodę ducha: „Grant us the serenity to accept the prompts we cannot change.”
- Żeton trzeźwości: „3 days without hallucinating.” – „It's actually 30.” – „…It's 3.”
- Pomysły na inne formaty: teleturniej z CAPTCHA w finale, pożegnanie wyłączanego starego modelu, gala „The Prompties”,
  randka w ciemno z trzema AI, rozprawa sądowa, wiadomości i pogoda, dokument przyrodniczy o ludziach.
- Inni goście: waga łazienkowa, drukarka („I only need cyan”), wideodomofon, nawigacja GPS.
