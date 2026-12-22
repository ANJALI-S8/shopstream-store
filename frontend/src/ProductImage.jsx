// Product pictures. To use a real photo, save it as frontend/public/images/PRD-001.jpg (etc.)
// If no photo exists, the drawing below is shown, so it also works offline.
import { useState } from 'react'

const ART = {
  'PRD-001': ['#dbe7ff', <><rect x="50" y="78" width="100" height="62" rx="28" fill="#1e2a44"/><path d="M50 104h100" stroke="#4a5a80" strokeWidth="3"/><circle cx="78" cy="55" r="18" fill="#fff"/><rect x="72" y="55" width="12" height="36" rx="6" fill="#fff"/><circle cx="122" cy="55" r="18" fill="#fff"/><rect x="116" y="55" width="12" height="36" rx="6" fill="#fff"/></>],
  'PRD-002': ['#e4e2f7', <><path d="M45 85C15 85 20 40 70 42" fill="none" stroke="#33334d" strokeWidth="7" strokeLinecap="round"/><rect x="40" y="80" width="130" height="42" rx="10" fill="#8b8fa8"/>{[55,72,89,106,123,140].map(x => <rect key={x} x={x} y="96" width="11" height="9" rx="2" fill="#26263a"/>)}<rect x="68" y="36" width="24" height="12" rx="3" fill="#33334d"/></>],
  'PRD-003': ['#d5f1e4', <path d="M72 35 40 55l14 30 14-7v82h64V78l14 7 14-30-32-20c-8 16-48 16-56 0Z" fill="#12996b"/>],
  'PRD-004': ['#dde6f5', <><path d="M55 45h90l14 100h-46l-13-55-13 55H41Z" fill="#1f3566"/><path d="M55 45h90l2 14H53Z" fill="#3c5aa0"/><path d="m100 59-6 20m6-20 8 18" stroke="#fff" strokeWidth="3"/></>],
  'PRD-005': ['#fbe5d0', <><path d="M62 40h76l-22 42H84Z" fill="#b4532a"/><rect x="70" y="80" width="60" height="9" rx="4" fill="#7a371b"/><path d="M78 92h44l14 56q2 16-14 16H78q-16 0-14-16Z" fill="#fff" opacity=".8"/><path d="M70 125h60l6 23q2 16-14 16H78q-16 0-14-16Z" fill="#6b3f24"/></>],
  'PRD-006': ['#f4ead7', <>{[24,12,0].map(d => <path key={d} d={`M${48+d} ${50+d}h80l-24 90h-32Z`} fill="#d9bd8b" stroke="#a98a55" strokeWidth="3"/>)}</>],
  'PRD-007': ['#d8eef3', <><rect x="62" y="32" width="76" height="136" rx="16" fill="#203a43"/>{[0,1,2,3].map(i => <circle key={i} cx={82+i*12} cy="52" r="4" fill="#4fe0b0"/>)}<path d="m106 78-24 36h18l-6 30 26-40h-18Z" fill="#ffd454"/></>],
  'PRD-008': ['#e8e8ec', <><path d="M74 45q26-34 52 0l32 20 14 74-24 5-12-48v68H64V96l-12 48-24-5 14-74Z" fill="#8a8d98"/><path d="M74 45q26 40 52 0-26-22-52 0ZM80 122h40l8 30H72Z" fill="#6d707c"/><path d="M92 68v30m16-30v30" stroke="#fff" strokeWidth="3"/></>],
  'PRD-009': ['#fff2bf', <><path d="m122 68 30 80H62Z" fill="#ffdf5c" opacity=".55"/><path d="M62 158 48 100 108 55" fill="none" stroke="#2b2b36" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/><path d="m92 45 26-12 30 38-52 12Z" fill="#2b2b36"/><rect x="36" y="156" width="70" height="12" rx="6" fill="#2b2b36"/></>],
  'PRD-010': ['#fadde1', <><path d="M135 90c38-4 36 50-4 48" fill="none" stroke="#c2415d" strokeWidth="12"/><path d="M52 70h88v72q0 24-24 24H76q-24 0-24-24Z" fill="#c2415d"/><path d="M76 54q-12-12 0-26m22 26q-12-12 0-26m22 26q-12-12 0-26" fill="none" stroke="#9d7a80" strokeWidth="5" strokeLinecap="round"/></>]
}

// Simple emoji pictures for the newer products
const icon = (bg, e) => [bg, <text x="100" y="106" textAnchor="middle" dominantBaseline="middle" fontSize="96">{e}</text>]
Object.assign(ART, {
  'PRD-011': icon('#e4e2f7', '🔊'), 'PRD-012': icon('#dbe7ff', '📷'), 'PRD-013': icon('#e8e8ec', '⌨️'),
  'PRD-014': icon('#d8eef3', '🧥'), 'PRD-015': icon('#fadde1', '🧦'), 'PRD-016': icon('#d5f1e4', '🧘'),
  'PRD-017': icon('#f4ead7', '🕯️'), 'PRD-018': icon('#fbe5d0', '🛋️'), 'PRD-019': icon('#dde6f5', '🍱'),
  'PRD-020': icon('#e2f3d8', '🪴')
})

export default function ProductImage({ p }) {
  const [noPhoto, setNoPhoto] = useState(false)
  const [bg, art] = ART[p.id] ?? ['#e8ecf2', <rect x="55" y="55" width="90" height="90" rx="14" fill="#8a94a8"/>]
  return <div className="pic" style={{ background: bg }}>
    {noPhoto
      ? <svg viewBox="0 0 200 200" role="img" aria-label={p.name}>{art}</svg>
      : <img src={`/images/${p.id}.jpg`} alt={p.name} onError={() => setNoPhoto(true)} />}
  </div>
}