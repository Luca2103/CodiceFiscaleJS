/* global CodiceFiscale */
'use strict'

document.addEventListener('DOMContentLoaded', () => {
  const $ = (sel) => document.querySelector(sel)
  const normalizza = (s) => s.trim().toUpperCase().replace(/\s+/g, '')

  /*
   * CALCOLO
   */
  const formCalcola = $('#form-calcola')
  const risultato = $('#risultato')
  const btnCopia = $('#copia')
  const erroreCalcola = $('#errore-calcola')

  CodiceFiscale.utils.birthplaceFields('#provincia', '#comune')
  $('#nascita').max = new Date().toISOString().slice(0, 10)

  const azzeraRisultato = () => {
    risultato.value = ''
    btnCopia.disabled = true
    erroreCalcola.textContent = ''
  }

  formCalcola.addEventListener('submit', (ev) => {
    ev.preventDefault()
    azzeraRisultato()
    formCalcola.classList.add('was-validated')
    if (!formCalcola.checkValidity()) return

    try {
      const cf = new CodiceFiscale({
        name: $('#nome').value.trim(),
        surname: $('#cognome').value.trim(),
        gender: $('#sesso').value,
        birthday: $('#nascita').value,
        birthplace: $('#comune').value
      })
      risultato.value = cf.toString()
      btnCopia.disabled = false
    } catch (err) {
      erroreCalcola.textContent = 'Impossibile calcolare il codice fiscale: ' + err.message
    }
  })

  formCalcola.addEventListener('reset', () => {
    formCalcola.classList.remove('was-validated')
    azzeraRisultato()
    // dopo il reset la provincia torna alla prima: ripopola i comuni
    setTimeout(() => $('#provincia').onchange(), 0)
  })

  btnCopia.addEventListener('click', async () => {
    const testo = risultato.value
    try {
      await navigator.clipboard.writeText(testo)
    } catch {
      // fallback per contesti non sicuri (http non-localhost)
      risultato.select()
      document.execCommand('copy')
    }
    btnCopia.textContent = 'Copiato!'
    setTimeout(() => { btnCopia.textContent = 'Copia' }, 2000)
  })

  /*
   * DECODIFICA
   */
  const formDecodifica = $('#form-decodifica')
  const inputDecodifica = $('#cf-decodifica')
  const esito = $('#esito-decodifica')
  const campo = (nome) => esito.querySelector(`[data-field="${nome}"]`)
  const pad = (n) => String(n).padStart(2, '0')

  formDecodifica.addEventListener('submit', (ev) => {
    ev.preventDefault()
    const cf = normalizza(inputDecodifica.value)
    inputDecodifica.value = cf
    esito.hidden = true

    if (!CodiceFiscale.check(cf)) {
      inputDecodifica.classList.add('is-invalid')
      return
    }
    inputDecodifica.classList.remove('is-invalid')

    const d = CodiceFiscale.computeInverse(cf)
    const luogo = d.birthplace
      ? `${d.birthplace} (${d.birthplaceProvincia === 'EE' ? 'Stato estero' : d.birthplaceProvincia})`
      : 'Non trovato'

    campo('codici').textContent = `${d.surname} / ${d.name}`
    campo('sesso').textContent = d.gender === 'F' ? 'Femmina' : 'Maschio'
    campo('nascita').textContent = `${pad(d.day)}/${pad(d.month)}/${d.year}`
    campo('luogo').textContent = luogo
    campo('omocodia').textContent = CodiceFiscale.isOmocodia(cf) ? 'Sì' : 'No'
    esito.hidden = false
  })

  /*
   * VERIFICA
   */
  const formVerifica = $('#form-verifica')
  const inputVerifica = $('#cf-verifica')

  formVerifica.addEventListener('submit', (ev) => {
    ev.preventDefault()
    const cf = normalizza(inputVerifica.value)
    inputVerifica.value = cf
    const valido = CodiceFiscale.check(cf)
    inputVerifica.classList.toggle('is-valid', valido)
    inputVerifica.classList.toggle('is-invalid', !valido)
  })
})
