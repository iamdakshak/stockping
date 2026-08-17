const CONDITION_LABELS = {
  crosses_above: 'Crosses Above',
  crosses_below: 'Crosses Below',
  above: 'Above',
  below: 'Below',
  equals: 'Equals',
}

const CONDITION_ICONS = {
  crosses_above: '📈',
  crosses_below: '📉',
  above: '⬆️',
  below: '⬇️',
  equals: '🎯',
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
}

export default function AlertCard({ alert, onToggle, onReactivate, onDelete }) {
  const isActive =
    alert.active &&
    !alert.triggered &&
    (!alert.expiry || new Date(alert.expiry) > new Date())
  const isTriggered = alert.triggered
  const isExpired =
    alert.expiry && new Date(alert.expiry) < new Date() && !alert.triggered
  const priceClass =
    alert.lastCheckedPrice >= alert.triggerPrice ? 'up' : 'down'

  let statusClass = ''
  if (isTriggered) statusClass = 'triggered'
  if (isExpired) statusClass = 'expired'

  return (
    <div className={`alert-item ${statusClass}`}>
      <div className="alert-icon">
        {isTriggered ? '✅' : CONDITION_ICONS[alert.condition] || '🔔'}
      </div>

      <div className="alert-info">
        <div className="alert-stock">
          {alert.stockName || alert.stockSymbol}
          <span className="exchange">
            {alert.stockSymbol}.{alert.exchange}
          </span>
        </div>
        <div className="alert-condition">
          {CONDITION_LABELS[alert.condition] || alert.condition}{' '}
          <span className="price-target">₹{alert.triggerPrice.toFixed(2)}</span>
        </div>
        {alert.message && (
          <div className="alert-message">📝 {alert.message}</div>
        )}
        {alert.expiry && (
          <div className="alert-expiry">
            ⏰ Expires: {formatDate(alert.expiry)}
          </div>
        )}
        {isTriggered && (
          <div className="alert-triggered-info">
            ✅ Triggered at ₹{alert.lastCheckedPrice?.toFixed(2) || '--'} on{' '}
            {formatDate(alert.triggeredAt)}
          </div>
        )}
      </div>

      <div className="alert-price-col">
        {alert.lastCheckedPrice ? (
          <div className={`alert-current-price ${priceClass}`}>
            ₹{alert.lastCheckedPrice.toFixed(2)}
          </div>
        ) : (
          <div className="alert-current-price">--</div>
        )}
      </div>

      <div className="alert-actions">
        {!isTriggered && (
          <button
            className="btn-icon"
            onClick={() => onToggle(alert.id)}
            title={isActive ? 'Pause' : 'Resume'}
          >
            {isActive ? '⏸️' : '▶️'}
          </button>
        )}
        {isTriggered && (
          <button
            className="btn-icon"
            onClick={() => onReactivate(alert.id)}
            title="Reactivate"
          >
            🔄
          </button>
        )}
        <button
          className="btn-icon"
          onClick={() => onDelete(alert.id)}
          title="Delete"
        >
          🗑️
        </button>
      </div>
    </div>
  )
}
