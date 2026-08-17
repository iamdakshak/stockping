const alertStore = require('../store/alertStore')
const stockApi = require('./stockApi')
const { sendWhatsApp } = require('./whatsapp')
const config = require('../config')

let intervalId = null
let checking = false

// Event listeners for real-time UI updates via SSE
const listeners = new Set()

function addListener(res) {
  listeners.add(res)
  res.on('close', () => listeners.delete(res))
}

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const res of listeners) {
    res.write(msg)
  }
}

function checkCondition(alert, currentPrice) {
  const prev = alert.previousPrice
  const target = alert.triggerPrice

  switch (alert.condition) {
    case 'crosses_above':
      return prev != null && prev < target && currentPrice >= target
    case 'crosses_below':
      return prev != null && prev > target && currentPrice <= target
    case 'above':
      return currentPrice >= target
    case 'below':
      return currentPrice <= target
    case 'equals':
      return Math.abs(currentPrice - target) < 0.05
    default:
      return false
  }
}

function formatMessage(alert, price) {
  const arrow = price >= (alert.previousPrice || price) ? '📈' : '📉'
  const condText =
    {
      crosses_above: 'crossed above',
      crosses_below: 'crossed below',
      above: 'is above',
      below: 'is below',
      equals: 'reached',
    }[alert.condition] || 'hit'

  let msg = `${arrow} *Stock Alert Triggered!*\n\n`
  msg += `📊 *${alert.stockName}* (${alert.stockSymbol}.${alert.exchange})\n`
  msg += `💰 Current Price: ₹${price.toFixed(2)}\n`
  msg += `🎯 Target: ₹${alert.triggerPrice.toFixed(2)} (${condText})\n`
  if (alert.message) {
    msg += `\n📝 ${alert.message}\n`
  }
  msg += `\n🕐 ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`
  return msg
}

async function checkAlerts() {
  if (checking) return
  checking = true

  try {
    const activeAlerts = alertStore.getActive()
    if (activeAlerts.length === 0) {
      checking = false
      return
    }

    // Group alerts by symbol+exchange to minimize API calls
    const symbolMap = {}
    for (const alert of activeAlerts) {
      const key = `${alert.stockSymbol}:${alert.exchange}`
      if (!symbolMap[key]) symbolMap[key] = []
      symbolMap[key].push(alert)
    }

    for (const [key, alerts] of Object.entries(symbolMap)) {
      const [symbol, exchange] = key.split(':')
      const quote = await stockApi.getQuote(symbol, exchange)

      if (!quote || quote.price == null) {
        console.log(`[Monitor] Could not fetch price for ${key}`)
        continue
      }

      for (const alert of alerts) {
        const currentPrice = quote.price
        const triggered = checkCondition(alert, currentPrice)

        if (triggered) {
          console.log(
            `[Monitor] Alert triggered: ${alert.stockName} @ ₹${currentPrice}`,
          )
          const message = formatMessage(alert, currentPrice)

          try {
            await sendWhatsApp(message)
            console.log(`[Monitor] WhatsApp sent for ${alert.stockName}`)
          } catch (err) {
            console.error(
              `[Monitor] WhatsApp failed for ${alert.stockName}:`,
              err.message,
            )
          }

          alertStore.markTriggered(alert.id, currentPrice)
          broadcast('alert-triggered', {
            id: alert.id,
            price: currentPrice,
            triggeredAt: new Date().toISOString(),
          })
        } else {
          alertStore.updatePrice(alert.id, currentPrice, alert.lastCheckedPrice)
          broadcast('price-update', {
            id: alert.id,
            price: currentPrice,
            name: quote.name,
            change: quote.change,
            changePercent: quote.changePercent,
          })
        }
      }
    }
  } catch (err) {
    console.error('[Monitor] Error checking alerts:', err.message)
  } finally {
    checking = false
  }
}

function start() {
  if (intervalId) return
  console.log(
    `[Monitor] Starting price monitor (interval: ${config.priceCheckInterval / 1000}s)`,
  )
  checkAlerts() // Run immediately
  intervalId = setInterval(checkAlerts, config.priceCheckInterval)
}

function stop() {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
    console.log('[Monitor] Stopped price monitor')
  }
}

module.exports = { start, stop, addListener, checkAlerts }
