import { useState } from 'react'
import StockSearch from './StockSearch'
import { createAlert } from '../api'

const CONDITIONS = [
  { value: 'crosses_above', label: 'Crosses Above ↑' },
  { value: 'crosses_below', label: 'Crosses Below ↓' },
  { value: 'above', label: 'Price Above ≥' },
  { value: 'below', label: 'Price Below ≤' },
  { value: 'equals', label: 'Price Equals ≈' },
]

export default function CreateAlertForm({ onCreated }) {
  const [stock, setStock] = useState(null)
  const [condition, setCondition] = useState('crosses_above')
  const [triggerPrice, setTriggerPrice] = useState('')
  const [message, setMessage] = useState('')
  const [expiry, setExpiry] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!stock) {
      setError('Please select a stock from search results')
      return
    }
    if (!triggerPrice || parseFloat(triggerPrice) <= 0) {
      setError('Enter a valid trigger price')
      return
    }
    setSubmitting(true)
    const res = await createAlert({
      stockSymbol: stock.symbol,
      stockName: stock.name,
      exchange: stock.exchange,
      condition,
      triggerPrice: parseFloat(triggerPrice),
      message,
      expiry: expiry ? new Date(expiry).toISOString() : null,
    })
    setSubmitting(false)
    if (res.error) {
      setError(res.error)
      return
    }
    setStock(null)
    setCondition('crosses_above')
    setTriggerPrice('')
    setMessage('')
    setExpiry('')
    onCreated(res)
  }

  return (
    <section className="card">
      <h2>Create New Alert</h2>
      <form onSubmit={handleSubmit}>
        <StockSearch onSelect={setStock} />

        <div className="form-row">
          <div className="form-group">
            <label>Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Trigger Price (₹)</label>
            <input
              type="number"
              step="0.05"
              min="0.01"
              value={triggerPrice}
              onChange={(e) => setTriggerPrice(e.target.value)}
              placeholder="Enter target price"
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group flex-2">
            <label>Alert Message (optional)</label>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Custom message to include in WhatsApp alert"
            />
          </div>
          <div className="form-group">
            <label>Expiry (optional)</label>
            <input
              type="datetime-local"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? '⏳ Creating...' : '🔔 Create Alert'}
        </button>
      </form>
    </section>
  )
}
