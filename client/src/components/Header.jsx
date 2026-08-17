import { useState } from 'react'
import { testWhatsApp } from '../api'

export default function Header({ connected }) {
  const [testing, setTesting] = useState(false)
  const [msg, setMsg] = useState('')

  async function handleTest() {
    setTesting(true)
    setMsg('')
    try {
      const res = await testWhatsApp()
      setMsg(res.success ? '✅ Sent! Check WhatsApp.' : `❌ ${res.error}`)
    } catch {
      setMsg('❌ Network error')
    }
    setTesting(false)
    setTimeout(() => setMsg(''), 4000)
  }

  return (
    <header>
      <h1>📊 StockPing</h1>
      <p className="subtitle">
        Real-time Indian stock alerts with WhatsApp notifications
      </p>
      <div className="header-actions">
        <span
          className={`status-badge ${connected ? 'connected' : 'disconnected'}`}
        >
          {connected ? 'Live' : 'Disconnected'}
        </span>
        <button
          className="btn btn-sm btn-outline"
          onClick={handleTest}
          disabled={testing}
        >
          {testing ? '⏳ Sending...' : '📱 Test WhatsApp'}
        </button>
        {msg && <span className="test-msg">{msg}</span>}
      </div>
    </header>
  )
}
