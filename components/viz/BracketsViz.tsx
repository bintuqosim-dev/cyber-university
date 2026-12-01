'use client'

// A15: qavslar muvozanati — stek yordamida belgima-belgi tekshirish.
import { useMemo, useState } from 'react'
import { MAX_LEN, PRESETS, bracketSteps } from './bracketSteps'
import { C, stepNoteStyle } from './ui'

export default function BracketsViz() {
  const [text, setText] = useState('{[()]}')
  const [step, setStep] = useState(0)
  const steps = useMemo(() => bracketSteps(text), [text])
  const last = steps.length - 1
  const s = steps[Math.min(step, last)]
  const chars = text.slice(0, MAX_LEN).split('')
  const isFinal = step === last

  const setInput = (t: string) => { setText(t.slice(0, MAX_LEN)); setStep(0) }
  const tileColor = (i: number): string | undefined => {
    if (s.hot.includes(i)) return s.status === 'bad' ? C.red : s.i === i ? C.amber : C.green
    if (s.i === i) return C.blue
    return undefined
  }

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">Interaktiv: qavslar muvozanatini stek bilan tekshirish</div>

      <div className="viz-opts">
        <label>
          Ifoda:
          <input type="text" value={text} maxLength={MAX_LEN} onChange={e => setInput(e.target.value)} aria-label="Ifoda" spellCheck={false} />
        </label>
      </div>
      <div className="viz-ops" aria-label="Tayyor misollar">
        {PRESETS.map(p => (
          <button key={p.value} type="button" className={'alt' + (p.value === text ? ' on' : '')} onClick={() => setInput(p.value)}>{p.label}</button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_150px]">
        <div>
          <div className="mb-1 text-xs font-semibold opacity-70">Satr (joriy belgi ajratilgan)</div>
          <div className="flex min-h-[52px] flex-wrap gap-1.5" aria-label="Satr belgilari">
            {chars.length === 0 && <span className="text-sm opacity-60">(bo'sh satr)</span>}
            {chars.map((c, i) => {
              const col = tileColor(i)
              const done = s.i > i || (isFinal && s.i >= chars.length)
              return (
                <div key={i} className="flex w-9 flex-col items-center rounded-md border px-1 py-1 font-mono"
                  style={{ borderColor: col || 'rgb(var(--c-gray-600))', background: col ? col + '33' : undefined, opacity: done && !col ? 0.5 : 1 }}>
                  <span className="text-lg font-bold">{c === ' ' ? '␣' : c}</span>
                  <span className="text-[10px] opacity-60">{i + 1}</span>
                </div>
              )
            })}
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs font-semibold opacity-70">Stek (tepa ↑)</div>
          <div className="flex min-h-[52px] flex-col-reverse gap-1 rounded-md border border-gray-600 p-2" aria-label="Stek">
            {s.stack.length === 0 && <span className="text-center text-sm opacity-60">bo'sh</span>}
            {s.stack.map((it, k) => (
              <div key={`${it.pos}-${k}`} className="flex items-center justify-between rounded border px-2 py-0.5 font-mono"
                style={{ borderColor: k === s.stack.length - 1 ? C.amber : 'rgb(var(--c-gray-600))', background: k === s.stack.length - 1 ? 'rgba(245,158,11,0.18)' : undefined }}>
                <b className="text-lg">{it.ch}</b>
                <span className="text-[10px] opacity-60">{it.pos + 1}-poz.</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="viz-step-note" style={stepNoteStyle(s.status === 'ok' ? 'ok' : s.status === 'bad' ? 'bad' : undefined)}>
        <b>Qadam {step}/{last}.</b> {s.note}
      </p>

      <div className="viz-btns">
        <button type="button" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>← Oldingi</button>
        <button type="button" onClick={() => setStep(Math.min(last, step + 1))} disabled={step >= last}>Keyingi →</button>
        <button type="button" onClick={() => setStep(last)} disabled={step >= last}>Oxirigacha ⏭</button>
        <button type="button" onClick={() => setStep(0)}>Boshidan</button>
      </div>
      <p className="viz-note">
        Qoida: ochuvchi qavs — push; yopuvchi qavs — stek tepasi bilan juftligini tekshirib, pop. Harf, raqam va amallar e'tiborsiz qoldiriladi. Eng ko'pi bilan {MAX_LEN} ta belgi.
      </p>
    </div>
  )
}
