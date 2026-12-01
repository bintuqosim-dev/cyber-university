'use client'

// A13: ikki tomonlama bog'langan ro'yxat — interaktiv o'yin maydoni.
// Har bir operatsiya qadamlarga bo'linadi: qaysi ko'rsatkich qachon o'zgarishini ko'rasiz.
import { useState } from 'react'
import * as D from './doublyOps'
import { C, PCOL, stepNoteStyle } from './ui'

const NW = 88, NH = 44, DX = 108, X0 = 30, Y1 = 84, Y2 = 184, W = 810, H = 262
const START = [10, 20, 30]

export default function DoublyListViz() {
  const [S, setS] = useState<D.DState>(() => D.initialState(START))
  const [plan, setPlan] = useState<D.Plan | null>(null)
  const [idx, setIdx] = useState(0)
  const [val, setVal] = useState(15)
  const [pos, setPos] = useState(1)
  const [msg, setMsg] = useState('')

  const last = plan ? plan.steps.length - 1 : 0
  const busy = !!plan && idx < last
  const view: D.DState = plan ? plan.steps[idx].state : S
  const base: D.DState = plan ? plan.final : S
  const n = D.chainIds(base).length
  const posC = Math.min(pos, Math.max(0, n - 1))
  const mem = D.linksOk(view)

  const run = (make: (b: D.DState) => D.Result, bump = false) => {
    const r = make(base)
    if ('error' in r) { setMsg(r.error); return }
    setS(base)
    setPlan(r.plan)
    setIdx(0)
    setMsg('')
    if (bump) setVal(v => (v + 5 > 99 ? 11 : v + 5))
  }
  const reset = () => { setS(D.initialState(START)); setPlan(null); setIdx(0); setMsg(''); setVal(15) }
  const cancel = () => { setPlan(null); setIdx(0); setMsg('') }
  const v = Math.max(1, Math.min(99, Math.round(val) || 1))

  // ── chizma uchun joylashuv ──
  const slot = (id: number) => view.order.indexOf(id)
  const isFloat = (id: number) => view.floating.includes(id)
  const px = (id: number) => X0 + slot(id) * DX
  const py = (id: number) => (isFloat(id) ? Y2 : Y1)
  const known = (id: number | null): id is number => id !== null && slot(id) !== -1

  // ko'rsatkich yorliqlari
  const labels: { id: number; name: string }[] = []
  if (view.head !== null && known(view.head)) labels.push({ id: view.head, name: 'head' })
  if (view.tail !== null && known(view.tail)) labels.push({ id: view.tail, name: 'tail' })
  Object.entries(view.ptrs).forEach(([name, id]) => { if (id !== null && id !== undefined && known(id)) labels.push({ id, name }) })
  const labelRank = (id: number, name: string) => labels.filter(l => l.id === id).findIndex(l => l.name === name)

  const edge = (a: number, b: number, kind: 'next' | 'prev') => {
    const sx = kind === 'next' ? px(a) + 78 : px(a) + 10
    const sy = py(a) + (kind === 'next' ? 14 : 30)
    const ex = kind === 'next' ? px(b) - 1 : px(b) + NW + 1
    const ey = py(b) + (kind === 'next' ? 14 : 30)
    const sameRow = py(a) === py(b)
    const adjacent = Math.abs(slot(a) - slot(b)) === 1
    if (sameRow && adjacent) return `M ${sx} ${sy} L ${ex} ${ey}`
    if (sameRow) {
      const lift = kind === 'next' ? -26 : 30
      return `M ${sx} ${sy} C ${sx + (kind === 'next' ? 12 : -12)} ${sy + lift}, ${ex + (kind === 'next' ? -12 : 12)} ${ey + lift}, ${ex} ${ey}`
    }
    const dx = Math.min(70, Math.abs(ex - sx) / 2 + 14)
    return kind === 'next'
      ? `M ${sx} ${sy} C ${sx + dx} ${sy}, ${ex - dx} ${ey}, ${ex} ${ey}`
      : `M ${sx} ${sy} C ${sx - dx} ${sy}, ${ex + dx} ${ey}, ${ex} ${ey}`
  }

  const ids = view.order
  const code = plan ? plan.code : null
  const note = plan ? plan.steps[idx].note : msg || "Operatsiyani tanlang: har bir ko'rsatkich o'zgarishi alohida qadamda ko'rsatiladi."
  const noteStyle = !plan && msg ? { borderColor: C.red } : plan && idx === last ? stepNoteStyle('ok') : undefined
  const listText = D.chainVals(view).join(' ⇄ ') || "bo'sh"

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">Interaktiv: ikki tomonlama ro'yxat — o'zingiz sinab ko'ring</div>

      <div className="viz-opts">
        <label>Qiymat: <input type="number" min={1} max={99} value={val} onChange={e => setVal(Number(e.target.value))} aria-label="Qiymat" /></label>
        <label>
          Indeks:
          <select value={posC} onChange={e => setPos(Number(e.target.value))} disabled={n === 0} aria-label="Indeks">
            {n === 0 ? <option value={0}>—</option> : D.chainIds(base).map((id, i) => <option key={id} value={i}>{i} ({base.nodes[id].val})</option>)}
          </select>
        </label>
      </div>

      <div className="viz-ops" aria-label="Operatsiyalar">
        <button type="button" disabled={busy} onClick={() => run(b => D.planPushFront(b, v), true)}>Boshiga qo'shish</button>
        <button type="button" disabled={busy} onClick={() => run(b => D.planPushBack(b, v), true)}>Oxiriga qo'shish</button>
        <button type="button" disabled={busy} onClick={() => run(b => D.planInsertAfter(b, posC, v), true)}>Indeksdan keyin qo'shish</button>
        <button type="button" className="warn" disabled={busy} onClick={() => run(b => D.planPopFront(b))}>Boshdan o'chirish</button>
        <button type="button" className="warn" disabled={busy} onClick={() => run(b => D.planPopBack(b))}>Oxirdan o'chirish</button>
        <button type="button" className="warn" disabled={busy} onClick={() => run(b => D.planRemoveAt(b, posC))}>Indeksdagini o'chirish</button>
        <button type="button" className="alt" disabled={busy} onClick={() => run(b => D.planTraverse(b, false))}>→ Oldinga yurish</button>
        <button type="button" className="alt" disabled={busy} onClick={() => run(b => D.planTraverse(b, true))}>← Orqaga yurish</button>
        <button type="button" className="alt" onClick={reset}>Tiklash</button>
      </div>

      <div className="flex flex-col gap-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg text-fg" role="img" aria-label={`Ikki tomonlama ro'yxat: ${listText}`}>
          <defs>
            <marker id="dl-nx" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={C.blue} /></marker>
            <marker id="dl-pv" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={C.orange} /></marker>
            <marker id="dl-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={C.amber} /></marker>
          </defs>

          {/* bog'lanishlar */}
          {ids.map(id => {
            const nd = view.nodes[id]
            if (!nd) return null
            return (['next', 'prev'] as const).map(kind => {
              const t = nd[kind]
              const hot = view.changed.includes(`${id}:${kind}`)
              const col = hot ? C.amber : kind === 'next' ? C.blue : C.orange
              const sw = hot ? 3.2 : 1.9
              if (t === null) {
                // null: qisqa chiziq va ∅
                if (kind === 'next') {
                  const x = px(id) + NW, y = py(id) + 14
                  return (
                    <g key={`${id}${kind}`}>
                      <line x1={px(id) + 78} y1={y} x2={x + 10} y2={y} stroke={col} strokeWidth={sw} />
                      <text x={x + 13} y={y + 5} fontSize="15" fill={col}>∅</text>
                    </g>
                  )
                }
                const x = px(id), y = py(id) + 30
                return (
                  <g key={`${id}${kind}`}>
                    <line x1={px(id) + 10} y1={y} x2={x - 10} y2={y} stroke={col} strokeWidth={sw} />
                    <text x={x - 13} y={y + 5} fontSize="15" textAnchor="end" fill={col}>∅</text>
                  </g>
                )
              }
              if (!known(t)) return null
              return <path key={`${id}${kind}`} d={edge(id, t, kind)} fill="none" stroke={col} strokeWidth={sw}
                markerEnd={hot ? 'url(#dl-hot)' : kind === 'next' ? 'url(#dl-nx)' : 'url(#dl-pv)'} />
            })
          })}

          {/* tugunlar */}
          {ids.map(id => {
            const nd = view.nodes[id]
            if (!nd) return null
            const x = px(id), y = py(id)
            const fl = isFloat(id)
            const isT = view.ptrs.t === id
            const isCur = view.ptrs.cur === id
            const stroke = isT ? C.red : isCur ? C.green : fl ? PCOL.n : 'currentColor'
            const fill = isT ? 'rgba(239,68,68,0.14)' : isCur ? 'rgba(34,197,94,0.16)' : fl ? 'rgba(20,184,166,0.12)' : 'transparent'
            return (
              <g key={`n${id}`}>
                <rect x={x} y={y} width={NW} height={NH} rx={7} fill={fill} stroke={stroke} strokeWidth={isT || isCur || fl ? 2.4 : 1.6} strokeDasharray={fl ? '6 4' : undefined} />
                <line x1={x + 20} y1={y} x2={x + 20} y2={y + NH} stroke={stroke} strokeWidth="1" opacity="0.6" />
                <line x1={x + 68} y1={y} x2={x + 68} y2={y + NH} stroke={stroke} strokeWidth="1" opacity="0.6" />
                <circle cx={x + 10} cy={y + 30} r="3.4" fill={C.orange} />
                <circle cx={x + 78} cy={y + 14} r="3.4" fill={C.blue} />
                <text x={x + 44} y={y + 28} textAnchor="middle" fontSize="19" fontWeight="700" fill="currentColor">{nd.val}</text>
              </g>
            )
          })}

          {/* ko'rsatkich yorliqlari: zanjirdagi tugunlar ustida, zanjirdan tashqaridagilar ostida */}
          {labels.map(l => {
            const fl = isFloat(l.id)
            const k = labelRank(l.id, l.name)
            const x = px(l.id) + NW / 2
            const hot = (l.name === 'head' || l.name === 'tail') && view.changed.includes(l.name)
            const col = hot ? C.amber : PCOL[l.name] || 'currentColor'
            const y = fl ? py(l.id) + NH + 20 + k * 16 : py(l.id) - 9 - k * 16
            return (
              <text key={`${l.id}-${l.name}`} x={x} y={y} textAnchor="middle" fontSize="13" fontWeight="700" fill={col}>
                {fl ? `▲ ${l.name}` : `${l.name} ▼`}
              </text>
            )
          })}
          {view.head === null && <text x={X0} y={Y1 + 28} fontSize="14" fill="currentColor" opacity="0.7">head = null, tail = null — ro'yxat bo'sh</text>}
        </svg>
        <ol className="viz-code wide" style={{ width: '100%' }} aria-label="Kod">
          {code
            ? code.map((c, i) => (
                <li key={i} className={i === plan!.steps[idx].line ? 'on' : ''}>
                  <span className="viz-ln">{i + 1}</span><code>{c}</code>
                </li>
              ))
            : [
                <li key="h1"><span className="viz-ln">·</span><code>// operatsiya tanlang —</code></li>,
                <li key="h2"><span className="viz-ln">·</span><code>// kodi shu yerda chiqadi</code></li>,
              ]}
        </ol>
      </div>

      <div className="viz-ptrs" aria-label="Holat">
        <span><i style={{ background: PCOL.head }} />head = {view.head !== null && view.nodes[view.head] ? view.nodes[view.head].val : 'null'}</span>
        <span><i style={{ background: PCOL.tail }} />tail = {view.tail !== null && view.nodes[view.tail] ? view.nodes[view.tail].val : 'null'}</span>
        <span>size = {D.chainIds(view).length}</span>
        <span><i style={{ background: mem ? C.green : C.red }} />{mem ? "bog'lanishlar mos: oldinga ham, orqaga ham yurish to'g'ri ishlaydi" : "bog'lanishlar vaqtincha mos emas — qadamlar tugaguncha kuting"}</span>
      </div>

      <p className="viz-step-note" style={noteStyle}>
        {plan && <b>{plan.name} · qadam {idx + 1}/{plan.steps.length}. </b>}
        {note}
      </p>

      {plan && (
        <div className="viz-btns">
          <button type="button" onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>← Oldingi</button>
          <button type="button" onClick={() => setIdx(Math.min(last, idx + 1))} disabled={idx >= last}>Keyingi →</button>
          <button type="button" onClick={() => setIdx(last)} disabled={idx >= last}>Tugatish ⏭</button>
          <button type="button" onClick={cancel}>Bekor qilish</button>
        </div>
      )}
      <p className="viz-note">
        <span style={{ color: C.blue }}>Ko'k</span> strelka — next, <span style={{ color: C.orange }}>to'q sariq</span> — prev; sariq — shu qadamda o'zgargan ulanish. ∅ — null.
        Qadamlar tugamaguncha yangi operatsiyani boshlab bo'lmaydi.
      </p>
    </div>
  )
}
