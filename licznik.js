/* Zbiorcze statystyki strony (GoatCounter: https://progswps.goatcounter.com), bez plików cookie.
   Liczone są: otwarcia stron, podrozdziały podręcznika (na ekranie przez co najmniej 5 s),
   ćwiczenia (otwarte, rozpoczęte, ukończone), mapy pojęć, otwarcia slajdów i przycisk „Kopiuj”.
   Nie są wysyłane: odpowiedzi, wyniki, wpisane teksty, nagrania ani parametry adresu (np. ?cfg=).
   Licznik działa tylko pod adresem z ADRES, więc kopie na dysku i podglądy niczego nie wysyłają.
   Własną przeglądarkę wyłącza się z liczenia adresem https://p4welrog.github.io/wdi/#toggle-goatcounter */
(() => {
  'use strict';
  const ADRES = 'p4welrog.github.io';
  if (location.hostname !== ADRES || location !== parent.location) return;

  /* ── Wysyłanie: kolejka, bo skrypt GoatCountera ładuje się później, a serwer przyjmuje do 4 zgłoszeń na sekundę ── */
  const kolejka = [], bylo = new Set();
  let gotowy = false, zegar = 0;
  const wyslij = () => { const z = kolejka.shift(); if (z) window.goatcounter.count(z); };
  const pchaj = () => {
    if (!gotowy || zegar || !kolejka.length) return;
    wyslij();
    zegar = setTimeout(() => { zegar = 0; pchaj(); }, 350);
  };
  // Każde zdarzenie najwyżej raz na otwarcie strony.
  const zdarzenie = (nazwa, tytul) => {
    if (bylo.has(nazwa)) return;
    bylo.add(nazwa); kolejka.push({ path: nazwa, title: tytul, referrer: '', event: true }); pchaj();
  };
  addEventListener('pagehide', () => { if (gotowy) while (kolejka.length) wyslij(); });

  const plik = location.pathname.split('/').pop().replace(/\.html$/, ''), nr = (/^w(\d\d)$/.exec(plik) || [])[1];
  const podrecznik = /\/skrypt\//.test(location.pathname), cwiczenia = !!nr && !podrecznik;
  const tytulStrony = cwiczenia ? `Ćwiczenia ${+nr}` : document.title;
  const zewnetrzny = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : '';
  const otwarcie = () => { kolejka.unshift({ path: location.pathname.replace(/index\.html$/, ''), title: tytulStrony, referrer: zewnetrzny }); pchaj(); };
  // Karta otwarta w tle liczy się dopiero wtedy, gdy ktoś na nią przejdzie.
  if (document.visibilityState === 'visible') otwarcie();
  else document.addEventListener('visibilitychange', function f() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', f); otwarcie();
  });

  window.goatcounter = { no_onload: true, no_events: true };
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.v5.js'; s.crossOrigin = 'anonymous';
  s.integrity = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
  s.dataset.goatcounter = 'https://progswps.goatcounter.com/count';
  s.addEventListener('load', () => {
    const dane = window.goatcounter.get_data;
    window.goatcounter.get_data = (v) => { const d = dane(v); delete d.q; return d; };  // bez parametrów adresu
    gotowy = true; pchaj();
  });
  document.head.append(s);

  /* ── Slajdy (wszędzie) i „Kopiuj” (podręcznik) ── */
  document.addEventListener('click', (e) => {
    const c = e.target instanceof Element ? e.target : null;
    const pdf = c?.closest('a[href*="slajdy/W"]')?.getAttribute('href').match(/W(\d\d)\.pdf/);
    if (pdf) zdarzenie(`slajdy/w${pdf[1]}`, `Slajdy ${+pdf[1]} (PDF)`);
    if (podrecznik && nr && c?.closest('.kodp button')) zdarzenie(`kopiuj/w${nr}`, `Rozdział ${+nr}: skopiowany kod`);
  }, true);

  /* ── Podręcznik: podrozdział na środku ekranu przez 5 s ── */
  if (podrecznik && nr && 'IntersectionObserver' in window) {
    const INNE = { 'Podsumowanie': 'podsumowanie', 'Zadania do rozdziału': 'zadania', 'Zakończenie wykładu': 'zakonczenie' };
    let obecny = null, czas = 0;
    const licz = () => {
      clearTimeout(czas);
      if (!obecny || document.visibilityState !== 'visible') return;
      const h = obecny.querySelector('h2'), n = h.querySelector('.nr')?.textContent.trim(), t = h.textContent.trim().replace(/\s+/g, ' ');
      const klucz = n || INNE[t];
      if (klucz) czas = setTimeout(() => zdarzenie(`czytanie/w${nr}/${klucz}`, n ? t : `Rozdział ${+nr}: ${t}`), 5000);
    };
    const obs = new IntersectionObserver((wpisy) => {
      for (const w of wpisy) { if (w.isIntersecting) obecny = w.target; else if (obecny === w.target) obecny = null; }
      licz();
    }, { rootMargin: '-50% 0px -50% 0px' });
    for (const d of document.querySelectorAll('section.dzial')) if (d.querySelector('h2')) obs.observe(d);
    document.addEventListener('visibilitychange', licz);
  }

  /* ── Ćwiczenia ── */
  if (!cwiczenia) return;
  // Kiedy ćwiczenie jest ukończone. Domyślnie: poprawna odpowiedź albo koniec przebiegu („Do końca” gaśnie);
  // jeśli ćwiczenie jest serią z przyciskiem „Jeszcze raz” – koniec serii. Wyjątki niżej:
  // selektor (coś się pokazało), [selektor, wzór tekstu] albo null (piaskownica bez zakończenia: tylko otwarte i rozpoczęte).
  const DOBRZE = '.fbline.dobrze, .qfb.good, .wynik.dobrze, .smfb.dobrze, .kuFb.ok';
  const OCENA = '.fbline.dobrze, .fbline.zle';  // przewidywanie sprawdzane raz: liczy się też nietrafione
  const WYJATKI = {
    '01/bauby': ['#bQ', /^Gotowe/], '01/zgadnij': '#zSummary', '01/kompresja': null, '01/kawalki': ['#kwStage', /Z przekodowaniem:/], '01/galezie': ['#gCard', /^Podsumowanie/],
    '02/entropia': null, '02/kody': '#kdResult', '02/pracownia': null, '02/szum': null, '02/hick': '#hRes', '02/litera': '#lWynik', '02/dna': null, '02/glos': null, '02/stratne': null, '02/wiadomosc': null, '02/model': OCENA,
    '03/prog': '#prWynik', '03/mora': null, '03/potencjometr': '#ptWyn',
    '04/warsztat': '.task.done', '04/wyscig': null, '04/przekora': '#pkLatkaCard', '04/wieze': null,
    '05/pmc': '.task.done', '05/rentgen': null, '05/bramki': null, '05/prog': null,
    '06/wzrost': null,
    '07/pamiec': null, '07/echo': '#prWyn', '07/pizzerie': '#pzKon',
    '08/sortownia': ['#soStatus', /^Posortowane/], '08/radix': ['#rxStatus', /^(Posortowane|Wynik nie jest)/],
    '09/kolejnosc': null, '09/urodziny': null, '09/hasz': null, '09/melodia': null,
    '10/przeszukiwanie': ['#bfStatus', /Koniec\. Kolejność/], '10/labirynt': null, '10/topo': ['#tpStatus, #tpKStatus', /^(Gotowe|Kolejka pusta)/], '10/dijkstra': ['#djStatus', /Kopiec pusty/],
    '10/stopnie': '#stFb', '10/schelling': '#shFb', '10/mozg': '#zmFb',
    '11/anonim': '#anKon',
    '12/pakiety': null, '12/korek': null, '12/diagnoza': ['.dgkrok', /^Gotowe/], '12/strumien': OCENA,
    '13/zycie': '#gzFb', '13/rada': OCENA, '13/skala': '#skFb', '13/prysznic': '#pyKon',
    '14/sekundy': '#osKon', '14/aplikacja': '#apBil', '14/ab': '#abKon',
    '15/haslo': '#hsWyn', '15/przelew': '#ppKon',
  };
  const widac = (e) => e.getClientRects().length > 0 && e.textContent.trim() !== '';
  const ile = (sekcja, regula) => {  // ile oznak ukończenia widać teraz w ćwiczeniu
    const w = (sel) => [...sekcja.querySelectorAll(sel)];
    if (typeof regula === 'string') return w(regula).filter(widac).length;
    if (regula) return w(regula[0]).filter((e) => widac(e) && regula[1].test(e.textContent.trim())).length;
    const seria = w('button[id$="Jeszcze"], button[id$="Again"]');
    return (seria.length ? seria : w(DOBRZE)).filter(widac).length + w('button[id$="Koniec"]:disabled').filter(widac).length;
  };
  const rozpoczete = new Set();
  const sekcjaZ = (nazwa) => nazwa && document.getElementById('v-' + nazwa);
  const nazwaZ = () => decodeURIComponent(location.hash.slice(1).split(':')[0]);
  const opis = (sekcja) => `Ćwiczenia ${+nr} · ${sekcja.querySelector('h2').textContent.trim()}`;
  const nieCwiczenie = ['start', 'mapa', 'ustawienia'];

  const otworz = () => {
    const nazwa = nazwaZ(), sekcja = sekcjaZ(nazwa);
    if (!sekcja) return;
    if (nazwa === 'mapa') zdarzenie(`mapa/w${nr}`, `Mapa pojęć ${+nr}`);
    else if (!nieCwiczenie.includes(nazwa)) zdarzenie(`cwiczenie/w${nr}/${nazwa}/1-otwarte`, `${opis(sekcja)}: otwarte`);
  };
  addEventListener('hashchange', otworz); otworz();

  // Pierwsze użycie przycisku, pola albo rysunku. Faza przechwytywania: stan sprzed reakcji ćwiczenia jest punktem odniesienia.
  const uzycie = (e) => {
    if (!e.isTrusted || !(e.target instanceof Element) || e.target.closest('.uw-ankieta')) return;
    const sekcja = e.target.closest('section[id^="v-"]'), nazwa = sekcja?.id.slice(2);
    if (!nazwa || nieCwiczenie.includes(nazwa) || rozpoczete.has(nazwa)) return;
    if (e.type === 'click' && (e.target.closest('a, summary, .akson') || !e.target.closest('button, input, select, textarea, label, svg, canvas, [role="button"]'))) return;
    rozpoczete.add(nazwa);
    zdarzenie(`cwiczenie/w${nr}/${nazwa}/2-rozpoczete`, `${opis(sekcja)}: rozpoczęte`);
    const regula = WYJATKI[`${nr}/${nazwa}`];
    if (regula === null) return;
    let przedtem = ile(sekcja, regula);
    const obs = new MutationObserver(() => {
      if (sekcja.hidden) return;
      const teraz = ile(sekcja, regula);
      if (teraz > przedtem) { obs.disconnect(); zdarzenie(`cwiczenie/w${nr}/${nazwa}/3-ukonczone`, `${opis(sekcja)}: ukończone`); }
      przedtem = teraz;
    });
    obs.observe(sekcja, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'disabled'] });
  };
  for (const t of ['click', 'input', 'change']) document.addEventListener(t, uzycie, true);
})();
