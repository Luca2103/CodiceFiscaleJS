const path = require('path')

function createConfig (target) {
  return {
    mode: 'production',
    entry: {
      'codice.fiscale': './src/codice-fiscale.js'
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: `codice.fiscale.${target}.js`,
      library: {
        name: 'CodiceFiscale',
        type: target
      }
    },
    module: {
      rules: [
        {
          test: /lista-comuni\.js$/,
          enforce: 'pre',
          use: [{ loader: path.resolve(__dirname, 'comuni-optimizer-loader.js') }]
        },
        {
          test: /\.js$/,
          exclude: /node_modules/,
          use: { loader: 'babel-loader' }
        }
      ]
    },
    optimization: {
      minimize: true
    },
    // Il bundle contiene l'intera lista dei comuni: la dimensione è attesa
    performance: {
      hints: false
    }
  }
}

module.exports = ['var', 'commonjs2', 'umd', 'amd'].map(createConfig)
