import { createElement, useEffect, useState } from 'react'
export async function api(path, body, headers) {
  const res = await fetch('/api' + path, body && { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.detail || `Request failed (${res.status})`)
  return data
}
export function useLoad(fn, deps) {
  const [state, set] = useState({ loading: true })
  useEffect(() => {
    let live = true
    set({ loading: true })
    fn().then(data => live && set({ data }), e => live && set({ error: e.message }))
    return () => { live = false }
  }, deps)
  return state
}
export const Status = ({ loading, error }) =>
  loading
    ? createElement('p', null, 'Loading…')
    : error
      ? createElement('p', { className: 'error' }, error)
      : null
export const money = n => '$' + Number(n).toFixed(2)
