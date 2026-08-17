const express = require('express')
const router = express.Router()
const alertStore = require('../store/alertStore')
const stockApi = require('../services/stockApi')
const priceMonitor = require('../services/priceMonitor')
const { sendWhatsApp } = require('../services/whatsapp')

// GET all alerts
router.get('/', (req, res) => {
  res.json(alertStore.getAll())
})

// GET active alerts
router.get('/active', (req, res) => {
  res.json(alertStore.getActive())
})

// POST create alert
router.post('/', (req, res) => {
  const {
    stockSymbol,
    stockName,
    exchange,
    condition,
    triggerPrice,
    message,
    expiry,
  } = req.body
  if (!stockSymbol || triggerPrice == null) {
    return res
      .status(400)
      .json({ error: 'stockSymbol and triggerPrice are required' })
  }
  if (isNaN(parseFloat(triggerPrice)) || parseFloat(triggerPrice) <= 0) {
    return res
      .status(400)
      .json({ error: 'triggerPrice must be a positive number' })
  }
  const validConditions = [
    'crosses_above',
    'crosses_below',
    'above',
    'below',
    'equals',
  ]
  if (condition && !validConditions.includes(condition)) {
    return res
      .status(400)
      .json({
        error: `condition must be one of: ${validConditions.join(', ')}`,
      })
  }
  const alert = alertStore.create({
    stockSymbol,
    stockName,
    exchange,
    condition,
    triggerPrice,
    message,
    expiry,
  })
  res.status(201).json(alert)
})

// PUT update alert
router.put('/:id', (req, res) => {
  const alert = alertStore.update(req.params.id, req.body)
  if (!alert) return res.status(404).json({ error: 'Alert not found' })
  res.json(alert)
})

// DELETE alert
router.delete('/:id', (req, res) => {
  const ok = alertStore.remove(req.params.id)
  if (!ok) return res.status(404).json({ error: 'Alert not found' })
  res.json({ success: true })
})

// POST toggle alert active/inactive
router.post('/:id/toggle', (req, res) => {
  const existing = alertStore.getById(req.params.id)
  if (!existing) return res.status(404).json({ error: 'Alert not found' })
  const alert = alertStore.update(req.params.id, {
    active: !existing.active,
    triggered: false,
  })
  res.json(alert)
})

// GET search stocks
router.get('/search', async (req, res) => {
  const q = req.query.q
  if (!q || q.length < 1) return res.json([])
  const results = await stockApi.searchStock(q)
  res.json(results)
})

// GET stock quote
router.get('/quote/:symbol', async (req, res) => {
  const exchange = req.query.exchange || 'NSE'
  const quote = await stockApi.getQuote(req.params.symbol, exchange)
  if (!quote) return res.status(404).json({ error: 'Could not fetch quote' })
  res.json(quote)
})

// POST test WhatsApp
router.post('/test-whatsapp', async (req, res) => {
  try {
    await sendWhatsApp(
      '🔔 Test message from StockPing!\n\nYour WhatsApp integration is working correctly.',
    )
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// SSE endpoint for real-time updates
router.get('/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  res.write('event: connected\ndata: {}\n\n')
  priceMonitor.addListener(res)
})

module.exports = router
