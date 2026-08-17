const express = require('express')
const path = require('path')
const config = require('./src/config')
const alertRoutes = require('./src/routes/alerts')
const priceMonitor = require('./src/services/priceMonitor')

const app = express()

app.use(express.json())

// Serve React build output
const publicDir = path.join(__dirname, 'public')
app.use(express.static(publicDir))

app.use('/api/alerts', alertRoutes)

// SPA fallback — serve index.html for any non-API route
app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'))
})

const port = config.port
app.listen(port, () => {
  console.log(`\n🚀 StockPing running at http://localhost:${port}`)
  console.log(`📊 Price check interval: ${config.priceCheckInterval / 1000}s`)
  console.log(`📱 WhatsApp provider: ${config.whatsapp.provider}\n`)
  priceMonitor.start()
})
