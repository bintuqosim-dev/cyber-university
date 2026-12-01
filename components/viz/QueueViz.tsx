'use client'

// A14: massivdagi navbat — oddiy (muammo) va doiraviy (circular) variantlar.
import { useState } from 'react'
import { Entry, Q_CAP, QMode, QState, initQueue, qEnqueue, qDequeue, qFront, qItems } from './stackQueue'
import { C, PCOL } from './ui'

const CW = 96, CG = 12, X0 = 40, Y0 = 92, CH = 58, W = 40 + Q_CAP * (96 + 12), H = 214

export default function QueueViz() {
  const [mode, setMode] = useState<QMode>('circular')
  const [q, setQ] = useState<QState>(() => initQueue('circular'))
  const [log, setLog] = useState<Entry[]>([{ text: "Navbat bo'sh. enqueue tugmasi bilan element qo'shing.", kind: 'info' }])
  const [wrapHot, setWrapHot] = useState(false)
  const [val, setVal] = useState(10)
  const v = Math.max(1, Math.min(99, Math.round(val) || 1))
  const add = (e: Entry) => setLog(l => [e, ...l].slice(0, 30))

  const switchMode = (m: QMode) => {
    setMode(m); setQ(initQueue(m)); setWrapHot(false)
    setLog([{ text: m === 'circular' ? "Doiraviy navbat: indekslar % " + Q_CAP + " bilan aylanadi." : "Oddiy massiv navbati: head va tail faqat oldinga siljiydi.", kind: 'info' }])
  }
  const enqueue = () => {
    const r = qEnqueue(q, v)
    setQ(r.s); add(r.entry)
    const grew = r.s.count > q.count
    setWrapHot(grew && r.entry.kind === 'info')
    if (grew) setVal(x => (x + 10 > 99 ? 10 : x + 10))
  }
  const dequeue = () => { const r = qDequeue(q); setQ(r.s); add(r.entry); setWrapHot(false) }
  const front = () => add(qFront(q))
  const reset = () => { setQ(initQueue(mode)); setLog([{ text: 'Navbat tozalandi.', kind: 'info' }]); setWrapHot(false) }
  // stsenariy: 6 ta qo'shamiz, 4 tasini olamiz — keyin yana qo'shib ko'ramiz
  const scenario = () => {
    let s = initQueue(mode)
    for (let k = 1; k <= Q_CAP; k++) s = qEnqueue(s, k * 10).s
    for (let k = 0; k < 4; k++) s = qDequeue(s).s
    setQ(s); setWrapHot(false)
    setLog([{ text: `Stsenariy: ${Q_CAP} ta element qo'shildi, 4 tasi olindi (head = ${s.head}, count = ${s.count}). Endi yana enqueue qilib ko'ring!`, kind: 'info' }])
  }

  const cx = (i: number) => X0 + i * (CW + CG)
  const rearIdx = q.count > 0 ? (mode === 'circular' ? (q.head + q.count - 1) % Q_CAP : q.head + q.count - 1) : -1
  const items = qItems(q)

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">Interaktiv: navbat (FIFO) — massivda</div>
      <div className="viz-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'naive'} className={mode === 'naive' ? 'on' : ''} onClick={() => switchMode('naive')}>Oddiy massiv (muammo)</button>
        <button type="button" role="tab" aria-selected={mode === 'circular'} className={mode === 'circular' ? 'on' : ''} onClick={() => switchMode('circular')}>Doiraviy navbat</button>
      </div>
      <div className="viz-opts">
        <label>Qiymat: <input type="number" min={1} max={99} value={val} onChange={e => setVal(Number(e.target.value))} aria-label="Qiymat" /></label>
      </div>
      <div className="viz-ops">
        <button type="button" onClick={enqueue}>enqueue({v})</button>
        <button type="button" className="warn" onClick={dequeue}>dequeue()</button>
        <button type="button" className="alt" onClick={front}>front()</button>
        <button type="button" className="alt" onClick={scenario}>Stsenariy: 6 qo'sh, 4 ol</button>
        <button type="button" className="alt" onClick={reset}>Tozalash</button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg text-fg" role="img" aria-label={`Navbat: ${items.join(', ') || "bo'sh"}`}>
        <defs>
          <marker id="qv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker>
          <marker id="qv-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={C.amber} /></marker>
        </defs>

        {/* aylanish strelkasi (faqat doiraviy rejimda) */}
        {mode === 'circular' && (
          <g>
            <path d={`M ${cx(Q_CAP - 1) + CW / 2} ${Y0} C ${cx(Q_CAP - 1) + CW / 2} ${Y0 - 52}, ${cx(0) + CW / 2} ${Y0 - 52}, ${cx(0) + CW / 2} ${Y0 - 3}`}
              fill="none" stroke={wrapHot ? C.amber : 'currentColor'} strokeWidth={wrapHot ? 3 : 1.6} strokeDasharray={wrapHot ? undefined : '6 4'}
              markerEnd={wrapHot ? 'url(#qv-arrow-hot)' : 'url(#qv-arrow)'} opacity={wrapHot ? 1 : 0.6} />
            <text x={(cx(0) + cx(Q_CAP - 1) + CW) / 2} y={Y0 - 40} textAnchor="middle" fontSize="12" fill={wrapHot ? C.amber : 'currentColor'} opacity={wrapHot ? 1 : 0.75}>
              % {Q_CAP}: oxiriga yetgach, boshiga qaytadi
            </text>
          </g>
        )}

        {Array.from({ length: Q_CAP }, (_, i) => {
          const filled = q.arr[i] !== null
          const dead = mode === 'naive' && i < q.head           // oddiy massivda foydalanib bo'lmaydigan joy
          const isFront = q.count > 0 && i === q.head
          const isRear = i === rearIdx
          return (
            <g key={i}>
              <rect x={cx(i)} y={Y0} width={CW} height={CH} rx={7}
                fill={filled ? 'rgba(59,130,246,0.14)' : dead ? 'rgba(239,68,68,0.08)' : 'transparent'}
                stroke={dead ? C.red : 'currentColor'} strokeWidth={1.6} strokeDasharray={filled ? undefined : '5 4'} opacity={filled ? 1 : dead ? 0.8 : 0.55} />
              {filled && <text x={cx(i) + CW / 2} y={Y0 + 36} textAnchor="middle" fontSize="21" fontWeight="700" fill="currentColor">{q.arr[i]}</text>}
              {dead && (
                <g stroke={C.red} strokeWidth="1.8" opacity="0.8">
                  <line x1={cx(i) + 30} y1={Y0 + 16} x2={cx(i) + CW - 30} y2={Y0 + CH - 16} />
                  <line x1={cx(i) + CW - 30} y1={Y0 + 16} x2={cx(i) + 30} y2={Y0 + CH - 16} />
                </g>
              )}
              <text x={cx(i) + CW / 2} y={Y0 + CH + 18} textAnchor="middle" fontSize="12" fill="currentColor" opacity="0.75">a[{i}]</text>
              {isFront && <text x={cx(i) + CW / 2} y={Y0 + CH + 38} textAnchor="middle" fontSize="13" fontWeight="700" fill={C.green}>▲ front (head)</text>}
              {isRear && <text x={cx(i) + CW / 2} y={Y0 + CH + (isFront ? 56 : 38)} textAnchor="middle" fontSize="13" fontWeight="700" fill={PCOL.tail}>▲ rear</text>}
            </g>
          )
        })}
      </svg>

      <div className="viz-ptrs">
        <span>head = {q.head}</span>
        <span>count = {q.count}</span>
        <span>navbat: {items.length ? items.join(' ← ') : "bo'sh"}</span>
        {mode === 'naive' && q.head > 0 && <span><i style={{ background: C.red }} />{q.head} ta katak ishlatib bo'lmaydi</span>}
        {mode === 'circular' && <span>keyingi yozuv joyi: a[(head + count) % {Q_CAP}] = a[{(q.head + q.count) % Q_CAP}]</span>}
      </div>

      <div className="viz-log" role="log" aria-live="polite">
        {log.map((e, i) => (
          <div key={i} style={{ color: e.kind === 'err' ? C.red : e.kind === 'info' ? C.amber : undefined }}>
            {i === 0 ? '▶ ' : '  '}{e.text}
          </div>
        ))}
      </div>
      <p className="viz-note">
        «Stsenariy» tugmasini bosib, ikkala rejimda yana enqueue qilib ko'ring: oddiy massiv "to'ldi" deydi (boshidagi bo'sh joylar behuda), doiraviy navbat esa aylanib o'tib, ularni qayta ishlatadi.
      </p>
    </div>
  )
}
