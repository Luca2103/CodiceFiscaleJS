# Sito Codice Fiscale (container offline)

Sito statico per calcolare, decodificare e verificare il codice fiscale, basato su
[CodiceFiscaleJS](https://github.com/lucavandro/CodiceFiscaleJS). Tutto gira nel browser:

- il container è su una rete `internal` (nessuna uscita verso internet);
- la pagina non carica risorse esterne, e la CSP `default-src 'self'` lo impone al browser;
- la build fallisce se un file del sito contiene riferimenti esterni.

## GitHub Pages

Il workflow `.github/workflows/site-pages.yml` pubblica il sito sul GitHub Pages del fork:
- a ogni push su `master` che tocca `site/`, `dist/codice.fiscale.var.js` o `package.json`;
- a mano, da Actions > "Sito su GitHub Pages" > Run workflow;
- ogni lunedì, come rete di sicurezza.

Configurazione da fare una volta:
1. **Settings > Pages > Build and deployment > Source: "GitHub Actions"**.
2. Nella scheda **Actions** del fork, abilita i workflow (nei fork sono disattivati di default).

GitHub Pages non permette header HTTP personalizzati, quindi la CSP è anche in un
`<meta>` dentro `index.html` (unica differenza: manca `frame-ancestors`, che col meta non funziona).
Le action sono fissate per hash di commit.

## Container locale

```sh
podman compose -f site/compose.yaml up -d --build
```

Apri <http://127.0.0.1:8080>. Per esporlo in LAN: `CF_BIND=0.0.0.0:8080 podman compose -f site/compose.yaml up -d --build`.

Senza compose:

```sh
podman build -f site/Containerfile -t codicefiscale .
podman network create --internal codicefiscale-offline
podman run -d --name codicefiscale --network codicefiscale-offline -p 127.0.0.1:8080:8080 \
  --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /config --tmpfs /data \
  codicefiscale
```

## Aggiornamento dall'upstream

Tutto ciò che riguarda il sito sta in `site/`; i file dell'upstream non sono modificati,
quindi il sync del fork non genera conflitti. La libreria viene presa da `dist/codice.fiscale.var.js`
al momento della build, e la versione mostrata nel footer viene da `package.json`.

```sh
git pull                       # dopo "Sync fork" su GitHub (oppure: git fetch upstream && git merge upstream/master)
podman compose -f site/compose.yaml up -d --build   # solo per il container locale
```

Su GitHub Pages l'aggiornamento è automatico: il sync porta il nuovo `dist/` su `master` e il workflow ripubblica.
Se il sync non avviasse il workflow, ci pensa il run settimanale (o un avvio manuale).

Per sincronizzare da terminale invece che dal pulsante "Sync fork":

```sh
git remote add upstream https://github.com/lucavandro/CodiceFiscaleJS.git   # una volta
git fetch upstream && git merge upstream/master && git push
```

## Struttura

| File | Ruolo |
|---|---|
| `public/` | HTML, JS e CSS del sito (Bootstrap 4 senza Google Fonts) |
| `build.sh` | Prepara il sito (sito + libreria da `dist/`, versione, controllo riferimenti esterni); usato da container e workflow |
| `Containerfile` | Immagine Caddy che esegue `build.sh` |
| `Caddyfile` | Server statico su `:8080` con header di sicurezza |
| `compose.yaml` | Servizio `codicefiscale` su rete interna, filesystem in sola lettura |
