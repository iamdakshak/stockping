import { useState, useEffect, useCallback } from 'react'
import Header from './components/Header'
import CreateAlertForm from './components/CreateAlertForm'
import AlertList from './components/AlertList'
import ToastContainer, { useToast } from './components/Toast'
import { useSSE } from './hooks/useSSE'
import { getAlerts, deleteAlert, toggleAlert, reactivateAlert } from './api'
import './App.css'

export default function App() {
  const [alerts, setAlerts] = useState([])
  const [connected, setConnected] = useState(false)
  const { toasts, show: toast } = useToast()

  const loadAlerts = useCallback(async () => {
    const data = await getAlerts()
    if (Array.isArray(data)) setAlerts(data)
  }, [])

  useEffect(() => {
    loadAlerts()
  }, [loadAlerts])

  const handlePriceUpdate = useCallback((data) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === data.id ? { ...a, lastCheckedPrice: data.price } : a,
      ),
    )
  }, [])

  const handleTriggered = useCallback(() => {
    toast('🔔 Alert triggered! Check your WhatsApp.', 'success')
    loadAlerts()
  }, [toast, loadAlerts])

  const handleConnection = useCallback((status) => {
    setConnected(status)
  }, [])

  useSSE(handlePriceUpdate, handleTriggered, handleConnection)

  const now = new Date()
  const active = alerts.filter(
    (a) => a.active && !a.triggered && (!a.expiry || new Date(a.expiry) > now),
  )
  const history = alerts.filter(
    (a) => !a.active || a.triggered || (a.expiry && new Date(a.expiry) < now),
  )

  async function handleDelete(id) {
    if (!window.confirm('Delete this alert?')) return
    await deleteAlert(id)
    toast('Alert deleted', 'info')
    loadAlerts()
  }

  async function handleToggle(id) {
    await toggleAlert(id)
    toast('Alert toggled', 'info')
    loadAlerts()
  }

  async function handleReactivate(id) {
    await reactivateAlert(id)
    toast('Alert reactivated', 'success')
    loadAlerts()
  }

  function handleCreated(alert) {
    toast(`Alert created for ${alert.stockName}`, 'success')
    loadAlerts()
  }

  return (
    <div className="container">
      <Header connected={connected} />
      <CreateAlertForm onCreated={handleCreated} />
      <AlertList
        title="Active Alerts"
        alerts={active}
        emptyText="No active alerts. Create one above!"
        onToggle={handleToggle}
        onReactivate={handleReactivate}
        onDelete={handleDelete}
      />
      <AlertList
        title="History"
        alerts={history}
        emptyText="No triggered alerts yet."
        onToggle={handleToggle}
        onReactivate={handleReactivate}
        onDelete={handleDelete}
      />
      <ToastContainer toasts={toasts} />
    </div>
  )
}
