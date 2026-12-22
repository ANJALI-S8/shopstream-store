// // import { useState } from 'react'
// // import { Catalog, Detail } from './Catalog'
// // import { Cart, Lookup, OrderView } from './Orders'

// // export default function App() {
// //   const [view, setView] = useState({ name: 'shop' })
// //   const [query, setQuery] = useState('')
// //   const [cart, setCart] = useState([])
// //   const [email, setEmail] = useState('')
// //   const go = (name, data) => setView({ name, data })
// //   const add = p => {
// //     setCart(c => c.some(i => i.id === p.id) ? c.map(i => i.id === p.id ? { ...i, quantity: i.quantity + 1 } : i) : [...c, { id: p.id, name: p.name, price: p.price, quantity: 1 }])
// //     go('cart')
// //   }
// //   return <>
// //     <nav><h1>ShopStream</h1><button onClick={() => go('shop')}>Shop</button><button onClick={() => go('cart')}>Cart ({cart.length})</button><button onClick={() => go('orders')}>My orders</button></nav>
// //     {view.name === 'shop' && <Catalog open={id => go('detail', id)} query={query} setQuery={setQuery} />}
// //     {view.name === 'detail' && <Detail key={view.data} id={view.data} open={id => go('detail', id)} add={add} />}
// //     {view.name === 'cart' && <Cart cart={cart} setCart={setCart} email={email} setEmail={setEmail} done={o => go('done', o)} />}
// //     {view.name === 'done' && <><h2>Order confirmed</h2><OrderView o={view.data} /></>}
// //     {view.name === 'orders' && <Lookup email={email} setEmail={setEmail} />}
// //   </>
// // }
// import { useState } from 'react'
// import { Catalog, Detail } from './Catalog'
// import { Cart, Lookup, OrderView } from './Orders'
// import Chat from './Chat'

// export default function App() {
//   const [view, setView] = useState({ name: 'shop' })
//   const [query, setQuery] = useState('')
//   const [cart, setCart] = useState([])
//   const [email, setEmail] = useState('')
//   const go = (name, data) => setView({ name, data })
//   const add = p => {
//     setCart(c => c.some(i => i.id === p.id) ? c.map(i => i.id === p.id ? { ...i, quantity: i.quantity + 1 } : i) : [...c, { id: p.id, name: p.name, price: p.price, quantity: 1 }])
//     go('cart')
//   }
//   return <>
//     <nav>
//       <h1 onClick={() => go('shop')}>Shop<span>Stream</span></h1>
//       <button className={view.name === 'shop' ? 'on' : ''} onClick={() => go('shop')}>Shop</button>
//       <button className={view.name === 'orders' ? 'on' : ''} onClick={() => go('orders')}>My orders</button>
//       <button className="cart" onClick={() => go('cart')}>Cart ({cart.length})</button>
//     </nav>
//     <main>
//     {view.name === 'shop' && <Catalog open={id => go('detail', id)} query={query} setQuery={setQuery} />}
//     {view.name === 'detail' && <Detail key={view.data} id={view.data} open={id => go('detail', id)} add={add} />}
//     {view.name === 'cart' && <Cart cart={cart} setCart={setCart} email={email} setEmail={setEmail} done={o => go('done', o)} />}
//     {view.name === 'done' && <><h2>Order confirmed</h2><OrderView o={view.data} /></>}
//     {view.name === 'orders' && <Lookup email={email} setEmail={setEmail} />}
//     </main>
//     <Chat open={id => go('detail', id)} />
//   </>
// }

import { useEffect, useState } from 'react'
import { Catalog, Detail } from './Catalog'
import { Cart, Lookup, OrderView } from './Orders'
import Chat from './Chat'

export default function App() {
  const [view, setView] = useState({ name: 'shop' })
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState([])
  const [email, setEmail] = useState('')
  const [toast, setToast] = useState(null)
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => { window.scrollTo(0, 0) }, [view])
  const go = (name, data) => setView({ name, data })
  // stay = true keeps the shopper on the page (used by the product cards)
  const add = (p, stay) => {
    setCart(c => c.some(i => i.id === p.id) ? c.map(i => i.id === p.id ? { ...i, quantity: i.quantity + 1 } : i) : [...c, { id: p.id, name: p.name, price: p.price, quantity: 1 }])
    if (stay) setToast({ name: p.name })
    else go('cart')
  }
  return <>
    <nav>
      <h1 onClick={() => go('shop')}>Shop<span>Stream</span></h1>
      <button className={view.name === 'shop' ? 'on' : ''} onClick={() => go('shop')}>Shop</button>
      <button className={view.name === 'orders' ? 'on' : ''} onClick={() => go('orders')}>My orders</button>
      <button className="cart" onClick={() => go('cart')}>🛒 Cart<b className="count">{cart.reduce((n, i) => n + i.quantity, 0)}</b></button>
    </nav>
    <main>
    {view.name === 'detail' && <button type="button" className="back" onClick={() => go('shop')}>← Back to shop</button>}
    {view.name === 'shop' && <Catalog open={id => go('detail', id)} query={query} setQuery={setQuery} add={add} />}
    {view.name === 'detail' && <Detail key={view.data} id={view.data} open={id => go('detail', id)} add={add} />}
    {view.name === 'cart' && <Cart cart={cart} setCart={setCart} email={email} setEmail={setEmail} done={o => go('done', o)} />}
    {view.name === 'done' && <><h2>Order confirmed</h2><OrderView o={view.data} /></>}
    {view.name === 'orders' && <Lookup email={email} setEmail={setEmail} />}
    </main>
    {toast && view.name === 'shop' && <div className="toast" role="status">
      ✓ {toast.name} added <button type="button" onClick={() => go('cart')}>View cart</button>
    </div>}
    <Chat open={id => go('detail', id)} />
  </>
}