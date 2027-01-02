// Zgłaszanie uwag na całej stronie: menu pod prawym przyciskiem, na telefonie przycisk „Zgłoś uwagę”.
// Ćwiczenia (wNN.html) mają też stały przycisk na górnym pasku, a strona główna i sprobuj.html przyciski [data-uwaga].
// Niżej ankiety: krótka pod rozdziałem, krótka pod ćwiczeniem i dłuższa o całej książce. Zgłoszenie trafia do skryptu Google (uwagi.gs), a ten dopisuje wiersz do prywatnego arkusza.
(() => {
  // Adres wdrożonego skryptu Google (…/exec). Bez adresu strona działa tak, jakby tego pliku nie było.
  const ADRES = window.UWAGI_ADRES ?? 'https://script.google.com/macros/s/AKfycbxaf4KQZUt1geEft4KSWlSkwj6Q8vNh-ykDjJqhQl0_4XUEtSK8BA0I46vxKj1WBVbMeQ/exec';
  if (!ADRES && !window.UWAGI_POKAZ) return;   // UWAGI_POKAZ: próbka, w której nic nie jest wysyłane
  // Ankieta pod ćwiczeniem; wymaga formularza „cwiczenie” we wdrożonym skrypcie Google (jest od 2.01.2027).
  const ANKIETA_CWICZEN = window.UWAGI_ANKIETA_CWICZEN ?? true;
  const KSIAZKA = !!document.querySelector('.stopka') || /\/skrypt\//.test(location.pathname);
  const PLIK = location.pathname.match(/(\w+)\.html$/)?.[1] || 'index';
  const NR_CWICZEN = !KSIAZKA && document.querySelector('section[id^="v-"]') ? String(+(PLIK.match(/^w(\d\d)/)?.[1] || window.UWAGI_NR || 0)) : '';
  const RODZAJE = [
    KSIAZKA ? ['blad', 'Błąd w treści', 'Co jest nie tak? Jak powinno być?'] : ['blad', 'Błąd', 'Co jest nie tak? Jeśli coś nie działa: co robisz i co się wtedy dzieje?'],
    ['literowka', 'Literówka', 'Jak powinno być? (możesz pominąć)'],
    ['niejasne', 'Niejasne', 'Czego brakuje, żeby to zrozumieć?'],
    ['propozycja', 'Propozycja', 'Co dodać lub zmienić?'],
  ];
  const MAKS_FRAGMENT = 600, MAKS_KOMENTARZ = 1500, OTOCZENIE = 80;
  const OBIEKTY = 'figure, pre.kod, .teza, .tab, .akson';

  // sprobuj.html ma dwa elementy main
  const main = document.querySelectorAll('main').length > 1 ? document.body : document.querySelector('main');
  if (!main) return;

  const styl = document.createElement('style');
  styl.textContent = `
:where(:root) { --font: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; --mono: ui-monospace, Menlo, Consolas, monospace; --radius: 10px; --muted: var(--text-2); --surface-2: var(--bg); --good: light-dark(#2e7d5b, #6fc49b); --bad: light-dark(#b3362f, #f0938c); }
.uw-zglos { flex: none; min-height: 36px; padding: 0 14px; font: 600 .9rem/1.2 var(--font); color: inherit; background: none; border: 1px solid currentColor; border-radius: 99px; cursor: pointer; }
.uw-zglos:hover { background: rgba(255, 255, 255, .16); }
.uw-zglos:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
@media (pointer: coarse) { .uw-zglos { min-height: 44px; } }
.uw-okno .uw-dolacz { display: flex; align-items: center; gap: 9px; min-height: 44px; margin-top: .6em; font-weight: 600; cursor: pointer; }
.uw-okno .uw-dolacz input { width: 18px; height: 18px; margin: 0; accent-color: var(--accent); }
.uw-okno blockquote.uw-zrzut { margin: 0 0 .6em; font-size: .88rem; }
.uw-okno blockquote.uw-zrzut.nie { opacity: .5; text-decoration: line-through; }
.uw-menu, .uw-okno { background: var(--surface); color: var(--text); border: 1px solid var(--border); box-shadow: 0 8px 28px rgba(0, 0, 0, .24); font: 1rem/1.45 var(--font); }
.uw-menu { position: fixed; z-index: 40; width: max-content; max-width: calc(100vw - 16px); padding: 6px; border-radius: 10px; }
.uw-menu[hidden], .uw-przycisk[hidden] { display: none; }
.uw-menu button { display: block; width: 100%; min-height: 40px; padding: 6px 14px; font: inherit; color: inherit; text-align: left; background: none; border: 0; border-radius: 6px; cursor: pointer; }
.uw-menu button:hover, .uw-menu button:focus-visible { background: var(--accent-soft); color: var(--accent); outline: none; }
.uw-menu .uw-kopiuj { border-bottom: 1px solid var(--border); border-radius: 6px 6px 0 0; margin-bottom: 4px; }
.uw-menu p { margin: 4px 14px 2px; font-size: .86rem; color: var(--muted); }
.uw-menu .uw-tyt { font-weight: 700; color: var(--text-2); }
.uw-przycisk { position: absolute; z-index: 16; min-height: 44px; padding: 0 16px; font: 600 1rem/1 var(--font); color: var(--accent-ink); background: var(--accent); border: 0; border-radius: 99px; box-shadow: 0 3px 12px rgba(0, 0, 0, .3); cursor: pointer; }
.uw-okno { width: min(34rem, calc(100vw - 20px)); max-height: calc(100dvh - 20px); overflow-y: auto; padding: 18px 20px; border-radius: 12px; }
.uw-okno::backdrop { background: rgba(0, 0, 0, .45); }
.uw-okno h2 { margin: 0 0 .5em; padding: 0; border: 0; font-size: 1.25rem; }
.uw-okno blockquote { margin: 0 0 1em; padding: 6px 12px; max-height: 8.5em; overflow-y: auto; border-left: 4px solid var(--accent); background: var(--surface-2); color: var(--text-2); font-size: .95rem; white-space: pre-line; overflow-wrap: anywhere; }
.uw-okno fieldset { margin: 0 0 1em; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.uw-okno legend, .uw-okno .uw-et { display: block; padding: 0; margin-bottom: .35em; font-weight: 600; }
.uw-okno fieldset label { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 14px; border: 1px solid var(--border); border-radius: 99px; cursor: pointer; }
.uw-okno fieldset label:has(:checked) { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.uw-okno fieldset label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
.uw-okno input[type=radio] { accent-color: var(--accent); margin: 0; }
.uw-okno textarea { display: block; width: 100%; min-height: 6em; padding: 9px 11px; font: 1rem/1.45 var(--font); color: var(--text); background: var(--bg); border: 1px solid var(--muted); border-radius: 8px; resize: vertical; }
.uw-okno textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.uw-okno .uw-info { margin: .5em 0 0; font-size: .86rem; color: var(--text-2); }
.uw-okno .uw-stan { margin: .8em 0 0; min-height: 1.45em; font-weight: 600; }
.uw-okno .uw-stan.zle { color: var(--bad); }
.uw-okno .uw-stan.ok { color: var(--good); }
.uw-okno .uw-rzad { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: .8em; }
.uw-okno .uw-rzad button, .uw-link { font: 600 1rem/1.2 var(--font); min-height: 44px; padding: 0 18px; border-radius: 8px; border: 1px solid var(--accent); background: none; color: var(--accent); cursor: pointer; }
.uw-okno .uw-rzad .uw-wyslij { background: var(--accent); color: var(--accent-ink); }
.uw-okno button:disabled { opacity: .55; cursor: default; }
.uw-okno button:focus-visible, .uw-link:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.uw-okno .uw-pulapka { position: absolute; left: -9999px; }
.uw-okno pre { margin: .8em 0 0; padding: 10px; max-height: 14em; overflow: auto; font: .84rem/1.45 var(--mono); background: var(--surface-2); border-radius: 8px; white-space: pre-wrap; overflow-wrap: anywhere; }
.uw-cel { outline: 3px solid var(--accent); outline-offset: 4px; border-radius: 4px; }
.uw-ankieta { margin: 2.6em 0 0; padding: 18px 20px 20px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); }
.uw-dalej { margin: 1em 0 0; }
.uw-podp { display: flex; align-items: center; gap: 6px 14px; margin: 1em 0; padding: 8px 8px 8px 14px; border-radius: 8px; background: var(--accent-soft); font-size: .95rem; }
.uw-podp p { flex: 1; margin: 0; }
.uw-podp button { flex: none; min-height: 44px; padding: 0 14px; font: 600 .95rem/1.2 var(--font); color: var(--accent); background: none; border: 0; border-radius: 6px; cursor: pointer; }
.uw-podp button:hover { text-decoration: underline; }
.uw-podp button:focus-visible { outline: 2px solid var(--accent); }
.uw-ankieta h2, .uw-ankieta h3 { margin: 0 0 .2em; padding: 0; border: 0; font-size: 1.3rem; }
.uw-ankieta > p { margin: 0 0 1em; color: var(--text-2); font-size: .95rem; }
.uw-ankieta fieldset { margin: 0 0 1.4em; padding: 0; border: 0; min-width: 0; }
.uw-ankieta legend, .uw-ankieta .uw-et { display: block; padding: 0; margin-bottom: .5em; font-weight: 600; }
.uw-ankieta .uw-pod { font-weight: 400; color: var(--text-2); font-size: .95rem; }
.uw-opcje { display: flex; flex-wrap: wrap; gap: 8px; }
.uw-opcje label { position: relative; display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; padding: 4px 14px; background: var(--surface); border: 1px solid var(--muted); border-radius: 8px; cursor: pointer; }
.uw-opcje input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.uw-opcje label:hover { border-color: var(--accent); }
.uw-opcje label:has(:checked) { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); font-weight: 600; }
.uw-opcje label:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; }
.uw-opcje label:has(:disabled) { opacity: .5; cursor: default; }
.uw-konce { display: flex; justify-content: space-between; gap: 12px; width: min(100%, 252px); margin: .3em 0 0; font-size: .86rem; color: var(--text-2); }
.uw-konce span:last-child { text-align: right; }
.uw-podpyt { margin: 0 0 1em; }
.uw-podpyt > span { display: block; margin-bottom: .35em; }
.uw-ankieta textarea, .uw-ankieta input[type=text] { display: block; width: 100%; padding: 9px 11px; margin-bottom: 1.3em; font: 1rem/1.45 var(--font); color: var(--text); background: var(--surface); border: 1px solid var(--muted); border-radius: 8px; }
.uw-ankieta textarea { min-height: 5em; resize: vertical; }
.uw-ankieta textarea:focus-visible, .uw-ankieta input[type=text]:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.uw-ankieta .uw-pulapka { position: absolute; left: -9999px; }
.uw-ankieta .uw-wyslij { background: var(--accent); color: var(--accent-ink); }
.uw-ankieta button:disabled { opacity: .55; cursor: default; }
.uw-ankieta .uw-stan { margin: .8em 0 0; font-weight: 600; }
.uw-ankieta .uw-stan:empty { display: none; }
.uw-ankieta .uw-stan.zle { color: var(--bad); }
.uw-ankieta .uw-stan.ok { color: var(--good); }
.uw-ankieta pre { margin: .8em 0 0; padding: 10px; overflow: auto; font: .84rem/1.45 var(--mono); background: var(--surface); border-radius: 8px; white-space: pre-wrap; overflow-wrap: anywhere; }
@media print { .uw-menu, .uw-przycisk, .uw-link, .uw-zglos, .uw-ankieta, .uw-podp { display: none; } }`;
  document.head.append(styl);

  const el = (tag, wl = {}, ...dzieci) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(wl)) { if (k in e) e[k] = v; else e.setAttribute(k, v); }
    e.append(...dzieci);
    return e;
  };
  const czysty = t => t.replace(/\s+/g, ' ').trim();
  const skroc = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
  const element = w => w && (w.nodeType === 1 ? w : w.parentElement);

  // ---- opis miejsca: rozdział, podrozdział, kotwica, slajd ----
  // W arkuszu: numer rozdziału, nazwa strony podręcznika bez numeru albo „ćwiczenia 6”, „strona główna”, „sprobuj”.
  const ROZDZIAL = document.querySelector('.numer')?.textContent.trim() || (KSIAZKA ? PLIK : NR_CWICZEN ? 'ćwiczenia ' + NR_CWICZEN : PLIK === 'index' ? 'strona główna' : PLIK);
  const NIE_CWICZENIE = ['start', 'mapa', 'ustawienia', 'koniec'];
  const nazwaSekcji = s => s?.id.replace(/^[vc]-/, '') || '';
  const sekcjaZ = e => KSIAZKA ? null : e?.closest('section[id^="v-"], section[id^="c-"]');
  const otwarta = () => KSIAZKA ? null : [...document.querySelectorAll('section[id^="v-"], section[id^="c-"]')].find(s => s.getClientRects().length);
  const miejsce = e => {
    let naglowek = null;
    for (const h of main.querySelectorAll('h2, h3')) {
      if (h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING || h.contains(e)) naglowek = h; else break;
    }
    const slajd = e.closest('.fr')?.querySelector('.marg .sl')?.textContent.match(/\d+/)?.[0] || '';
    const sekcja = sekcjaZ(e), cw = sekcja && czysty(sekcja.querySelector('h1, h2')?.textContent || ''), tytul = naglowek ? czysty(naglowek.textContent) : '';
    const id = e.closest('[id]')?.id || '';
    return {
      podrozdzial: cw && tytul !== cw && sekcja.contains(naglowek) ? cw + ' › ' + tytul : cw || tytul,
      kotwica: sekcja ? nazwaSekcji(sekcja) + (id && id !== sekcja.id ? '/' + id : '') : id,
      slajd,
    };
  };

  // Zaznaczony tekst z kilkoma słowami przed i po, żeby dało się go odnaleźć w źródle.
  const zZaznaczenia = () => {
    const s = getSelection();
    if (!s || s.isCollapsed || !s.rangeCount || document.activeElement?.matches('input, textarea')) return null;   // wpisany tekst nie jest treścią strony
    const r = s.getRangeAt(0), wezel = element(r.commonAncestorContainer), pocz = element(r.startContainer);
    if (!wezel || !main.contains(wezel) || wezel.closest('.stopka, .uw-ankieta, .uw-okno, .uw-menu')) return null;
    const tekst = czysty(s.toString());
    if (!tekst) return null;
    const blok = wezel.closest('.tx, .fr, section, main') || main;
    const przed = document.createRange(), po = document.createRange();
    przed.selectNodeContents(blok); przed.setEnd(r.startContainer, r.startOffset);
    po.selectNodeContents(blok); po.setStart(r.endContainer, r.endOffset);
    return {
      typ: 'tekst', ...miejsce(pocz), fragment: skroc(tekst, MAKS_FRAGMENT),
      przed: przed.toString().replace(/\s+/g, ' ').slice(-OTOCZENIE), po: po.toString().replace(/\s+/g, ' ').slice(0, OTOCZENIE),
    };
  };

  const zObiektu = cel => {
    const o = KSIAZKA && cel?.closest?.(OBIEKTY);   // w ćwiczeniach rysunki się klika, więc tam tylko tekst i przycisk
    if (!o || !main.contains(o)) return null;
    const f = o.closest('figure') || o;
    const img = f.querySelector('img'), podpis = f.querySelector('figcaption');
    const kod = f.matches('pre') ? f : null;
    const typ = kod ? 'kod' : f.matches('.tabela, .tab') ? 'tabela' : f.matches('.teza') ? 'wzór' : 'rysunek';
    return {
      typ, ...miejsce(f), obiekt: f,
      fragment: skroc(czysty(podpis?.textContent || (kod || !img ? f.textContent : '') || img?.alt || ''), MAKS_FRAGMENT),
      przed: '', po: '', plik: img && !img.src.startsWith('data:') ? img.getAttribute('src') : img?.dataset.plik || '',
    };
  };

  const zRozdzialu = () => ({ typ: 'rozdział', podrozdzial: '', kotwica: '', slajd: '', fragment: '', przed: '', po: '' });

  // ---- uwaga do całego ćwiczenia albo strony, razem ze stanem ćwiczenia ----
  // Stan to wybrane ustawienia i widoczne komunikaty. Tekst wpisany przez czytelnika nigdy do niego nie trafia, także powtórzony w komunikacie.
  const stanCwiczenia = s => {
    const widac = e => e.getClientRects().length > 0 && !e.closest('.uw-ankieta');
    const wez = sel => [...s.querySelectorAll(sel)].filter(widac);
    const podpis = e => czysty(e.labels?.[0]?.innerText || e.getAttribute('aria-label') || '');
    const ust = [
      ...wez('[aria-pressed="true"]').map(b => czysty(b.innerText || b.getAttribute('aria-label') || '')),
      ...wez('input:checked').map(podpis),
      ...wez('select').map(e => czysty(e.selectedOptions[0]?.textContent || '')),
      ...wez('input[type=range]').map(e => { const t = czysty(e.parentElement.innerText), p = podpis(e); return (t.length > p.length && t.length <= 60 ? t : p) + ' [suwak: ' + e.value + ']'; }),
    ].filter(Boolean).map(t => skroc(t, 80));
    const wpisane = [...s.querySelectorAll('input, textarea')].filter(e => !/^(range|radio|checkbox|button|submit|color|file)$/.test(e.type))
      .map(e => czysty(e.value).toLowerCase()).filter(t => t.length > 2);
    const kom = wez('[aria-live], [role=status], .fbline, .qfb').filter(e => !e.parentElement.closest('[aria-live], [role=status]'))
      .map(e => czysty(e.innerText)).filter(t => t && !wpisane.some(w => t.toLowerCase().includes(w))).map(t => skroc(t, 200));
    return skroc([ust.length && 'Ustawienia: ' + [...new Set(ust)].join('; '), kom.length && 'Na ekranie: ' + [...new Set(kom)].join(' | ')].filter(Boolean).join('\n'), MAKS_FRAGMENT);
  };
  const zeStrony = () => {
    const s = otwarta(), nazwa = nazwaSekcji(s), cw = s && !NIE_CWICZENIE.includes(nazwa);
    const tytul = s ? czysty(s.querySelector('h1, h2')?.textContent || '') : '';
    return {
      ...zRozdzialu(), podrozdzial: tytul, kotwica: nazwa, fragment: cw ? stanCwiczenia(s) : '',
      opis: cw ? 'Uwaga do ćwiczenia „' + tytul.replace(/^\d+\.\s*/, '') + '”' : nazwa === 'mapa' ? 'Uwaga do mapy pojęć' : PLIK === 'index' ? 'Uwaga do strony głównej' : 'Uwaga do tej strony',
    };
  };

  // ---- okno zgłoszenia ----
  const okno = el('dialog', { className: 'uw-okno' });
  okno.setAttribute('aria-labelledby', 'uw-naglowek');
  document.body.append(okno);
  // Ćwiczenia sterowane klawiaturą nasłuchują na całym dokumencie, więc pisanie uwagi nie może do nich dotrzeć.
  const wyciszKlawisze = e => { for (const t of ['keydown', 'keyup', 'keypress']) e.addEventListener(t, z => z.stopPropagation()); };
  wyciszKlawisze(okno);
  let podswietlony = null;
  okno.addEventListener('close', () => { podswietlony?.classList.remove('uw-cel'); podswietlony = null; });

  const wyslij = async dane => {
    // text/plain: zwykłe zapytanie, bez wstępnego OPTIONS, którego skrypty Google nie obsługują
    const stop = new AbortController(), zegar = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch(ADRES, { method: 'POST', credentials: 'omit', body: JSON.stringify(dane), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: stop.signal });
      const o = await r.json();
      if (!o.ok) throw new Error(o.powod || 'odmowa');
    } finally { clearTimeout(zegar); }
  };

  const numer = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => b.toString(16).padStart(2, '0')).join('');

  const WERSJA = isNaN(new Date(document.lastModified)) ? '' : new Date(document.lastModified).toISOString().slice(0, 10);
  const NIE_WYSLANO = 'Nie udało się potwierdzić zapisu. Sprawdź połączenie i spróbuj ponownie.';
  const pokazowo = dane => el('pre', { textContent: Object.entries(dane).filter(([k, v]) => v !== '' && k !== 'strona_www').map(([k, v]) => k + ': ' + v).join('\n') });

  const otworz = (cel, rodzaj) => {
    zamknijMenu(); przycisk.hidden = true;
    const id = numer();   // ten sam przy ponownej próbie, więc arkusz nie dostanie dubletu
    podswietlony = cel.obiekt || null; podswietlony?.classList.add('uw-cel');
    const pole = el('textarea', { id: 'uw-komentarz', maxLength: MAKS_KOMENTARZ });
    const pulapka = el('input', { className: 'uw-pulapka', tabIndex: -1, autocomplete: 'off', name: 'strona_www' });
    pulapka.setAttribute('aria-hidden', 'true');
    const wybor = el('fieldset', {}, el('legend', { textContent: 'Rodzaj uwagi' }));
    const etykieta = el('label', { className: 'uw-et', htmlFor: 'uw-komentarz' });
    // przy propozycji i uwadze do całego rozdziału samo zaznaczenie nic nie mówi
    const wymagany = r => r === 'propozycja' || cel.typ === 'rozdział';
    const podpowiedz = r => {
      pole.placeholder = RODZAJE.find(x => x[0] === r)?.[2] || '';
      pole.required = wymagany(r);
      etykieta.textContent = pole.required ? 'Komentarz (wymagany)' : 'Komentarz (nieobowiązkowy)';
    };
    for (const [k, nazwa] of RODZAJE) {
      const radio = el('input', { type: 'radio', name: 'uw-rodzaj', value: k, checked: k === rodzaj });
      radio.addEventListener('change', () => podpowiedz(k));
      wybor.append(el('label', {}, radio, nazwa));
    }
    podpowiedz(rodzaj);
    const stan = el('p', { className: 'uw-stan' }); stan.setAttribute('role', 'status');
    const anuluj = el('button', { type: 'button', textContent: 'Anuluj' });
    const slij = el('button', { type: 'submit', className: 'uw-wyslij', textContent: 'Wyślij' });
    const OPISY = { rysunek: 'Rysunek', tabela: 'Tabela', kod: 'Kod', 'wzór': 'Wzór' };
    const cytat = cel.opis ? cel.opis : cel.typ === 'rozdział' ? 'Uwaga do całego rozdziału' : cel.typ === 'tekst' ? '„' + cel.fragment + '”'
      : /^(Rysunek|Tabela)\s/.test(cel.fragment) ? cel.fragment : OPISY[cel.typ] + ': ' + cel.fragment;
    // stan ćwiczenia: widać go w całości i można go nie wysyłać
    const zrzut = cel.opis && cel.fragment ? el('blockquote', { className: 'uw-zrzut', textContent: cel.fragment }) : null;
    const dolacz = zrzut && el('input', { type: 'checkbox', checked: true });
    dolacz?.addEventListener('change', () => zrzut.classList.toggle('nie', !dolacz.checked));
    const form = el('form', { method: 'dialog', noValidate: true },
      el('h2', { id: 'uw-naglowek', textContent: 'Zgłoś uwagę' }),
      el('blockquote', { textContent: cytat }), wybor,
      etykieta, pole, pulapka,
      ...(zrzut ? [el('label', { className: 'uw-dolacz' }, dolacz, 'Dołącz stan ćwiczenia, pomoże znaleźć błąd'), zrzut] : []),
      el('p', { className: 'uw-info', textContent: 'Zgłoszenie jest anonimowe. Nie wpisuj nazwisk ani adresów.' + (KSIAZKA ? '' : ' Wyślemy też nazwę miejsca na stronie, wersję strony i rozmiar okna.') }),
      stan, el('div', { className: 'uw-rzad' }, anuluj, slij));
    anuluj.addEventListener('click', () => okno.close());
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (slij.disabled) return;
      const { obiekt, opis: _, ...opis } = cel;
      if (dolacz && !dolacz.checked) opis.fragment = '';
      const wybrany = form.querySelector('[name=uw-rodzaj]:checked')?.value;
      stan.className = 'uw-stan';
      if (!wybrany) { stan.classList.add('zle'); stan.textContent = 'Wybierz rodzaj uwagi.'; return; }
      if (wymagany(wybrany) && !pole.value.trim()) { stan.classList.add('zle'); stan.textContent = wybrany === 'propozycja' ? 'Napisz, co proponujesz.' : 'Napisz, czego dotyczy uwaga.'; pole.focus(); return; }
      const dane = {
        formularz: 'uwaga', id, rodzaj: wybrany, rozdzial: ROZDZIAL, ...opis, komentarz: pole.value.trim(),
        wersja: WERSJA,
        okno: innerWidth + '×' + innerHeight, strona_www: pulapka.value,
      };
      slij.disabled = true; stan.textContent = 'Wysyłam…';
      try {
        if (ADRES) { await wyslij(dane); schowajPodpowiedz(); }
        stan.classList.add('ok');
        stan.textContent = ADRES ? 'Dziękujemy, uwaga zapisana.' : 'Tryb pokazowy: nic nie wysłano. Tak wyglądałoby zgłoszenie:';
        wybor.disabled = pole.disabled = true; if (dolacz) dolacz.disabled = true; slij.remove(); anuluj.textContent = 'Zamknij'; anuluj.focus();
        if (!ADRES) stan.after(pokazowo(dane));
      } catch {
        slij.disabled = false; slij.textContent = 'Spróbuj ponownie';
        stan.classList.add('zle');
        stan.textContent = NIE_WYSLANO;
      }
    });
    okno.replaceChildren(form);
    okno.showModal();
    if (rodzaj) pole.focus();
  };

  // ---- menu pod prawym przyciskiem ----
  const menu = el('div', { className: 'uw-menu', hidden: true });
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Zgłoś uwagę');
  document.body.append(menu); wyciszKlawisze(menu);
  let wroc = null;
  const zamknijMenu = () => { if (!menu.hidden) { menu.hidden = true; wroc?.focus?.({ preventScroll: true }); } };
  const pokazMenu = (cel, x, y) => {
    wroc = document.activeElement;
    const poz = (nazwa, klasa, fn) => { const b = el('button', { type: 'button', className: klasa, textContent: nazwa }); b.setAttribute('role', 'menuitem'); b.addEventListener('click', fn); return b; };
    const lista = [];
    if (cel.typ === 'tekst') {
      const tekst = getSelection().toString();
      lista.push(poz('Kopiuj', 'uw-kopiuj', () => { navigator.clipboard?.writeText(tekst).catch(() => document.execCommand('copy')); zamknijMenu(); }));
    }
    lista.push(el('p', { className: 'uw-tyt', textContent: 'Zgłoś uwagę' }));
    for (const [k, nazwa] of RODZAJE) lista.push(poz(nazwa, '', () => otworz(cel, k)));
    lista.push(el('p', { textContent: 'Zwykłe menu: Shift + prawy przycisk' }));
    menu.replaceChildren(...lista);
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
    menu.querySelector('button').focus({ preventScroll: true });
  };
  let dotyk = matchMedia('(pointer: coarse)').matches;
  addEventListener('pointerdown', e => {
    dotyk = e.pointerType !== 'mouse';
    if (!menu.contains(e.target)) zamknijMenu();
  }, true);
  main.addEventListener('contextmenu', e => {
    if (e.shiftKey || dotyk) return;                         // zwykłe menu przeglądarki
    const s = getSelection();
    if (e.target.closest('input, textarea, .uw-okno, .uw-menu')) return;
    const wZaznaczeniu = !s.isCollapsed && s.containsNode(e.target, true);
    const cel = (wZaznaczeniu && zZaznaczenia()) || (!e.target.closest('a, input, textarea') && zObiektu(e.target));
    if (!cel) return;
    e.preventDefault();
    let { clientX: x, clientY: y } = e;
    if (!x && !y) { const r = e.target.getBoundingClientRect(); x = r.left; y = r.bottom; }   // klawisz menu
    pokazMenu(cel, x, y);
  });
  menu.addEventListener('keydown', e => {
    const p = [...menu.querySelectorAll('button')], i = p.indexOf(document.activeElement);
    const n = { ArrowDown: (i + 1) % p.length, ArrowUp: (i - 1 + p.length) % p.length, Home: 0, End: p.length - 1 }[e.key];
    if (n !== undefined) { e.preventDefault(); p[n].focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); zamknijMenu(); }
  });
  addEventListener('scroll', zamknijMenu, { passive: true });
  addEventListener('resize', zamknijMenu);

  // ---- telefon: przycisk przy zaznaczeniu albo po dotknięciu rysunku ----
  const przycisk = el('button', { type: 'button', className: 'uw-przycisk', hidden: true, textContent: 'Zgłoś uwagę' });
  document.body.append(przycisk);
  let celPrzycisku = null, zegar = 0;
  const pokazPrzycisk = (cel, r) => {
    celPrzycisku = cel; przycisk.hidden = false;
    const lewy = Math.max(8, Math.min(r.left + r.width / 2 - przycisk.offsetWidth / 2, innerWidth - przycisk.offsetWidth - 8));
    przycisk.style.left = lewy + scrollX + 'px';
    // pod zaznaczeniem, bo nad nim jest menu systemu; przy wysokim rysunku nie niżej niż dół ekranu
    przycisk.style.top = Math.min(r.bottom + 14, innerHeight - przycisk.offsetHeight - 14) + scrollY + 'px';
  };
  document.addEventListener('selectionchange', () => {
    if (!dotyk || okno.open) return;
    clearTimeout(zegar);
    zegar = setTimeout(() => {
      const cel = zZaznaczenia();
      if (cel) pokazPrzycisk(cel, getSelection().getRangeAt(0).getBoundingClientRect());
      else if (celPrzycisku?.typ === 'tekst') przycisk.hidden = true;
    }, 250);
  });
  main.addEventListener('click', e => {
    if (!dotyk || !getSelection().isCollapsed) return;
    const cel = !e.target.closest('a, button, summary, [data-dymek]') && zObiektu(e.target);
    if (cel && !(celPrzycisku?.obiekt === cel.obiekt && !przycisk.hidden)) pokazPrzycisk(cel, cel.obiekt.getBoundingClientRect());
    else przycisk.hidden = true;
  });
  przycisk.addEventListener('pointerdown', e => e.preventDefault());   // nie gubi zaznaczenia
  przycisk.addEventListener('click', () => otworz(celPrzycisku, ''));

  // ---- stopka: uwaga do całego rozdziału i podpowiedź, jak zgłaszać ----
  const stary = [...document.querySelectorAll('.stopka p')].find(p => p.textContent.startsWith('Błąd albo niejasność'));
  if (stary) {
    const link = el('button', { type: 'button', className: 'uw-link', textContent: 'Zgłoś uwagę do rozdziału' });
    link.addEventListener('click', () => otworz(zRozdzialu(), ''));
    stary.replaceChildren('Błąd albo niejasność w tekście? Zaznacz fragment i kliknij go prawym przyciskiem myszy, a na telefonie dotknij „Zgłoś uwagę”. Tak samo zgłosisz uwagę do rysunku, tabeli i kodu. ', el('br'), link);
    link.style.marginTop = '.6em';
  }

  // ---- przyciski poza podręcznikiem ----
  const podlacz = b => { b.addEventListener('click', () => otworz(zeStrony(), '')); b.hidden = false; };
  document.querySelectorAll('[data-uwaga]').forEach(b => { b.classList.add('uw-link'); podlacz(b); });
  const pasek = NR_CWICZEN && document.querySelector('header.top .bar');
  if (pasek) { const b = el('button', { type: 'button', className: 'uw-zglos', textContent: 'Zgłoś uwagę' }); podlacz(b); pasek.append(b); }

  // ---- podpowiedź na początku rozdziału: znika na stałe po zamknięciu albo po pierwszej wysłanej uwadze ----
  const PODPOWIEDZ = 'wdi-uwagi-podpowiedz';
  let podpowiedzUwag = null;
  const schowajPodpowiedz = () => {
    podpowiedzUwag?.remove(); podpowiedzUwag = null;
    try { localStorage.setItem(PODPOWIEDZ, '1'); } catch { /* pamięć niedostępna */ }
  };
  const schowana = (() => { try { return localStorage.getItem(PODPOWIEDZ); } catch { return null; } })();
  const otwarcie = document.querySelector('.otw');
  if (otwarcie && document.querySelector('.numer') && !schowana) {
    const zamknij = el('button', { type: 'button', textContent: 'Rozumiem' });
    zamknij.addEventListener('click', schowajPodpowiedz);
    podpowiedzUwag = el('div', { className: 'uw-podp' }, el('p', {}, el('b', { textContent: 'Coś jest niejasne albo błędne?' }), dotyk
      ? ' Zaznacz fragment albo dotknij rysunku, a potem „Zgłoś uwagę”.'
      : ' Zaznacz fragment albo wskaż rysunek i kliknij prawym przyciskiem myszy.'), zamknij);
    otwarcie.after(podpowiedzUwag);
  }

  // ---- ankiety ----
  // skala: od 1 do 5 z opisanymi końcami; lista: jedna odpowiedź; wiele: do `maks` odpowiedzi; tekst; siatka: kilka skal naraz
  const ANKIETY = {
    rozdzial: {
      tytul: 'Jak Ci się czytało ten rozdział?', opis: 'Trzy krótkie pytania, ok. 20 sekund. Odpowiedzi są anonimowe i pomagają poprawić książkę.',
      pytania: [
        { pole: 'trudnosc', typ: 'skala', tresc: 'Jak trudny był rozdział?', konce: ['bardzo łatwy', 'bardzo trudny'] },
        { pole: 'przydatnosc', typ: 'skala', tresc: 'Na ile był przydatny?', konce: ['wcale', 'bardzo'] },
        { pole: 'niejasne', typ: 'tekst', tresc: 'Co było najmniej jasne?', maks: 1000 },
      ],
    },
    cwiczenie: {
      tytul: 'Jak oceniasz to ćwiczenie?', opis: 'Trzy krótkie pytania, ok. 20 sekund. Odpowiedzi są anonimowe i pomagają poprawić ćwiczenia.',
      pytania: [
        { pole: 'trudnosc', typ: 'skala', tresc: 'Jak trudne było ćwiczenie?', konce: ['bardzo łatwe', 'bardzo trudne'] },
        { pole: 'pomoglo', typ: 'skala', tresc: 'Na ile pomogło Ci zrozumieć temat?', konce: ['wcale', 'bardzo'] },
        { pole: 'niejasne', typ: 'tekst', tresc: 'Co było niejasne albo przeszkadzało?', maks: 1000 },
      ],
    },
    ksiazka: {
      tytul: 'Ankieta o całej książce', opis: 'Siedem pytań, ok. 3 minuty. Odpowiedzi są anonimowe. Każde pytanie możesz pominąć.',
      pytania: [
        { pole: 'przeczytane', typ: 'lista', tresc: 'Ile książki masz za sobą?', opcje: ['całość', 'większość', 'około połowy', 'kilka rozdziałów'] },
        { pole: 'pomocne', typ: 'wiele', maks: 3, tresc: 'Które rozdziały pomogły Ci najbardziej?', pod: 'Wybierz najwyżej trzy.',
          opcje: ['Czym jest informatyka?', 'Teoria informacji', 'Systemy liczbowe', 'Maszyna Turinga', 'Procesor', 'Algorytmy', 'Struktury danych', 'Sortowanie', 'Słowniki', 'Grafy', 'Systemy operacyjne', 'Sieci', 'Układy, które sterują sobą', 'Program wśród ludzi', 'Program wśród przeciwników'] },
        { typ: 'siatka', tresc: 'Na ile pomagały Ci w zrozumieniu:', pod: '1: wcale, 5: bardzo',
          wiersze: [['cwiczenia', 'ćwiczenia na stronie', 'nie używam'], ['rysunki', 'rysunki'], ['zadania', 'zadania z odpowiedziami', 'nie używam']] },
        { pole: 'tempo', typ: 'lista', tresc: 'Jakie było tempo książki?', opcje: ['za wolne', 'w sam raz', 'za szybkie'] },
        { pole: 'zabraklo', typ: 'tekst', tresc: 'Czego zabrakło?', maks: 1500 },
        { pole: 'zbedne', typ: 'tekst', tresc: 'Co skrócić albo pominąć?', maks: 1500 },
        { pole: 'studia', typ: 'lista', tresc: 'Czy studiujesz?', opcje: ['psychologię i informatykę', 'inny kierunek', 'nie studiuję'],
          dopisek: { gdy: 'inny kierunek', pole: 'kierunek', tresc: 'Jaki to kierunek?', maks: 80 } },
      ],
    },
  };
  const WYSLANE = 'wdi-ankiety';   // tylko informacja „już wysłana” w tej przeglądarce, bez odpowiedzi
  const wyslane = () => { try { return JSON.parse(localStorage.getItem(WYSLANE)) || {}; } catch { return {}; } };
  const zapamietaj = klucz => { try { localStorage.setItem(WYSLANE, JSON.stringify({ ...wyslane(), [klucz]: 1 })); } catch { /* pamięć niedostępna */ } };

  const ankieta = (nazwa, rozdzial, cwiczenie = '') => {
    const a = ANKIETY[nazwa], klucz = cwiczenie ? 'cw/' + rozdzial + '/' + cwiczenie : rozdzial || nazwa, id = numer(), idn = 'ank-' + (cwiczenie || nazwa);
    const sekcja = el('section', { className: 'uw-ankieta', id: idn });
    sekcja.setAttribute('aria-labelledby', idn + '-t');
    wyciszKlawisze(sekcja);
    const tytul = el(cwiczenie ? 'h3' : 'h2', { id: idn + '-t', textContent: a.tytul, tabIndex: -1 });
    const form = el('form', { noValidate: true });

    // Ponowne kliknięcie zaznaczonej odpowiedzi ją cofa: żadne pytanie nie jest obowiązkowe.
    const opcja = (pole, wartosc, napis, typ = 'radio') => {
      const i = el('input', { type: typ, name: idn + '-' + pole, value: wartosc });
      let bylo = false;
      if (typ === 'radio') {
        i.addEventListener('pointerdown', () => { bylo = i.checked; });
        i.addEventListener('click', () => { if (bylo) { i.checked = false; bylo = false; i.dispatchEvent(new Event('change', { bubbles: true })); } });
      }
      return el('label', {}, i, napis);
    };
    const skala = (pole, inna) => el('div', { className: 'uw-opcje' }, ...[1, 2, 3, 4, 5].map(n => opcja(pole, n, String(n))), ...(inna ? [opcja(pole, inna, inna)] : []));
    const konce = k => el('div', { className: 'uw-konce' }, el('span', { textContent: '1: ' + k[0] }), el('span', { textContent: '5: ' + k[1] }));
    const legenda = p => el('legend', {}, p.tresc, ...(p.pod ? [' ', el('span', { className: 'uw-pod', textContent: p.pod })] : []));
    const tekst = (p, tag) => {
      const t = el(tag, { id: idn + '-' + p.pole, name: idn + '-' + p.pole, maxLength: p.maks });
      if (tag === 'input') t.type = 'text';
      return [el('label', { className: 'uw-et', htmlFor: t.id }, p.tresc, ...(nazwa !== 'ksiazka' ? [' ', el('span', { className: 'uw-pod', textContent: '(nieobowiązkowe)' })] : [])), t];
    };

    for (const p of a.pytania) {
      if (p.typ === 'tekst') { form.append(...tekst(p, 'textarea')); continue; }
      const f = el('fieldset', {}, legenda(p));
      if (p.typ === 'skala') f.append(skala(p.pole), konce(p.konce));
      if (p.typ === 'siatka') {
        for (const [pole, napis, inna] of p.wiersze) {
          const w = el('div', { className: 'uw-podpyt' }, el('span', { id: idn + '-e-' + pole, textContent: napis }), skala(pole, inna));
          w.setAttribute('role', 'group'); w.setAttribute('aria-labelledby', idn + '-e-' + pole); f.append(w);
        }
      }
      if (p.typ === 'lista') f.append(el('div', { className: 'uw-opcje' }, ...p.opcje.map(o => opcja(p.pole, o, o))));
      if (p.typ === 'wiele') {
        f.append(el('div', { className: 'uw-opcje' }, ...p.opcje.map((o, i) => opcja(p.pole, i + 1, i + 1 + '. ' + o, 'checkbox'))));
        f.addEventListener('change', () => {
          const pelne = f.querySelectorAll(':checked').length >= p.maks;
          f.querySelectorAll('input').forEach(i => { i.disabled = pelne && !i.checked; });
        });
      }
      form.append(f);
      if (p.dopisek) {
        const d = el('div', { hidden: true }, ...tekst(p.dopisek, 'input'));
        f.addEventListener('change', () => { d.hidden = f.querySelector(':checked')?.value !== p.dopisek.gdy; });
        form.append(d);
      }
    }
    const pulapka = el('input', { className: 'uw-pulapka', tabIndex: -1, autocomplete: 'off', name: 'strona_www' });
    pulapka.setAttribute('aria-hidden', 'true');
    const slij = el('button', { type: 'submit', className: 'uw-link uw-wyslij', textContent: 'Wyślij odpowiedzi' });
    const stan = el('p', { className: 'uw-stan' }); stan.setAttribute('role', 'status');
    form.append(pulapka, slij, stan);
    form.addEventListener('input', () => { if (!slij.disabled) stan.textContent = ''; });

    const zbierz = () => {
      const w = {};
      for (const i of form.querySelectorAll('[name^="' + idn + '-"]')) {
        const pole = i.name.slice(idn.length + 1);
        if (/radio|checkbox/.test(i.type)) { if (i.checked) w[pole] = w[pole] ? w[pole] + ', ' + i.value : i.value; }
        else if (!i.closest('[hidden]') && i.value.trim()) w[pole] = i.value.trim();
      }
      return w;
    };
    const podziekuj = (napis, dodatek) => {
      const p = el('p', { className: 'uw-stan ok', textContent: napis });
      sekcja.replaceChildren(tytul, p, ...(dodatek ? [dodatek] : []));
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (slij.disabled) return;
      const odp = zbierz();
      stan.className = 'uw-stan';
      if (!Object.keys(odp).length) { stan.classList.add('zle'); stan.textContent = 'Odpowiedz przynajmniej na jedno pytanie.'; return; }
      const dane = { formularz: nazwa, id, ...(rozdzial ? { rozdzial } : {}), ...(cwiczenie ? { cwiczenie } : {}), ...odp, wersja: WERSJA, strona_www: pulapka.value };
      slij.disabled = true; stan.textContent = 'Wysyłam…';
      try {
        if (ADRES) { await wyslij(dane); zapamietaj(klucz); podziekuj('Dziękujemy, odpowiedzi zapisane.'); }
        else podziekuj('Tryb pokazowy: nic nie wysłano. Tak wyglądałyby odpowiedzi:', pokazowo(dane));
        tytul.focus({ preventScroll: true });
      } catch {
        slij.disabled = false; slij.textContent = 'Spróbuj ponownie';
        stan.classList.add('zle'); stan.textContent = NIE_WYSLANO;
      }
    });
    if (ADRES && wyslane()[klucz]) podziekuj('Odpowiedzi z tej przeglądarki już dotarły. Dziękujemy!');
    else sekcja.append(tytul, el('p', { textContent: a.opis }), form);
    return sekcja;
  };

  // Krótka ankieta: po zadaniach i ćwiczeniach, przed literaturą. Długa: tam, gdzie strona ma <div data-ankieta="ksiazka">.
  const literatura = document.getElementById('literatura');
  if (literatura && document.querySelector('.numer')) {
    literatura.before(ankieta('rozdzial', ROZDZIAL));
    // rozdział 12 zamyka część obowiązkową, 15 całą książkę
    if (['12', '15'].includes(ROZDZIAL) && !wyslane().ksiazka) {
      literatura.before(el('p', { className: 'uw-dalej' }, 'To już koniec ' + (ROZDZIAL === '12' ? 'części obowiązkowej' : 'książki') + '. Masz jeszcze 3 minuty? Wypełnij ',
        el('a', { href: 'ankieta.html', textContent: 'ankietę o całej książce' }), '.'));
    }
  }
  // Ankieta pod ćwiczeniem: na końcu, ale przed źródłami.
  if (NR_CWICZEN && ANKIETA_CWICZEN) {
    for (const s of document.querySelectorAll('section[id^="v-"]')) {
      const nazwa = nazwaSekcji(s), ost = s.lastElementChild;
      if (NIE_CWICZENIE.includes(nazwa)) continue;
      const a = ankieta('cwiczenie', NR_CWICZEN, nazwa);
      if (ost?.matches('.src')) ost.before(a); else s.append(a);
    }
  }
  document.querySelector('[data-ankieta="ksiazka"]')?.replaceWith(ankieta('ksiazka', ''));
})();
