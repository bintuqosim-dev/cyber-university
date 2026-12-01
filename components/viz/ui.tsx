'use client'

// A12–A15 vizualizatsiyalari uchun umumiy kichik qismlar.

export const PCOL: Record<string, string> = {
  head: '#3b82f6',
  tail: '#a855f7',
  prev: '#f97316',
  cur: '#22c55e',
  nxt: '#a855f7',
  n: '#14b8a6',
  t: '#ef4444',
  slow: '#22c55e',
  fast: '#ef4444',
  top: '#f59e0b',
}

export const C = {
  blue: '#3b82f6',
  orange: '#f97316',
  amber: '#f59e0b',
  green: '#22c55e',
  red: '#ef4444',
  purple: '#a855f7',
}

// «Oldingi / Keyingi / Boshidan» tugmalari (PointerViz bilan bir xil ko'rinish)
export function StepControls({ step, last, onStep }: { step: number; last: number; onStep: (n: number) => void }) {
  return (
    <div className="viz-btns">
      <button type="button" onClick={() => onStep(Math.max(0, step - 1))} disabled={step === 0}>← Oldingi</button>
      <button type="button" onClick={() => onStep(Math.min(last, step + 1))} disabled={step >= last}>Keyingi →</button>
      <button type="button" onClick={() => onStep(0)}>Boshidan</button>
    </div>
  )
}

// Nomli ko'rsatkichlar qiymatlari (null ham ko'rinadi)
export function PtrChips({ items }: { items: { name: string; value: string }[] }) {
  return (
    <div className="viz-ptrs" aria-label="Ko'rsatkichlar qiymatlari">
      {items.map(it => (
        <span key={it.name}>
          <i style={{ background: PCOL[it.name] || '#9ca3af' }} />
          {it.name} = {it.value}
        </span>
      ))}
    </div>
  )
}

export function stepNoteStyle(result?: 'ok' | 'bad') {
  if (result === 'ok') return { borderColor: C.green }
  if (result === 'bad') return { borderColor: C.red }
  return undefined
}
