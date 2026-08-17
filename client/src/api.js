const API_BASE = '/api/alerts'

export async function api(path, opts = {}) {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  return res.json()
}

export function getAlerts() {
  return api('')
}

export function createAlert(data) {
  return api('', { method: 'POST', body: JSON.stringify(data) })
}

export function deleteAlert(id) {
  return api(`/${id}`, { method: 'DELETE' })
}

export function toggleAlert(id) {
  return api(`/${id}/toggle`, { method: 'POST' })
}

export function reactivateAlert(id) {
  return api(`/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ active: true, triggered: false, triggeredAt: null }),
  })
}

export function searchStocks(q) {
  return api(`/search?q=${encodeURIComponent(q)}`)
}

export function getQuote(symbol, exchange) {
  return api(`/quote/${encodeURIComponent(symbol)}?exchange=${exchange}`)
}

export function testWhatsApp() {
  return api('/test-whatsapp', { method: 'POST' })
}
