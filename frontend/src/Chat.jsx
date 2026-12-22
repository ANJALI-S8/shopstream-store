import { useEffect, useRef, useState } from 'react'
import { api, money } from './api'
import ProductImage from './ProductImage'

export default function Chat({ open }) {
  const [shown, setShown] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState([{ from: 'bot', reply: 'Hi! Tell me what you are looking for, and I can place the order for you too.' }])
  const session = useRef(crypto.randomUUID())
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView() }, [messages, busy, shown])

  const send = async message => {
    if (!message.trim() || busy) return
    setText(''); setBusy(true)
    setMessages(m => [...m, { from: 'you', reply: message }])
    try {
      const data = await api('/assistant/chat', { sessionId: session.current, message })
      setMessages(m => [...m, { from: 'bot', ...data }])
    } catch (e) {
      setMessages(m => [...m, { from: 'bot', reply: `${e.message}. Please use the search box.` }])
    }
    setBusy(false)
  }

  if (!shown) return <button className="chat-toggle" onClick={() => setShown(true)}>Ask the assistant</button>
  return <aside className="chat" aria-label="Shopping assistant">
    <header><b>Shopping assistant</b><button onClick={() => setShown(false)}>Close</button></header>
    <div className="log">
      {messages.map((m, i) => <div key={i} className={'msg ' + m.from}>
        <p>{m.reply}</p>
        {m.suggestedProducts?.map(p =>
          <button key={p.id} className="hit" onClick={() => open(p.id)}>
            <ProductImage p={p} /><span><b>{p.name}</b>{money(p.price)}</span>
          </button>)}
        {m.pendingOrder && <div className="summary">
          {m.pendingOrder.lines.map(l => <p key={l.productId}>{l.quantity} × {l.name} @ {money(l.unitPrice)}</p>)}
          <b>Subtotal {money(m.pendingOrder.subtotal)}</b>
          <p>{m.pendingOrder.customerEmail}</p>
          {i === messages.length - 1 && !busy && <div className="actions">
            <button onClick={() => send('yes')}>Place order</button>
            <button className="secondary" onClick={() => send('no')}>Cancel</button>
          </div>}
        </div>}
      </div>)}
      {busy && <p className="msg bot">Thinking…</p>}
      <div ref={end} />
    </div>
    <form onSubmit={e => { e.preventDefault(); send(text) }}>
      <input value={text} onChange={e => setText(e.target.value)} placeholder="I need a gift for a runner" maxLength={1000} />
      <button disabled={busy}>Send</button>
    </form>
  </aside>
}