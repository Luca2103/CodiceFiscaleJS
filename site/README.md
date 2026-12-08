# Sito Codice Fiscale

Sito statico per calcolare, decodificare e verificare il codice fiscale, basato su
[CodiceFiscaleJS](https://github.com/lucavandro/CodiceFiscaleJS). Tutto gira nel browser:

- la pagina non carica risorse esterne, e la CSP `default-src 'self'` lo impone al browser;
- la build fallisce se un file del sito contiene riferimenti esterni;
- in locale, il container è su una rete `internal` (nessuna uscita verso internet).

## GitHub Pages

Il workflow `.github/workflows/ci.yml` esegue audit, lint, test e build, verifica che `dist/`
corrisponda ai sorgenti e **solo se tutto passa** pubblica il sito. Parte:
- a ogni push su `master` (sulle pull request esegue solo i controlli);
- a mano, da Actions > "CI e GitHub Pages" > Run workflow;
- ogni lunedì, come rete di sicurezza.

Configurazione da fare una volta:
1. **Settings > Pages > Build and deployment > Source: "GitHub Actions"**.
2. Nella scheda **Actions** del fork, abilita i workflow (nei fork sono disattivati di default).
3. **Settings > Advanced Security**: abilita Dependabot alerts e security updates.

GitHub Pages non permette header HTTP personalizzati, quindi la CSP è anche in un
`<meta>` dentro `index.html` (unica differenza: manca `frame-ancestors`, che col meta non funziona).

## Container locale

```sh
podman compose -f site/compose.yaml up -d --build --pull newer
```

Apri <http://127.0.0.1:8080>. Per esporlo in LAN: `CF_BIND=0.0.0.0:8080 podman compose -f site/compose.yaml up -d --build --pull newer`.

Senza compose:

```sh
podman build --pull=newer -f site/Containerfile -t codicefiscale .
podman network create --internal codicefiscale-offline
podman run -d --name codicefiscale --network codicefiscale-offline -p 127.0.0.1:8080:8080 \
  --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /config --tmpfs /data \
  codicefiscale
```

## Sviluppo della libreria

Richiede Node ≥ 22.18 (versione usata in CI: `.nvmrc`). `.npmrc` disattiva gli script di installazione dei pacchetti.

```sh
npm ci
npm run check            # lint + test + build
npm run update_comuni    # aggiorna src/lista-comuni.js dai dati ISTAT, poi: npm test && npm run build
```

Dopo ogni modifica a `src/` va committato anche `dist/` rigenerato: la CI fallisce se non corrispondono.

## Aggiornamenti

- **Dipendenze npm e GitHub Actions**: Dependabot apre PR settimanali (`.github/dependabot.yml`),
  verificate dalla CI. Le action sono fissate per hash di commit; Dependabot aggiorna anche quelli.
- **Caddy**: `--pull newer` alla build scarica l'immagine aggiornata.
- **Bootstrap** (solo CSS, vendorizzato in `public/`): a mano, verificando l'integrità del pacchetto npm:

  ```sh
  V=5.3.9; d=$(mktemp -d) && cd "$d" && npm pack bootstrap@$V >/dev/null \
   && [ "sha512-$(openssl dgst -sha512 -binary bootstrap-$V.tgz | base64 -w0)" = "$(npm view bootstrap@$V dist.integrity)" ] \
   && tar -xzf bootstrap-$V.tgz package/dist/css/bootstrap.min.css \
   && sed 's#/\*\# sourceMappingURL=bootstrap.min.css.map \*/##' package/dist/css/bootstrap.min.css > "$OLDPWD/site/public/bootstrap.min.css" \
   && cd "$OLDPWD" && rm -rf "$d"
  ```

- **Upstream**: il fork diverge dall'originale (toolchain aggiornata, `example/` rimossa, workflow propri),
  quindi un merge può dare conflitti su `package.json`, `package-lock.json`, `dist/` e `.github/`.
  Di solito conviene prendere solo le modifiche a `src/` e `tests/` e rigenerare il resto:

  ```sh
  git remote add upstream https://github.com/lucavandro/CodiceFiscaleJS.git   # una volta
  git fetch upstream && git log --oneline master..upstream/master             # cosa c'è di nuovo
  git merge upstream/master        # in caso di conflitti su lockfile/dist: tieni la tua versione,
  npm install && npm run check     # poi rigenera e verifica
  ```

## Struttura

| File | Ruolo |
|---|---|
| `public/` | HTML, JS e CSS del sito (Bootstrap 5, solo CSS; nessun JS di terze parti) |
| `build.sh` | Prepara il sito (sito + libreria da `dist/`, versione, controllo riferimenti esterni); usato da container e CI |
| `Containerfile` | Immagine Caddy che esegue `build.sh` |
| `Caddyfile` | Server statico su `:8080` con header di sicurezza |
| `compose.yaml` | Servizio `codicefiscale` su rete interna, filesystem in sola lettura |
