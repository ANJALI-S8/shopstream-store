import { useRef, useState } from 'react'
import { api, money } from './api'

export const OrderView = ({ o }) => <div className="card">
  <h3>{o.orderNumber} · {o.status}</h3><p>{o.customerEmail} · {new Date(o.createdAt).toLocaleString()} · ID {o.id}</p>
  {o.lines.map(l => <p key={l.productId}>{l.quantity} × {l.productName} @ {money(l.unitPrice)}</p>)}
  <b>Subtotal {money(o.subtotal)}</b>
</div>

export function Cart({ cart, setCart, email, setEmail, done }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef(null)
  const signature = JSON.stringify([email, cart.map(i => [i.id, i.quantity])])
  if (!cart.length) return <p>Your cart is empty.</p>
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('')
    if (key.current?.signature !== signature) key.current = { signature, id: crypto.randomUUID() }
    try {
      const order = await api('/orders', { customerEmail: email, lines: cart.map(i => ({ productId: i.id, quantity: i.quantity })) }, { 'Idempotency-Key': key.current.id })
      setCart([]); done(order)
    } catch (err) { setError(err.message); setBusy(false) }
  }
  return <form onSubmit={submit}>
    <h2>Checkout</h2>
    {cart.map(i => <div className="row" key={i.id}>{i.name} · {money(i.price)}
      <input type="number" min="1" max="999" required value={i.quantity} disabled={busy}
        onChange={e => setCart(cart.map(x => x.id === i.id ? { ...x, quantity: Number(e.target.value) } : x))} />
      <button type="button" disabled={busy} onClick={() => setCart(cart.filter(x => x.id !== i.id))}>Remove</button></div>)}
    <div className="row"><input type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <button disabled={busy}>{busy ? 'Placing…' : 'Place order'}</button></div>
    {error && <p className="error">{error}</p>}
  </form>
}
export function Lookup({ email, setEmail }) {
  const [ref, setRef] = useState('')
  const [state, setState] = useState({})
  const load = async e => {
    e.preventDefault(); setState({ loading: true })
    const q = encodeURIComponent(email)
    try { setState({ orders: ref ? [await api(`/orders/${encodeURIComponent(ref.trim())}?email=${q}`)] : await api(`/orders?customerEmail=${q}`) }) }
    catch (err) { setState({ error: err.message }) }
  }
  return <>
    <form className="row" onSubmit={load}>
      <input type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input placeholder="Order ID or number (blank = all)" value={ref} onChange={e => setRef(e.target.value)} />
      <button>Find orders</button>
    </form>
    {state.loading && <p>Loading…</p>}{state.error && <p className="error">{state.error}</p>}
    {state.orders?.length === 0 && <p>No orders yet.</p>}
    {state.orders?.map(o => <OrderView key={o.id} o={o} />)}
  </>
}
