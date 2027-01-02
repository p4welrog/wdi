"""Kontrola strony: mapy pojęć, lista ćwiczeń, odsyłacze wewnętrzne. Tylko biblioteka standardowa.

  python3 narzedzia/kontrola.py [KATALOG]   wypisuje problemy; kod wyjścia 1, jeśli jakieś są

GitHub uruchamia ją przy każdym pull requeście (.github/workflows/kontrola.yml). Sprawdza:
  1. podrozdziały podręcznika bez pojęcia na mapie i nieaktualne odsyłacze map do podrozdziałów,
  2. ćwiczenia bez pojęcia na mapie,
  3. zgodność kafelków, zakładek, numerów ćwiczeń i listy na stronie głównej,
  4. odsyłacze do nieistniejących plików, kotwic, pojęć i slajdów.
Nie sprawdza linków do innych stron internetowych ani wyglądu map.
Świadome braki na mapach są w wyjatki_map.json. Wyjątek, który przestał być potrzebny, też jest zgłaszany."""
import html, json, os, pathlib, re, sys, urllib.parse
import lista_cwiczen as L

MAPA = re.compile(r'\}\)\((\{"pdf".*?\})\);\s*</script>', re.S)
POZA_LISTA = {'start', 'mapa', 'ustawienia'}   # widoki, które nie są ćwiczeniami


def mapa(strona):
    return json.loads(MAPA.search(strona).group(1))


def podrozdzialy(rozdzial):
    """{kotwica: tytuł} wszystkich nagłówków h3; nagłówek bez id dostaje klucz '?'."""
    w = {}
    for i, (atr, h) in enumerate(re.findall(r'<h3\b([^>]*)>(.*?)</h3>', rozdzial, re.S)):
        m = re.search(r'\bid="([^"]+)"', atr)
        w[m.group(1) if m else f'?{i}'] = L.tekst(h)
    return w


def kontrola_mapy(nr, strona, rozdzial, wyj):
    """Punkty 1 i 2."""
    D, T, bledy = mapa(strona), podrozdzialy(rozdzial), []
    plik = f'w{nr:02d}.html'
    uzyte = {k for w in D['W'].values() for k in w['ks']}
    for k in sorted(uzyte):
        wpis = L.tekst(D['ksT'].get(k, ''))
        if k not in T:
            bledy.append(f'{plik}: mapa odsyła do podrozdziału #{k} („{wpis}”), którego nie ma')
        elif T[k] != wpis:
            bledy.append(f'{plik}: mapa odsyła do #{k} jako „{wpis}”, a ten podrozdział ma tytuł „{T[k]}”')
    bez = [t for k, t in T.items() if k not in uzyte]
    wszedzie, tu = wyj['podrozdzialy_wszedzie'], wyj['podrozdzialy'].get(str(nr), [])
    for t in bez:
        if t not in wszedzie and t not in tu:
            bledy.append(f'{plik}: podrozdział „{t}” nie ma pojęcia na mapie')
    for t in tu:
        if t not in bez:
            bledy.append(f'wyjatki_map.json: rozdział {nr}, „{t}”: ' + ('ma już pojęcie na mapie, usuń wyjątek' if t in T.values() else 'nie ma takiego podrozdziału, popraw lub usuń wyjątek'))
    cw = {k: L.tekst(t) for k, _, t, _ in L.kafelki(strona)}
    na_mapie = {m for w in D['W'].values() for m in w['mod']}
    tu = wyj['cwiczenia'].get(str(nr), {})
    for k, t in cw.items():
        if k not in na_mapie and k not in tu:
            bledy.append(f'{plik}: ćwiczenie „{t}” (#{k}) nie ma pojęcia na mapie')
    for k in tu:
        if k not in cw or k in na_mapie:
            bledy.append(f'wyjatki_map.json: rozdział {nr}, ćwiczenie #{k}: ' + ('ma już pojęcie na mapie, usuń wyjątek' if k in cw else 'nie ma takiego ćwiczenia, popraw lub usuń wyjątek'))
    for k in sorted(na_mapie):
        if k not in D['mod']:
            bledy.append(f'{plik}: mapa używa ćwiczenia #{k} bez tytułu w „mod”')
        elif k in cw and L.tekst(D['mod'][k]) != cw[k]:
            bledy.append(f'{plik}: ćwiczenie #{k} nazywa się na mapie „{D["mod"][k]}”, a na kafelku „{cw[k]}”')
        elif k not in cw and '.html' not in k:
            bledy.append(f'{plik}: mapa odsyła do ćwiczenia #{k}, którego nie ma')
    return bledy


def kontrola_cwiczen(nr, strona):
    """Punkt 3 dla jednej strony."""
    plik, bledy, kaf = f'w{nr:02d}.html', [], L.kafelki(strona)
    nazwy = [k for k, *_ in kaf]
    nav = re.search(r'<nav class="wrap tabs".*?</nav>', strona, re.S).group(0)
    zakladki = [k for k in re.findall(r'href="#([\w-]+)"', nav) if k not in POZA_LISTA]
    sekcje = [k for k in re.findall(r'<section id="v-([\w-]+)"', strona) if k not in POZA_LISTA]
    for k in sorted(set(sekcje) - set(nazwy)):
        bledy.append(f'{plik}: ćwiczenie #{k} nie ma kafelka na ekranie startowym, więc nie trafi na stronę główną')
    for k in sorted(set(nazwy) - set(sekcje)):
        bledy.append(f'{plik}: kafelek #{k} nie ma swojego ćwiczenia (sekcji v-{k})')
    if zakladki != nazwy:
        bledy.append(f'{plik}: zakładki ({", ".join(zakladki)}) mają inny skład lub kolejność niż kafelki ({", ".join(nazwy)})')
    for i, (k, numer, _, pozycja) in enumerate(kaf, 1):
        if numer != i:
            bledy.append(f'{plik}: kafelek #{k} ma numer {numer}, a jest {i}. z kolei')
        s = re.search(rf'<section id="v-{re.escape(k)}".*?<h2[^>]*>(.*?)</h2>', strona, re.S)
        h = L.tekst(s.group(1)) if s else ''
        m = re.match(r'(\d+)\. ', h)
        if m and int(m.group(1)) != i:
            bledy.append(f'{plik}: ćwiczenie #{k} ma w nagłówku numer {m.group(1)}, a na kafelku {i}')
        if '(poza wykładem)' in h and '(poza wykładem)' not in pozycja:
            bledy.append(f'{plik}: ćwiczenie #{k} ma w nagłówku „poza wykładem”, a kafelek tego nie mówi')
    return bledy


def kontrola_odsylaczy(kat):
    """Punkt 4."""
    bledy, tresc, kotwice, stron = [], {}, {}, {}
    pliki = sorted(p for p in kat.rglob('*.html') if '.git' not in p.parts)
    for p in pliki:
        t = tresc[p] = p.read_text(encoding='utf-8')
        ids = set(re.findall(r'\bid="([^"]+)"', t))
        k = ids | {i[2:] for i in ids if i.startswith('v-')}
        if MAPA.search(t):
            k |= {f'mapa:{w}' for w in mapa(t)['W']}
        kotwice[p] = k
    def cel(p, adres, skad):
        sciezka, _, kotwica = html.unescape(adres).partition('#')
        sciezka, kotwica = urllib.parse.unquote(sciezka.split('?')[0]), urllib.parse.unquote(kotwica)
        q = pathlib.Path(os.path.normpath(p.parent / sciezka)) if sciezka else p
        if q.is_dir():
            q = q / 'index.html'
        if not q.is_file():
            bledy.append(f'{skad}: nie ma pliku {adres}')
        elif q.suffix == '.pdf' and kotwica.startswith('page='):
            if q not in stron:
                stron[q] = len(re.findall(rb'/Type\s*/Page\b', q.read_bytes()))
            if not 1 <= int(kotwica[5:]) <= stron[q]:
                bledy.append(f'{skad}: {adres}, a plik ma {stron[q]} stron')
        elif q.suffix == '.html' and kotwica and kotwica not in kotwice.get(q, ()):
            bledy.append(f'{skad}: nie ma kotwicy {adres}')
    for p, t in tresc.items():
        skad = p.relative_to(kat).as_posix()
        for a in sorted(set(re.findall(r'\b(?:href|src)="([^"]*)"', t))):
            if not a or a == '#' or re.match(r'[a-z][a-z0-9+.-]*:|//', a, re.I) or re.search(r"[${}'`]", a):
                continue   # inne strony i adresy składane w JavaScripcie
            cel(p, a, skad)
        if MAPA.search(t):
            D = mapa(t)
            for i, w in D['W'].items():
                for s in w['slajdy']:
                    cel(p, f'{D["pdf"]}#page={s}', f'{skad}, pojęcie „{i}”')
                for m in w['mod']:
                    if '.html' in m:
                        cel(p, m, f'{skad}, pojęcie „{i}”')
    return bledy


def kontrola(kat):
    wyj = json.loads((kat / 'narzedzia/wyjatki_map.json').read_text(encoding='utf-8'))
    wynik = {'Mapy pojęć': [], 'Ćwiczenia': [], 'Odsyłacze': kontrola_odsylaczy(kat)}
    for s in L.strony(kat):
        nr, strona = int(s[1:]), (kat / f'{s}.html').read_text(encoding='utf-8')
        wynik['Mapy pojęć'] += kontrola_mapy(nr, strona, (kat / f'skrypt/{s}.html').read_text(encoding='utf-8'), wyj)
        wynik['Ćwiczenia'] += kontrola_cwiczen(nr, strona)
    if L.zbuduj(kat) != (kat / 'index.html').read_text(encoding='utf-8'):
        wynik['Ćwiczenia'].append('index.html: lista ćwiczeń różni się od kafelków, uruchom python3 narzedzia/lista_cwiczen.py')
    return wynik


if __name__ == '__main__':
    wynik = kontrola(pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else L.KAT)
    ile = sum(map(len, wynik.values()))
    raport = '\n\n'.join(f'### {n}\n' + ('\n'.join(f'- {b}' for b in bl) or 'bez uwag') for n, bl in wynik.items())
    raport = f'## Kontrola strony: {"problemy: " + str(ile) if ile else "wszystko się zgadza"}\n\n{raport}\n'
    print(raport)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as f:
            f.write(raport)
    sys.exit(1 if ile else 0)
