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

function Card({ p, note, open }) {
  return <div className="card" role="button" tabIndex={0} onClick={() => open(p.id)} onKeyDown={e => e.key === 'Enter' && open(p.id)}>
    <ProductImage p={p} />
    <div className="info">
      <b>{p.name}</b><p>{p.shortDescription}</p>
      <div className="meta"><span className="price">{money(p.price)}</span><Stock n={p.stockLevel} /></div>
      {note && <small>{note}</small>}
    </div>
  </div>
}
export function Catalog({ open, query, setQuery }) {
  const [text, setText] = useState(query)
  const [category, setCategory] = useState('')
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
  const s = useLoad(() => query ? api('/search/semantic', { query, limit: 4 }) : api(`/products?size=100&category=${category}`), [query, category])

  const items = query
    ? (s.data?.results ?? []).map(r => ({
        p: r.product,
        note: `score ${Number(r.score ?? 0).toFixed(2)}`
      }))
    : (s.data?.items ?? []).map(p => ({ p }))

  return <>
    <header className="hero">
      <h2>Find the right thing, just by describing it</h2>
      <p>Try “gift for someone who runs” or “morning coffee ritual”.</p>
    <form className="search" onSubmit={e => { e.preventDefault(); setQuery(text.trim()) }}>
      <input value={text} onChange={e => setText(e.target.value)} placeholder="gift for someone who runs" />
      <button>Search</button>
      {Speech && <button type="button" disabled={listening} onClick={speak}>{listening ? 'Listening…' : '🎤 Speak'}</button>}
    </form>
    </header>
    <div className="row chips">{['', 'ELECTRONICS', 'APPAREL', 'HOME'].map(c =>
      <button key={c} disabled={!query && c === category} onClick={() => { setQuery(''); setText(''); setCategory(c) }}>{c || 'ALL'}</button>)}</div>
    {s.data?.searchMode === 'KEYWORD_FALLBACK' && <p className="badge">Semantic search unavailable, showing keyword matches.</p>}
    <Status {...s} />
    {items?.length === 0 && <p>No products found. Try different words.</p>}
    <div className="grid">{items?.map(i => <Card key={i.p.id} {...i} open={open} />)}</div>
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