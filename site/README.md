# Sito Codice Fiscale (container offline)

Sito statico per calcolare, decodificare e verificare il codice fiscale, basato su
[CodiceFiscaleJS](https://github.com/lucavandro/CodiceFiscaleJS). Tutto gira nel browser:

- il container è su una rete `internal` (nessuna uscita verso internet);
- la pagina non carica risorse esterne, e la CSP `default-src 'self'` lo impone al browser;
- la build fallisce se un file del sito contiene riferimenti esterni.

## Avvio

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
podman compose -f site/compose.yaml up -d --build
```

## Struttura

| File | Ruolo |
|---|---|
| `public/` | HTML, JS e CSS del sito (Bootstrap 4 senza Google Fonts) |
| `Containerfile` | Build dell'immagine: copia il sito + libreria da `dist/`, inserisce la versione, controlla i riferimenti esterni |
| `Caddyfile` | Server statico su `:8080` con header di sicurezza |
| `compose.yaml` | Servizio `codicefiscale` su rete interna, filesystem in sola lettura |
