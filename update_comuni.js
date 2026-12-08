const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')

const ISTAT_DATA_URL = 'https://www.istat.it/storage/codici-unita-amministrative/Elenco-comuni-italiani.csv'
const ISTAT_FILE_NAME = 'Elenco-comuni-italiani.csv'
const ISTAT_FILE_PATH = path.join(__dirname, ISTAT_FILE_NAME)

const COMUNI_FILE_NAME = 'lista-comuni.js'
const COMUNI_FILE_PATH = path.join(__dirname, 'src', COMUNI_FILE_NAME)

const PROVINCE_FILE_NAME = 'lista-province.js'
const PROVINCE_FILE_PATH = path.join(__dirname, 'src', PROVINCE_FILE_NAME)

async function main () {
  console.log('Scarico i dati...')
  try {
    const response = await fetch(ISTAT_DATA_URL)
    if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`)
    const arrayBuffer = await response.arrayBuffer()
    fs.writeFileSync(ISTAT_FILE_PATH, Buffer.from(arrayBuffer))
    console.log('Download completato')
  } catch (e) {
    console.error('Errore durante il download:', e)
    return
  }

  function parseCSV (text) {
    const result = []
    let row = []
    let inQuotes = false
    let value = ''
    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      if (inQuotes) {
        if (char === '"') {
          if (text[i + 1] === '"') {
            value += '"'
            i++
          } else {
            inQuotes = false
          }
        } else {
          value += char
        }
      } else {
        if (char === '"') {
          inQuotes = true
        } else if (char === ';') {
          row.push(value)
          value = ''
        } else if (char === '\n' || char === '\r') {
          if (char === '\r' && text[i + 1] === '\n') i++
          row.push(value)
          result.push(row)
          row = []
          value = ''
        } else {
          value += char
        }
      }
    }
    if (value || row.length > 0) {
      row.push(value)
      result.push(row)
    }
    return result
  }

  console.log('Lettura dei nuovi dati in corso')
  const csvContent = fs.readFileSync(ISTAT_FILE_PATH, 'latin1')
  const parsedCsv = parseCSV(csvContent)

  const headers = parsedCsv[0]
  const codCatastaleIdx = headers.indexOf('Codice Catastale del comune')
  const siglaAutoIdx = headers.indexOf('Sigla automobilistica')
  const denomItaIdx = headers.indexOf('Denominazione in italiano')

  if (codCatastaleIdx === -1 || siglaAutoIdx === -1 || denomItaIdx === -1) {
    console.error('Error: Impossibile trovare le colonne necessarie nel CSV.')
    console.error('Trovate colonne:', headers)
    return
  }

  const nuovaListaComuni = []

  for (let i = 1; i < parsedCsv.length; i++) {
    const cols = parsedCsv[i]
    if (cols.length < Math.max(codCatastaleIdx, siglaAutoIdx, denomItaIdx)) continue

    let cod = cols[codCatastaleIdx]
    let prov = cols[siglaAutoIdx]
    let name = cols[denomItaIdx]

    if (!cod || !name) continue

    // Remove quotes if present
    if (cod.startsWith('"')) cod = cod.slice(1, -1)
    if (prov && prov.startsWith('"')) prov = prov.slice(1, -1)
    if (name.startsWith('"')) name = name.slice(1, -1)

    name = name.toLowerCase()

    // Remove at the end of a word
    name = name.replace(/(à|á)(?=\s|$|-)/g, "a'")
    name = name.replace(/(è|é)(?=\s|$|-)/g, "e'")
    name = name.replace(/(ì|í)(?=\s|$|-)/g, "i'")
    name = name.replace(/(ò|ó)(?=\s|$|-)/g, "o'")
    name = name.replace(/(ù|ú)(?=\s|$|-)/g, "u'")

    // Remove inside a word
    const map = { à: 'a', á: 'a', â: 'a', ê: 'e', è: 'e', é: 'e', ì: 'i', í: 'i', ô: 'o', ò: 'o', ó: 'o', ù: 'u', ú: 'u', ç: 'c' }
    name = name.replace(/[àáâêèéìíôòóùúç]/g, m => map[m] || m)

    name = name.toUpperCase().trim()

    nuovaListaComuni.push([cod, prov, name])
  }

  console.log('Confronto i nuovi dati con quelli presenti')

  // Read current COMUNI (i file dati sono moduli ES: li importiamo invece di usare eval)
  const { COMUNI } = await import(pathToFileURL(COMUNI_FILE_PATH).href)
  const listaComuni = COMUNI.map(c => [...c])

  // For original flag preservation
  const originalFlags = new Map()
  listaComuni.forEach(comune => {
    originalFlags.set(comune[0], comune[3])
    if (comune.length > 3) comune.splice(3, 1)
  })

  // Read current PROVINCE
  const { PROVINCE } = await import(pathToFileURL(PROVINCE_FILE_PATH).href)
  const listaProvince = Object.keys(PROVINCE)

  const nuoveProvince = new Set()
  const nuoviComuni = []

  // Helper to check if array exists
  const stringifiedListaComuni = new Set(listaComuni.map(c => JSON.stringify(c)))

  for (const comune of nuovaListaComuni) {
    if (!stringifiedListaComuni.has(JSON.stringify(comune))) {
      listaComuni.push(comune)
      nuoviComuni.push(comune)
      stringifiedListaComuni.add(JSON.stringify(comune))
    }
    if (!listaProvince.includes(comune[1])) {
      nuoveProvince.add(comune[1])
    }
  }

  const stringifiedNuovaLista = new Set(nuovaListaComuni.map(c => JSON.stringify([c[0], c[1], c[2]])))

  // Re-add flags
  for (const comune of listaComuni) {
    const baseComune = [comune[0], comune[1], comune[2]]

    if (comune[1] === 'EE') {
      // Keep original flag for foreign countries (default to 1 if new)
      comune[3] = originalFlags.has(comune[0]) ? originalFlags.get(comune[0]) : 1
    } else if (stringifiedNuovaLista.has(JSON.stringify(baseComune))) {
      comune[3] = 1
    } else {
      comune[3] = 0
    }
  }

  console.log(`Trovati ${nuoviComuni.length} nuovi comuni`)
  console.log(`Trovate ${nuoveProvince.size} nuove province`)

  if (nuoveProvince.size > 0) {
    const NUOVE_PROVINCE_FILE_NAME = 'nuoveProvince.txt'
    const NUOVE_PROVINCE_FILE_PATH = path.join(__dirname, NUOVE_PROVINCE_FILE_NAME)
    console.log(`Le sigle delle nuove province sono salvate nel file ${NUOVE_PROVINCE_FILE_NAME}`)
    fs.writeFileSync(NUOVE_PROVINCE_FILE_PATH, Array.from(nuoveProvince).join('\n') + '\n')
  }

  // Sorting
  listaComuni.sort((a, b) => {
    // python script sorted by: "\r,\r".join([x[2],x[0],x[1],str(x[3])])
    const strA = [a[2], a[0], a[1], String(a[3])].join('\r,\r')
    const strB = [b[2], b[0], b[1], String(b[3])].join('\r,\r')
    if (strA < strB) return -1
    if (strA > strB) return 1
    return 0
  })

  // Stringhe sempre escapate (i dati arrivano da una fonte esterna) e nello stile richiesto da neostandard:
  // apici singoli, doppi solo se il nome contiene un apostrofo (es. "SANT'ANGELO")
  const quote = s => s.includes("'") ? JSON.stringify(s) : `'${JSON.stringify(s).slice(1, -1).replace(/\\"/g, '"')}'`
  const rows = listaComuni.map(c => {
    const name = c[2].includes(' * ') ? c[2].split(' * ')[0] : c[2]
    return `  [${quote(c[0])}, ${quote(c[1])}, ${quote(name)}, ${Number(c[3])}]`
  })
  fs.writeFileSync(COMUNI_FILE_PATH, `export const COMUNI = [\n${rows.join(',\n')}\n]\n`)

  console.log(`File ${COMUNI_FILE_NAME} aggiornato`)

  // Clean up
  if (fs.existsSync(ISTAT_FILE_PATH)) {
    fs.unlinkSync(ISTAT_FILE_PATH)
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
