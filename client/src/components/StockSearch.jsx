import { useState, useRef, useEffect } from 'react'
import { searchStocks, getQuote } from '../api'

export default function StockSearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [price, setPrice] = useState(null)
  const timerRef = useRef(null)
  const wrapperRef = useRef(null)

  useEffect(() => {
    function handleClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleInput(e) {
    const val = e.target.value
    setQuery(val)
    setSelected(null)
    setPrice(null)
    onSelect(null)
    clearTimeout(timerRef.current)
    if (val.trim().length < 2) {
      setOpen(false)
      return
    }
    setLoading(true)
    timerRef.current = setTimeout(async () => {
      const res = await searchStocks(val.trim())
      setResults(res)
      setOpen(true)
      setLoading(false)
    }, 400)
  }

  async function handleSelect(stock) {
    setSelected(stock)
    setQuery(`${stock.symbol} — ${stock.name}`)
    setOpen(false)
    onSelect(stock)
    setPrice('...')
    const q = await getQuote(stock.symbol, stock.exchange)
    if (q?.price) {
      setPrice(`₹${q.price.toFixed(2)}`)
    } else {
      setPrice('N/A')
    }
  }

  return (
    <div className="form-row">
      <div className="form-group search-group" ref={wrapperRef}>
        <label>Stock Symbol</label>
        <input
          type="text"
          value={query}
          onChange={handleInput}
          placeholder="Search stock (e.g., RELIANCE, TCS, INFY)"
          autoComplete="off"
        />
        {open && (
          <div className="search-results">
            {loading && <div className="search-item muted">Searching...</div>}
            {!loading && results.length === 0 && (
              <div className="search-item muted">No results found</div>
            )}
            {results.map((r) => (
              <div
                key={r.fullSymbol}
                className="search-item"
                onClick={() => handleSelect(r)}
              >
                <span className="symbol">{r.symbol}</span>
                <span className="exchange-tag">{r.exchange}</span>
                <br />
                <span className="name">{r.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="form-group">
        <label>Current Price</label>
        <input
          type="text"
          readOnly
          value={price || '--'}
          className={`price-display ${price && price !== '...' && price !== 'N/A' ? 'active' : ''}`}
        />
      </div>
    </div>
  )
}
