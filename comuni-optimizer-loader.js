// Loader webpack: sostituisce src/lista-comuni.js con una stringa compatta
// (molto più piccola nel bundle) che viene riconvertita in array a runtime.
const { pathToFileURL } = require('url')

module.exports = function () {
  const callback = this.async()

  // Il file dati è un modulo ES: lo importiamo invece di valutarne il testo con eval()
  import(pathToFileURL(this.resourcePath).href)
    .then(({ COMUNI }) => {
      const delimitedStr = COMUNI.map(c => c.join('|')).join(';')
      callback(null, `
const rawData = ${JSON.stringify(delimitedStr)};
export const COMUNI = rawData.split(';').map(row => {
  const parts = row.split('|');
  return [parts[0], parts[1], parts[2], parseInt(parts[3], 10)];
});
`)
    })
    .catch(callback)
}
