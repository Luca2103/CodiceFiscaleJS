# CodiceFiscale.js
CodiceFiscale.js is a javascript and typescript utility library to compute and validate Italian  Italian Tax code (codice fiscale).

> **Fork** — differenze rispetto all'originale:
> - toolchain aggiornata (Babel 8, Jest 30, webpack 5, ESLint 10 + neostandard), 0 vulnerabilità `npm audit`;
> - `dist/` ricompilato dai sorgenti attuali (quello upstream 2.4.0 non includeva il refactor) e verificato in CI;
> - sito statico offline in [`site/`](site/README.md) al posto di `example/`, pubblicato su GitHub Pages.

### Check it out
- Fork: <https://luca2103.github.io/CodiceFiscaleJS/>
- Originale: <https://lucavandro.github.io/CodiceFiscaleJS/>

### Donate 
[![Donate](https://img.shields.io/badge/Donate-PayPal-green.svg)](https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=W2M92TNMXR3CC&source=url)

## Change log

**Version 2.5.0-luca2103.1** (fork by [Luca2103](https://github.com/Luca2103/CodiceFiscaleJS))
- `dist/` rebuilt from current sources: the upstream 2.4.0 bundle did not include the 2.4.0 refactor.
  Behaviour change: for cadastral codes with several suppressed names, reverse lookup now returns the first one (e.g. A002 → `ABBADIA`)
- Toolchain upgrade: Babel 8, Jest 30, babel-loader 10, ESLint 10 + neostandard (replaces `standard`); removed `parallel-webpack` (incompatible with webpack 5)
- 0 `npm audit` vulnerabilities, no deprecated packages; npm install scripts disabled via `.npmrc`
- No more `eval()` in the webpack loader and in `update_comuni.js`; the update script now checks the download and escapes the data it writes
- Comuni and province data checked against ISTAT (December 2026): up to date
- New offline static site in `site/` (replaces `example/`), published on GitHub Pages; CI, CodeQL v4 and Dependabot

**Version 2.4.0**
- Complete JS migration of the update script with support for `npm run update_comuni`
- Custom Webpack loader for minimizing the final bundle size of the browser distribution
- Performance improvements for memory footprint and execution speed: O(1) comuni lookups and RegExp caching
- Improved code structure, bugfixes in Date objects (timezone UTC issues), and stronger type-checking
- Resolved all npm security vulnerabilities and fully compliant with JS standard style

**Version 2.3.10**
- Security fixes
- Bug fixes
- Added isOmocodia function
- Test code refactoring

**Version 2.3.4**
- Improved search
- Bug fixes

**Version 2.3.0**
- Complete italian comuni list (comuni soppressi, che hanno cambiato provincia) [last update 29/05/2020]
- Python script to update data directly from the ISTAT website


**Version 2.2.5**
- Added more comuni
- Updated gh-pages sites
- Security fix

**Version 2.2.4**
- Fixed lowercase validation issue
- Updated country list
- Security fix


**Version 2.2.1**
- Fixed UTC Date issue
- Minor bug fixed

**Version 2.0.0**
- Added TypeScript support
- Added Object-oriented API
- Improved performance
- Improved error detection
- Backcompatible

## Installation
**Node**
```sh
npm install codice-fiscale-js --save
```
```js
var CodiceFiscale = require('codice-fiscale-js');

```
**Web**
```html
<script src="/dist/codice.fiscale.var.js"></script>
```
AMD, UMD e CommonJS version are available. Check `dist` folder

## Docs
- [Javascript](https://github.com/lucavandro/CodiceFiscaleJS/tree/master/docs/js-oop.md)
- [TypeScript](https://github.com/lucavandro/CodiceFiscaleJS/tree/master/docs/typescript.md)
- [Javascript v1.2.0 deprecated](https://github.com/lucavandro/CodiceFiscaleJS/tree/master/docs/js-static.md)
## Available npm scripts:
- `npm run build`: build the bundle into `dist` directory.
- `npm run test`: launch the tests.
- `npm run lint` / `npm run fix`: check / fix code style (ESLint + neostandard).
- `npm run check`: lint + test + build.
- `npm run update_comuni`: update `src/lista-comuni.js` from ISTAT data.