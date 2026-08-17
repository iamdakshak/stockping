const fs = require('fs')
const path = require('path')
const { v4: uuidv4 } = require('uuid')

const DATA_DIR = path.join(__dirname, '../../data')
const ALERTS_FILE = path.join(DATA_DIR, 'alerts.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function loadAlerts() {
  ensureDataDir()
  if (!fs.existsSync(ALERTS_FILE)) {
    return []
  }
  const data = fs.readFileSync(ALERTS_FILE, 'utf-8')
  return JSON.parse(data)
}

function saveAlerts(alerts) {
  ensureDataDir()
  fs.writeFileSync(ALERTS_FILE, JSON.stringify(alerts, null, 2))
}

function getAll() {
  return loadAlerts()
}

function getActive() {
  const now = new Date()
  return loadAlerts().filter((a) => {
    if (!a.active) return false
    if (a.expiry && new Date(a.expiry) < now) return false
    return true
  })
}

function getById(id) {
  return loadAlerts().find((a) => a.id === id) || null
}

function create(alertData) {
  const alerts = loadAlerts()
  const alert = {
    id: uuidv4(),
    stockSymbol: alertData.stockSymbol,
    stockName: alertData.stockName || alertData.stockSymbol,
    exchange: alertData.exchange || 'NSE',
    condition: alertData.condition || 'crosses_above',
    triggerPrice: parseFloat(alertData.triggerPrice),
    message: alertData.message || '',
    expiry: alertData.expiry || null,
    active: true,
    triggered: false,
    triggeredAt: null,
    lastCheckedPrice: null,
    previousPrice: null,
    createdAt: new Date().toISOString(),
  }
  alerts.push(alert)
  saveAlerts(alerts)
  return alert
}

function update(id, updates) {
  const alerts = loadAlerts()
  const idx = alerts.findIndex((a) => a.id === id)
  if (idx === -1) return null
  alerts[idx] = { ...alerts[idx], ...updates }
  saveAlerts(alerts)
  return alerts[idx]
}

function remove(id) {
  const alerts = loadAlerts()
  const idx = alerts.findIndex((a) => a.id === id)
  if (idx === -1) return false
  alerts.splice(idx, 1)
  saveAlerts(alerts)
  return true
}

function markTriggered(id, price) {
  return update(id, {
    triggered: true,
    triggeredAt: new Date().toISOString(),
    lastCheckedPrice: price,
    active: false,
  })
}

function updatePrice(id, price, previousPrice) {
  return update(id, { lastCheckedPrice: price, previousPrice })
}

module.exports = {
  getAll,
  getActive,
  getById,
  create,
  update,
  remove,
  markTriggered,
  updatePrice,
}
