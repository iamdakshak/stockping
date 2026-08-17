import AlertCard from './AlertCard'

export default function AlertList({
  title,
  alerts,
  emptyText,
  onToggle,
  onReactivate,
  onDelete,
}) {
  return (
    <section className="card">
      <div className="section-header">
        <h2>{title}</h2>
        <span className="badge">{alerts.length}</span>
      </div>
      <div className="alerts-list">
        {alerts.length === 0 ? (
          <p className="empty-state">{emptyText}</p>
        ) : (
          alerts.map((a) => (
            <AlertCard
              key={a.id}
              alert={a}
              onToggle={onToggle}
              onReactivate={onReactivate}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </section>
  )
}
