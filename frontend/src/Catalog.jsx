// import { useState } from 'react'
// import { api, useLoad, Status, money } from './api'

// function Card({ p, note, open }) {
//   return <div className="card" onClick={() => open(p.id)}>
//     <b>{p.name}</b><p>{p.shortDescription}</p><p>{money(p.price)} · {p.stockLevel ? `${p.stockLevel} in stock` : 'Out of stock'}</p>
//     {note && <small>{note}</small>}
//   </div>
// }
// export function Catalog({ open, query, setQuery }) {
//   const [text, setText] = useState(query)
//   const [category, setCategory] = useState('')
//   const s = useLoad(() => query ? api('/search/semantic', { query, limit: 8 }) : api(`/products?size=100&category=${category}`), [query, category])

//   const items = query
//     ? (s.data?.results ?? []).map(r => ({
//         p: r.product,
//         note: `score ${Number(r.score ?? 0).toFixed(2)}`
//       }))
//     : (s.data?.items ?? []).map(p => ({ p }))

//   return <>
//     <form className="row" onSubmit={e => { e.preventDefault(); setQuery(text.trim()) }}>
//       <input value={text} onChange={e => setText(e.target.value)} placeholder="gift for someone who runs" />
//       <button>Search</button>
//     </form>
//     <div className="row">{['', 'ELECTRONICS', 'APPAREL', 'HOME'].map(c =>
//       <button key={c} disabled={!query && c === category} onClick={() => { setQuery(''); setText(''); setCategory(c) }}>{c || 'ALL'}</button>)}</div>
//     {s.data?.searchMode === 'KEYWORD_FALLBACK' && <p className="badge">Semantic search unavailable, showing keyword matches.</p>}
//     <Status {...s} />
//     {items?.length === 0 && <p>No products found. Try different words.</p>}
//     <div className="grid">{items?.map(i => <Card key={i.p.id} {...i} open={open} />)}</div>
//   </>
// }
// function Strip({ id, type, open }) {
//   const s = useLoad(() => api(`/products/${id}/related?type=${type}`), [id])
//   return <><h3>{type === 'SIMILAR' ? 'Similar items' : 'Goes well with this'}</h3><Status {...s} />
//     {s.data?.length === 0 && <p>Nothing related yet.</p>}
//     <div className="grid">{s.data?.map(r => <Card key={r.product.id} p={r.product} note={r.reason} open={open} />)}</div></>
// }
// export function Detail({ id, open, add }) {
//   const s = useLoad(() => api('/products/' + id), [id])
//   const p = s.data
//   if (!p) return <Status {...s} />
//   return <>
//     <h2>{p.name}</h2><p>{p.description}</p>
//     <p>{money(p.price)} · {p.stockLevel ? `${p.stockLevel} in stock` : 'Out of stock'}</p>
//     <button disabled={p.status !== 'ACTIVE'} onClick={() => add(p)}>Add to order</button>
//     <Strip id={id} type="COMPLEMENT" open={open} /><Strip id={id} type="SIMILAR" open={open} />
//   </>
// }
import { useState } from 'react'
import { api, useLoad, Status, money } from './api'
import ProductImage from './ProductImage'

const Stock = ({ n }) => <span className={'stock' + (n === 0 ? ' out' : n < 5 ? ' low' : '')}>{n === 0 ? 'Out of stock' : n < 5 ? `Only ${n} left` : `${n} in stock`}</span>

function Card({ p, note, open, add }) {
  return <div className="card" role="button" tabIndex={0} onClick={() => open(p.id)} onKeyDown={e => e.target === e.currentTarget && e.key === 'Enter' && open(p.id)}>
    <ProductImage p={p} />
    <div className="info">
      <b>{p.name}</b><p>{p.shortDescription}</p>
      <div className="meta"><span className="price">{money(p.price)}</span><Stock n={p.stockLevel} /></div>
      {add && <button type="button" className="add" disabled={p.status !== 'ACTIVE' || p.stockLevel === 0}
        onClick={e => { e.stopPropagation(); add(p, true) }}>{p.stockLevel === 0 ? 'Sold out' : '🛒 Add to cart'}</button>}
      {note && <small>{note}</small>}
    </div>
  </div>
}
export function Catalog({ open, query, setQuery, add }) {
  const [text, setText] = useState(query)
  const [category, setCategory] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [inStock, setInStock] = useState(false)
  const [sort, setSort] = useState('')
  const [list, setList] = useState(false)
  const [page, setPage] = useState(1)
  const [listening, setListening] = useState(false)
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  const speak = () => {
    const rec = new Speech()
    rec.lang = 'en-IN'
    rec.onresult = e => {
      const said = e.results[0][0].transcript.replace(/[.?!]+$/, '')
      setText(said); setQuery(said)
    }
    rec.onend = () => setListening(false)
    setListening(true); rec.start()
  }
  const s = useLoad(() => query ? api('/search/semantic', { query, limit: 4 }) : api('/products?size=100'), [query])

  const items = query
    ? (s.data?.results ?? []).map(r => ({ p: r.product, note: `score ${Number(r.score ?? 0).toFixed(2)}` }))
    : (s.data?.items ?? []).map(p => ({ p }))

  // Sidebar filters work on both the full catalog and search results.
  const visible = items.filter(({ p }) =>
    (!category || p.category === category) &&
    (!maxPrice || p.price <= Number(maxPrice)) &&
    (!inStock || p.stockLevel > 0))
  if (sort) visible.sort((a, b) => sort === 'low' ? a.p.price - b.p.price
    : sort === 'high' ? b.p.price - a.p.price
    : a.p.name.localeCompare(b.p.name))
  const pages = Math.max(1, Math.ceil(visible.length / 8))
  const current = Math.min(page, pages)
  const shown = visible.slice((current - 1) * 8, current * 8)
  const count = c => items.filter(i => !c || i.p.category === c).length
  const clear = () => { setCategory(''); setMaxPrice(''); setInStock(false); setSort('') }

  const categories = [['', '▦', 'All products'], ['ELECTRONICS', '💻', 'Electronics'], ['APPAREL', '👕', 'Apparel'], ['HOME', '🏠', 'Home']]

  return <>
    <div className="head">
      <div><h2>Shop</h2><p>Find the right thing, just by describing it</p></div>
      <form className="search" onSubmit={e => { e.preventDefault(); setPage(1); setQuery(text.trim()) }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Try “gift for someone who runs”" />
        <button>Search</button>
        {Speech && <button type="button" className="mic" disabled={listening} onClick={speak} aria-label="Search by voice">{listening ? '…' : '🎤'}</button>}
      </form>
    </div>
    <div className="ideas">
      <span>Try:</span>
      {['wireless listening for commuting', 'gift for someone who runs', 'morning coffee ritual', 'gift under $40'].map(q =>
        <button type="button" key={q} onClick={() => { clear(); setPage(1); setText(q); setQuery(q) }}>{q}</button>)}
    </div>
    <div className="shop">
      <aside className="filters" aria-label="Filters">
        <h4>Categories</h4>
        {categories.map(([c, icon, label]) =>
          <button type="button" key={c} className={'cat' + (category === c ? ' on' : '')} onClick={() => { setCategory(c); setPage(1) }}>
            <i>{icon}</i>{label}<span>{count(c)}</span>
          </button>)}
        <h4>Filter by price</h4>
        <input type="range" min="10" max="100" step="5" value={maxPrice || 100} aria-label="Maximum price"
          onChange={e => { setMaxPrice(e.target.value === '100' ? '' : e.target.value); setPage(1) }} />
        <div className="range"><span>$0</span><span>{maxPrice ? `$${maxPrice}` : 'Any'}</span></div>
        <h4>Availability</h4>
        <label><input type="checkbox" checked={inStock} onChange={e => { setInStock(e.target.checked); setPage(1) }} />In stock only</label>
        <button type="button" className="clear" onClick={() => { clear(); setPage(1) }}>Clear filters</button>
      </aside>
      <div>
        <div className="toolbar">
          <span>{query ? <>Results for <b>“{query}”</b></> : 'All items'}</span>
          {query && <button type="button" className="clear" onClick={() => { setText(''); setQuery(''); setPage(1) }}>Clear search</button>}
          <select value={sort} onChange={e => { setSort(e.target.value); setPage(1) }} aria-label="Sort by">
            <option value="">{query ? 'Sort: Relevance' : 'Sort: Featured'}</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
          <button type="button" className={'view' + (list ? '' : ' on')} onClick={() => setList(false)} aria-label="Grid view">▦</button>
          <button type="button" className={'view' + (list ? ' on' : '')} onClick={() => setList(true)} aria-label="List view">☰</button>
        </div>
        {s.data?.searchMode === 'KEYWORD_FALLBACK' && <p className="badge">Semantic search unavailable. Showing keyword matches.</p>}
        {s.loading ? <div className="grid" aria-label="Loading">{[1, 2, 3, 4].map(n => <div key={n} className="skeleton" />)}</div> : <Status {...s} />}
        {s.data && !visible.length && <p>No products match. Try clearing a filter.</p>}
        <div className={'grid' + (list ? ' list' : '')}>{shown.map(i => <Card key={i.p.id} {...i} open={open} add={add} />)}</div>
        {visible.length > 0 && <div className="pager">
          <span>Showing {(current - 1) * 8 + 1}–{(current - 1) * 8 + shown.length} of {visible.length} products</span>
          {pages > 1 && Array.from({ length: pages }, (_, n) =>
            <button type="button" key={n} className={'view' + (current === n + 1 ? ' on' : '')} onClick={() => setPage(n + 1)}>{n + 1}</button>)}
        </div>}
      </div>
    </div>
  </>
}
function Strip({ id, type, open }) {
  const s = useLoad(() => api(`/products/${id}/related?type=${type}`), [id])
  return <><h3>{type === 'SIMILAR' ? 'Similar items' : 'Goes well with this'}</h3><Status {...s} />
    {s.data?.length === 0 && <p>Nothing related yet.</p>}
    <div className="grid">{s.data?.map(r => <Card key={r.product.id} p={r.product} note={r.reason} open={open} />)}</div></>
}
export function Detail({ id, open, add }) {
  const s = useLoad(() => api('/products/' + id), [id])
  const p = s.data
  if (!p) return <Status {...s} />
  return <>
    <section className="detail">
      <ProductImage p={p} />
      <div>
        <h2>{p.name}</h2><p>{p.description}</p>
        <div className="meta"><span className="price big">{money(p.price)}</span><Stock n={p.stockLevel} /></div>
        <button className="cta" disabled={p.status !== 'ACTIVE'} onClick={() => add(p)}>Add to order</button>
      </div>
    </section>
    <Strip id={id} type="COMPLEMENT" open={open} /><Strip id={id} type="SIMILAR" open={open} />
  </>
}