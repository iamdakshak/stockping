const fetch = require('node-fetch')

const YAHOO_BASE = 'https://query1.finance.yahoo.com'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

function getYahooSymbol(symbol, exchange) {
  const clean = symbol.toUpperCase().replace(/\.(NS|BO)$/, '')
  const suffix = exchange === 'BSE' ? '.BO' : '.NS'
  return clean + suffix
}

async function getQuote(symbol, exchange) {
  const yahooSymbol = getYahooSymbol(symbol, exchange)
  try {
    const url = `${YAHOO_BASE}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1m&range=1d`
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()

    if (!data.chart || !data.chart.result || !data.chart.result[0]) {
      return null
    }

    const meta = data.chart.result[0].meta
    const price = meta.regularMarketPrice
    const prevClose = meta.previousClose || meta.chartPreviousClose
    const change = price - prevClose
    const changePercent = prevClose ? (change / prevClose) * 100 : 0

    return {
      symbol: yahooSymbol,
      price,
      previousClose: prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      name: meta.shortName || meta.longName || symbol,
      exchange: meta.exchangeName,
      currency: meta.currency,
      marketState: meta.marketState || 'UNKNOWN',
      timestamp: new Date().toISOString(),
    }
  } catch (err) {
    console.error(`[StockAPI] Error fetching ${yahooSymbol}:`, err.message)
    return null
  }
}

async function searchStock(query) {
  try {
    const url = `${YAHOO_BASE}/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=10&newsCount=0&enableFuzzyQuery=false`
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()

    return (data.quotes || [])
      .filter(
        (q) =>
          q.exchange === 'NSI' ||
          q.exchange === 'BSE' ||
          q.exchDisp === 'NSE' ||
          q.exchDisp === 'BSE',
      )
      .map((q) => ({
        symbol: q.symbol.replace(/\.(NS|BO)$/, ''),
        name: q.shortname || q.longname || q.symbol,
        exchange: q.symbol.endsWith('.BO') ? 'BSE' : 'NSE',
        fullSymbol: q.symbol,
      }))
  } catch (err) {
    console.error('[StockAPI] Search error:', err.message)
    return []
  }
}

module.exports = { getQuote, searchStock, getYahooSymbol }
