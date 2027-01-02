"""Lista ćwiczeń na stronie głównej, tworzona z kafelków na stronach wNN.html.

  python3 narzedzia/lista_cwiczen.py            przebudowuje listy w index.html
  python3 narzedzia/lista_cwiczen.py --sprawdz  tylko sprawdza, czy index.html jest aktualny

Jedyne źródło to kafelek na ekranie startowym strony wykładu:
  <a class="tile" href="#hick" data-lista=": zmierz swój czas reakcji"><span class="num">2</span><h3>Prawo Hicka–Hymana</h3><p>...
Kolejność kafelków = kolejność na liście. Pozycja listy = tytuł z <h3> + data-lista (dosłownie, może go nie być)
+ „(poza wykładem)”, jeśli kafelek ma gdziekolwiek napis „poza wykładem”.
Kafelki z linkiem do innej strony nie trafiają na listę.
Gdy data-lista zaczyna się od dwukropka, znak zapytania z końca tytułu znika („Ile wytrzyma hasło?” → „Ile wytrzyma hasło: długość…”).
Inne pozycje listy (np. link do strony zewnętrznej) zostają na jej końcu bez zmian."""
import html, pathlib, re, sys

KAT = pathlib.Path(__file__).resolve().parent.parent
KAFELEK = re.compile(r'<a class="tile[^"]*"([^>]*)>(.*?)</a>', re.S)


def strony(kat):
    return sorted(p.stem for p in kat.glob('w[0-9][0-9].html'))


def tekst(h):
    """Sam tekst nagłówka: bez znaczników, encji i twardych spacji."""
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]*>', '', h))).strip()


def kafelki(strona):
    """[(kotwica, numer, tytuł, pozycja listy)] w kolejności z ekranu startowego."""
    start = re.search(r'<section id="v-start".*?</section>', strona, re.S).group(0)
    wynik = []
    for atr, tresc in KAFELEK.findall(start):
        kotwica = re.search(r'href="#([\w-]+)"', atr)
        if not kotwica:   # kafelek z linkiem do innej strony
            continue
        numer = re.search(r'<span class="num">(\d+)</span>', tresc)
        tytul = re.search(r'<h3>(.*?)</h3>', tresc, re.S).group(1).strip()
        d = re.search(r'data-lista="([^"]*)"', atr)
        dopisek = d.group(1) if d else ''
        poza = ' (poza wykładem)' if 'poza wykładem' in tresc.lower() else ''
        poczatek = tytul[:-1] if dopisek.startswith(':') and tytul.endswith('?') else tytul
        wynik.append((kotwica.group(1), int(numer.group(1)) if numer else None, tytul, poczatek + dopisek + poza))
    return wynik


def zbuduj(kat):
    """Treść index.html z listami odtworzonymi z kafelków."""
    t = (kat / 'index.html').read_text(encoding='utf-8')
    for s in strony(kat):
        poz = [f'      <li><a href="{s}.html#{k}">{p}</a></li>\n' for k, _, _, p in kafelki((kat / f'{s}.html').read_text(encoding='utf-8'))]
        m = re.search(rf'<section class="lec"[^>]*>\s*<h2><a href="{s}\.html">.*?</section>', t, re.S)
        if not m:
            raise SystemExit(f'index.html: brak działu z linkiem do {s}.html')
        dzial = m.group(0)
        ul = re.search(r'(<ul class="cwiczenia">\n)(.*?)(    </ul>)', dzial, re.S)
        if ul:
            reszta = re.sub(rf' *<li><a href="{s}\.html#[\w-]+">.*?</a></li>\n', '', ul.group(2))
            nowy = dzial[:ul.start(2)] + ''.join(poz) + reszta + dzial[ul.end(2):]
        elif poz:
            lista = '    <h3 class="dzial">Ćwiczenia</h3>\n    <ul class="cwiczenia">\n' + ''.join(poz) + '    </ul>\n'
            i = dzial.find('    <a class="dl"')
            i = i if i >= 0 else dzial.rindex('  </section>')
            nowy = dzial[:i] + lista + dzial[i:]
        else:
            continue
        t = t[:m.start()] + nowy + t[m.end():]
    return t


if __name__ == '__main__':
    P = KAT / 'index.html'
    nowy, stary = zbuduj(KAT), P.read_text(encoding='utf-8')
    if nowy == stary:
        print('index.html: lista ćwiczeń jest aktualna')
    elif '--sprawdz' in sys.argv:
        raise SystemExit('index.html: lista ćwiczeń jest nieaktualna, uruchom python3 narzedzia/lista_cwiczen.py')
    else:
        P.write_text(nowy, encoding='utf-8')
        print('index.html: lista ćwiczeń przebudowana')
