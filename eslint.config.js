const { globalIgnores } = require('eslint/config')
const neostandard = require('neostandard')

module.exports = [
  // File generati: esclusi del tutto (le "ignores" di neostandard valgono solo per le sue regole)
  globalIgnores(['dist/', 'coverage/']),
  ...neostandard({ env: ['jest'] })
]
