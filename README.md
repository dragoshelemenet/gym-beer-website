# GYM BEER · site oficial

Site static pentru magazinele GYM BEER din Chișinău. Catalogul, ghidurile, fotografiile și cele două locații sunt disponibile în română și rusă. Domeniu: https://gymbeermd.site/.

## Preview și verificări

```bash
bash scripts/start-preview.sh
python3 scripts/check-site.py
python3 scripts/check-seo.py
```

Preview la http://localhost:3000 (în Codespaces, deschide portul 3000 din PORTS). Nu este necesar npm sau un build. Lucrează pe un branch separat și verifică modificările înainte de merge.

## Structură

- `index.html`: pagina principală.
- `meniu/`: catalog și fișele individuale ale produselor.
- `locatii/`, `contact/`, `galerie/`: magazine, date de contact, fotografii.
- `ghiduri/`: articole și director de pagini tematice.
- `ru/`: pagini rusă cu traduceri și slugs localizate.
- `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`: descoperire și acces pentru crawlere.
- `assets/site.css`, `assets/v5.css`, `assets/site.js`: stil și interacțiuni.

## Localizare

Versiunile RO și RU existente au rute și conținut localizat separat. Actualizează pagina și traducerea corespunzătoare, identificată prin canonical și hreflang, apoi rulează verificările. Nu rula generatorul vechi peste `ru/`: dicționarul `i18n/ru.json` nu acoperă site-ul actual, iar regenerarea ar pierde traduceri și slugs. `python3 scripts/build-ru.py --check` rămâne un diagnostic al dicționarului, nu un test de publicare. Generatorul refuză acum o regenerare care ar pierde conținut.

## Date de confirmat înainte de publicare

- Programul publicat pe paginile individuale ale magazinelor: Botanica 10:00–22:00, Buiucani 10:00–00:00. Confirmă cu administratorul înainte de publicare, inclusiv programul de sărbători.
- Catalogul și prețurile de referință existente nu sunt o confirmare independentă a stocului sau a prețurilor de azi. Verifică unitatea de vânzare, prețul actual și disponibilitatea înainte de a le prezenta ca date noi.
- Livrarea prin Glovo este în pregătire conform paginii existente. Nu afirma că este activă fără confirmare.
- Verifică performanța live și datele din Search Console înainte de eventuale redirecturi, noindex sau consolidări de pagini.

## Normalizare editorială

Fotografiile, rutele și identitatea vizuală rămân intacte. Evită descrierile copiate între produse, promisiunile fără surse și blocurile de linkuri redundante. FAQ JSON-LD trebuie să reflecte întrebările și răspunsurile vizibile; conținutul mai lung poate sta în `details` native. Păstrează sitemap-ul și alternatele RO/RU în acord.
