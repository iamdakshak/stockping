import { useEffect, useRef, useCallback } from 'react'

export function useSSE(onPriceUpdate, onAlertTriggered, onConnectionChange) {
  const esRef = useRef(null)

  const connect = useCallback(() => {
    if (esRef.current) esRef.current.close()

    const es = new EventSource('/api/alerts/events')
    esRef.current = es

    es.addEventListener('connected', () => {
      onConnectionChange?.(true)
    })

    es.addEventListener('price-update', (e) => {
      onPriceUpdate?.(JSON.parse(e.data))
    })

    es.addEventListener('alert-triggered', (e) => {
      onAlertTriggered?.(JSON.parse(e.data))
    })

    es.onerror = () => {
      onConnectionChange?.(false)
    }
  }, [onPriceUpdate, onAlertTriggered, onConnectionChange])

  useEffect(() => {
    connect()
    return () => {
      if (esRef.current) esRef.current.close()
    }
  }, [connect])
}
