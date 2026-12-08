// Copia di compatibilità: dist/codice-fiscale-var.js è un alias storico di dist/codice.fiscale.var.js
const fs = require('fs')
fs.copyFileSync('./dist/codice.fiscale.var.js', './dist/codice-fiscale-var.js')
