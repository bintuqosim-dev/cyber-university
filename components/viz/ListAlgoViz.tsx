'use client'

// A12: bir tomonlama ro'yxat algoritmlari (o'chirish, teskari aylantirish, o'rta tugun, sikl) — qadamma-qadam.
import { useMemo, useState } from 'react'
import { Alg, CODE, TITLES, LIST_VALUES, Snap, genDelete, genReverse, genMiddle, genCycle } from './listAlgos'
import { PCOL, C, StepControls, PtrChips, stepNoteStyle } from './ui'

const X0 = 24, DX = 88, NW = 64, NH = 40, NY = 78, W = 600, H = 214
const ORDER = ['head', 'prev', 'cur', 'nxt', 't', 'slow', 'fast']
const ALGS: Alg[] = ['delete', 'reverse', 'middle', 'cycle']

const xAt = (i: number) => X0 + i * DX

export default function ListAlgoViz() {
  const [alg, setAlg] = useState<Alg>('delete')
  const [delVal, setDelVal] = useState(30)
  const [midN, setMidN] = useState<5 | 6>(5)
  const [cyc, setCyc] = useState(true)
  const [step, setStep] = useState(0)

  const steps: Snap[] = useMemo(() => {
    if (alg === 'delete') return genDelete(LIST_VALUES.delete, delVal)
    if (alg === 'reverse') return genReverse(LIST_VALUES.reverse)
    if (alg === 'middle') return genMiddle(midN === 5 ? LIST_VALUES.middle5 : LIST_VALUES.middle6)
    return genCycle(LIST_VALUES.cycle, cyc ? 2 : null)
  }, [alg, delVal, midN, cyc])

  const s = steps[Math.min(step, steps.length - 1)]
  const last = steps.length - 1
  const code = CODE[alg]

  // nomli ko'rsatkichlarni tugunlar bo'yicha guruhlaymiz
  const byNode: Record<number, string[]> = {}
  ORDER.forEach(name => {
    const v = s.ptrs[name]
    if (v !== undefined && v !== null) (byNode[v] = byNode[v] || []).push(name)
  })
  const chips = ORDER.filter(n => s.ptrs[n] !== undefined).map(n => {
    const v = s.ptrs[n]
    return { name: n, value: v === null || v === undefined ? 'null' : String(s.vals[v]) }
  })

  const choose = (a: Alg) => { setAlg(a); setStep(0) }

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">Interaktiv: bog'langan ro'yxat algoritmlari qadamma-qadam</div>

      <div className="viz-tabs" role="tablist">
        {ALGS.map(a => (
          <button key={a} type="button" role="tab" aria-selected={a === alg} className={a === alg ? 'on' : ''} onClick={() => choose(a)}>
            {TITLES[a]}
          </button>
        ))}
      </div>

      <div className="viz-opts">
        {alg === 'delete' && (
          <label>
            O'chiriladigan qiymat:
            <select value={delVal} onChange={e => { setDelVal(Number(e.target.value)); setStep(0) }} aria-label="O'chiriladigan qiymat">
              {LIST_VALUES.delete.map(v => <option key={v} value={v}>{v}{v === 10 ? ' (bosh tugun)' : v === 50 ? ' (oxirgi tugun)' : ''}</option>)}
              <option value={99}>99 (ro'yxatda yo'q)</option>
            </select>
          </label>
        )}
        {alg === 'middle' && (
          <label>
            Ro'yxat uzunligi:
            <select value={midN} onChange={e => { setMidN(Number(e.target.value) as 5 | 6); setStep(0) }} aria-label="Ro'yxat uzunligi">
              <option value={5}>5 (toq)</option>
              <option value={6}>6 (juft)</option>
            </select>
          </label>
        )}
        {alg === 'cycle' && (
          <label>
            <input type="checkbox" checked={cyc} onChange={e => { setCyc(e.target.checked); setStep(0) }} />
            Sikl hosil qilish (oxirgi tugun → 3-tugun)
          </label>
        )}
      </div>

      <div className="viz-split">
        <ol className="viz-code wide" aria-label="Psevdokod">
          {code.map((c, i) => (
            <li key={i} className={i === s.line ? 'on' : ''}>
              <span className="viz-ln">{i + 1}</span><code>{c}</code>
            </li>
          ))}
        </ol>

        <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg text-fg" role="img" aria-label="Bog'langan ro'yxat chizmasi">
          <defs>
            <marker id="la-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
            </marker>
            <marker id="la-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill={C.amber} />
            </marker>
          </defs>

          {/* strelkalar (next) */}
          {s.vals.map((_, i) => {
            if (!s.alive[i]) return null
            const j = s.next[i]
            const hot = s.hotEdge.includes(i)
            const col = hot ? C.amber : 'currentColor'
            const sw = hot ? 3 : 1.8
            const mk = hot ? 'url(#la-arrow-hot)' : 'url(#la-arrow)'
            const y = NY + NH / 2
            if (j === null) {
              return (
                <g key={`e${i}`} opacity={hot ? 1 : 0.85}>
                  <line x1={xAt(i) + NW} y1={y} x2={xAt(i) + NW + 10} y2={y} stroke={col} strokeWidth={sw} />
                  <text x={xAt(i) + NW + 13} y={y + 5} fontSize="15" fill={col}>∅</text>
                </g>
              )
            }
            if (j === i + 1) {
              return <line key={`e${i}`} x1={xAt(i) + NW} y1={y} x2={xAt(j) - 1} y2={y} stroke={col} strokeWidth={sw} markerEnd={mk} opacity={hot ? 1 : 0.85} />
            }
            const h = 34 + 12 * Math.min(Math.abs(j - i), 4)
            const sx = xAt(i) + NW / 2
            const ex = xAt(j) + NW / 2
            return (
              <path key={`e${i}`} d={`M ${sx} ${NY} C ${sx} ${NY - h}, ${ex} ${NY - h}, ${ex} ${NY - 3}`}
                fill="none" stroke={col} strokeWidth={sw} markerEnd={mk} opacity={hot ? 1 : 0.85} />
            )
          })}

          {/* tugunlar */}
          {s.vals.map((v, i) => {
            const alive = s.alive[i]
            const hot = s.hot.includes(i)
            return (
              <g key={`n${i}`} opacity={alive ? 1 : 0.35}>
                <rect x={xAt(i)} y={NY} width={NW} height={NH} rx={8}
                  fill={hot ? 'rgba(245,158,11,0.22)' : 'transparent'}
                  stroke={hot ? C.amber : 'currentColor'} strokeWidth={hot ? 2.5 : 1.6}
                  strokeDasharray={alive ? undefined : '5 4'} />
                <text x={xAt(i) + NW / 2} y={NY + NH / 2 + 6} textAnchor="middle" fontSize="19" fontWeight="700" fill="currentColor">{v}</text>
                {!alive && <text x={xAt(i) + NW / 2} y={NY - 8} textAnchor="middle" fontSize="11" fill={C.red}>o'chirildi</text>}
              </g>
            )
          })}

          {/* ko'rsatkich yorliqlari */}
          {Object.entries(byNode).map(([idx, names]) => (
            <g key={`p${idx}`}>
              {names.map((nm, k) => (
                <text key={nm} x={xAt(Number(idx)) + NW / 2} y={NY + NH + 20 + k * 17} textAnchor="middle" fontSize="13" fontWeight="700" fill={PCOL[nm] || 'currentColor'}>
                  ▲ {nm}
                </text>
              ))}
            </g>
          ))}
        </svg>
      </div>

      <PtrChips items={chips} />

      <p className="viz-step-note" style={stepNoteStyle(s.result)}>
        <b>Qadam {step}/{last}.</b> {s.note}
      </p>
      <StepControls step={step} last={last} onStep={setStep} />
      <p className="viz-note">∅ — null (hech narsaga ko'rsatmaydi). Sariq strelka — shu qadamda o'zgargan ulanish.</p>
    </div>
  )
}
