'use client'

// A14: massivdagi stek (qat'iy hajm, overflow/underflow).
// A15: bir xil stek — ikki implementatsiya (dinamik massiv va bog'langan ro'yxat) yonma-yon.
import { useState } from 'react'
import { Entry, FIXED_CAP, DUAL_MAX, StackMode, StackState, initStack, stackPush, stackPop, stackPeek } from './stackQueue'
import { C, PCOL } from './ui'

const PITCH = 44

function ArrayPanel({ s, flash, rows }: { s: StackState; flash: boolean; rows: number }) {
  const H = rows * PITCH + 58
  const base = H - 34
  const n = s.items.length
  const cellY = (i: number) => base - (i + 1) * PITCH + 6
  return (
    <svg viewBox={`0 0 300 ${H}`} className="viz-svg text-fg" role="img" aria-label={`Massivli stek: ${s.items.join(', ') || "bo'sh"}`}>
      <text x={150} y={16} textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Massiv (capacity = {s.cap})</text>
      {Array.from({ length: s.cap }, (_, i) => {
        const used = i < n
        const isTop = i === n - 1
        const grewNew = s.grew !== null && i >= s.grew.from
        const hot = isTop && flash
        return (
          <g key={i}>
            <text x={52} y={cellY(i) + 24} textAnchor="end" fontSize="12" fill="currentColor" opacity="0.75">a[{i}]</text>
            <rect x={60} y={cellY(i)} width={130} height={38} rx={6}
              fill={hot ? 'rgba(245,158,11,0.25)' : used ? 'rgba(59,130,246,0.14)' : grewNew ? 'rgba(20,184,166,0.10)' : 'transparent'}
              stroke={hot ? C.amber : grewNew ? PCOL.n : 'currentColor'} strokeWidth={hot ? 2.6 : 1.5}
              strokeDasharray={used ? undefined : '5 4'} opacity={used ? 1 : 0.55} />
            {used && <text x={125} y={cellY(i) + 26} textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">{s.items[i]}</text>}
          </g>
        )
      })}
      {n > 0
        ? <text x={198} y={cellY(n - 1) + 25} fontSize="14" fontWeight="700" fill={PCOL.top}>◀ top = {n - 1}</text>
        : <text x={125} y={base + 18} textAnchor="middle" fontSize="14" fontWeight="700" fill={PCOL.top}>top = -1 (bo'sh)</text>}
      <line x1={56} y1={base + 4} x2={194} y2={base + 4} stroke="currentColor" strokeWidth="2.2" />
    </svg>
  )
}

function ListPanel({ s, flash, rows }: { s: StackState; flash: boolean; rows: number }) {
  const H = rows * PITCH + 58
  const n = s.items.length
  const nodeY = (k: number) => 30 + k * PITCH // k = 0 — eng tepadagi (top) tugun
  return (
    <svg viewBox={`0 0 300 ${H}`} className="viz-svg text-fg" role="img" aria-label={`Bog'langan ro'yxatli stek: ${[...s.items].reverse().join(' → ') || "bo'sh"}`}>
      <defs>
        <marker id="sk-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker>
      </defs>
      <text x={150} y={16} textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">Bog'langan ro'yxat (cheklov yo'q)</text>
      {n === 0 && <text x={150} y={58} textAnchor="middle" fontSize="14" fontWeight="700" fill={PCOL.top}>top = null (bo'sh)</text>}
      {Array.from({ length: n }, (_, k) => {
        const v = s.items[n - 1 - k]
        const hot = k === 0 && flash
        const y = nodeY(k)
        return (
          <g key={k}>
            <rect x={100} y={y} width={100} height={30} rx={6}
              fill={hot ? 'rgba(245,158,11,0.25)' : 'rgba(59,130,246,0.14)'} stroke={hot ? C.amber : 'currentColor'} strokeWidth={hot ? 2.6 : 1.5} />
            <line x1={160} y1={y} x2={160} y2={y + 30} stroke="currentColor" strokeWidth="1" opacity="0.5" />
            <text x={130} y={y + 21} textAnchor="middle" fontSize="17" fontWeight="700" fill="currentColor">{v}</text>
            <circle cx={180} cy={y + 15} r="3.4" fill={C.blue} />
            {k < n - 1
              ? <line x1={180} y1={y + 30} x2={180} y2={y + PITCH - 1} stroke="currentColor" strokeWidth="1.8" markerEnd="url(#sk-arrow)" />
              : <text x={176} y={y + 45} fontSize="15" fill="currentColor">∅</text>}
          </g>
        )
      })}
      {n > 0 && <text x={92} y={nodeY(0) + 20} textAnchor="end" fontSize="14" fontWeight="700" fill={PCOL.top}>top ▶</text>}
    </svg>
  )
}

export default function StackViz({ mode }: { mode: StackMode }) {
  const [s, setS] = useState<StackState>(() => initStack(mode))
  const [log, setLog] = useState<Entry[]>([{ text: "Stek bo'sh. push tugmasi bilan element qo'shing.", kind: 'info' }])
  const [flash, setFlash] = useState(false)
  const [val, setVal] = useState(7)
  const v = Math.max(1, Math.min(99, Math.round(val) || 1))
  const add = (e: Entry) => setLog(l => [e, ...l].slice(0, 30))
  const rows = mode === 'fixed' ? FIXED_CAP : DUAL_MAX

  const push = () => {
    const r = stackPush(s, v, mode)
    setS(r.s); add(r.entry)
    setFlash(r.entry.kind !== 'err' && r.s.items.length > s.items.length)
    if (r.s.items.length > s.items.length) setVal(x => (x + 3 > 99 ? 5 : x + 3))
  }
  const pop = () => { const r = stackPop(s); setS(r.s); add(r.entry); setFlash(false) }
  const peek = () => { add(stackPeek(s)); setFlash(s.items.length > 0) }
  const reset = () => { setS(initStack(mode)); setLog([{ text: "Stek tozalandi.", kind: 'info' }]); setFlash(false) }

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">
        {mode === 'fixed' ? "Interaktiv: stek (LIFO) — massivda" : "Interaktiv: bitta stek, ikki xil implementatsiya"}
      </div>
      <div className="viz-opts">
        <label>Qiymat: <input type="number" min={1} max={99} value={val} onChange={e => setVal(Number(e.target.value))} aria-label="Qiymat" /></label>
      </div>
      <div className="viz-ops">
        <button type="button" onClick={push}>push({v})</button>
        <button type="button" className="warn" onClick={pop}>pop()</button>
        <button type="button" className="alt" onClick={peek}>peek()</button>
        <button type="button" className="alt" onClick={reset}>Tozalash</button>
      </div>

      <div className={mode === 'dual' ? 'viz-two' : ''}>
        <ArrayPanel s={s} flash={flash} rows={rows} />
        {mode === 'dual' && <ListPanel s={s} flash={flash} rows={rows} />}
      </div>

      <div className="viz-ptrs">
        <span>size = {s.items.length}</span>
        <span>top = {s.items.length ? s.items[s.items.length - 1] : 'yo\'q'}</span>
        <span><i style={{ background: s.items.length === 0 ? C.amber : C.green }} />{s.items.length === 0 ? "isEmpty() = true" : "isEmpty() = false"}</span>
        {mode === 'fixed' && <span><i style={{ background: s.items.length === s.cap ? C.red : C.green }} />isFull() = {String(s.items.length === s.cap)}</span>}
      </div>

      <div className="viz-log" role="log" aria-live="polite">
        {log.map((e, i) => (
          <div key={i} style={{ color: e.kind === 'err' ? C.red : e.kind === 'info' ? C.amber : undefined }}>
            {i === 0 ? '▶ ' : '  '}{e.text}
          </div>
        ))}
      </div>
      <p className="viz-note">
        {mode === 'fixed'
          ? "Massivli stekda hajm oldindan belgilanadi: to'lgan stekka yana push qilsangiz — Stack overflow; bo'sh stekdan pop qilsangiz — Stack underflow."
          : "Ikkala implementatsiyada interfeys bir xil (push / pop / peek), ichki tuzilma esa farq qiladi: massiv to'lganda 2 barobar kengayadi va elementlar ko'chiriladi, ro'yxatda esa har push uchun bitta yangi tugun yaratiladi."}
      </p>
    </div>
  )
}
