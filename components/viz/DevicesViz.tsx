'use client'

// "Bitta mantiq — turli qurilmalar": loyiha yadrosi o'zgarmaydi, faqat "yuz" (ko'rinish) almashadi.
import { useState } from 'react'
import { Bank, Op, initBank, run, consoleInput, botCommand } from './bankCore'
import { Editor, initEditor, insert, erase, undo, redo, check } from './editorCore'
import { C } from './ui'

type Face = 'console' | 'phone' | 'bot'
const FACES: { id: Face; label: string }[] = [
  { id: 'console', label: 'Konsol (C++)' },
  { id: 'phone', label: 'Telefon ilovasi' },
  { id: 'bot', label: 'Telegram bot' },
]
const inp = 'rounded-md border border-gray-600 bg-transparent px-2 py-1 text-sm text-fg w-full min-w-0'

// ───────────────────────── Bank ─────────────────────────
type Ev = { op: Op; lines: string[]; error: string | null }
type OpT = Op['t']
const OPS: { t: OpT; label: string; fields: { k: string; ph: string }[] }[] = [
  { t: 'open', label: 'Hisob ochish', fields: [{ k: 'ism', ph: 'Ism' }, { k: 'sum', ph: 'Boshlang\'ich summa' }] },
  { t: 'list', label: "Ro'yxat", fields: [] },
  { t: 'deposit', label: "Pul qo'yish", fields: [{ k: 'id', ph: 'Hisob raqami' }, { k: 'sum', ph: 'Summa' }] },
  { t: 'withdraw', label: 'Pul yechish', fields: [{ k: 'id', ph: 'Hisob raqami' }, { k: 'sum', ph: 'Summa' }] },
  { t: 'transfer', label: "O'tkazma", fields: [{ k: 'from', ph: 'Qaysi hisobdan' }, { k: 'to', ph: 'Qaysi hisobga' }, { k: 'sum', ph: 'Summa' }] },
]

export function BankDevicesViz() {
  const [bank, setBank] = useState<Bank>(initBank())
  const [evs, setEvs] = useState<Ev[]>([])
  const [face, setFace] = useState<Face>('console')
  const [t, setT] = useState<OpT>('open')
  const [vals, setVals] = useState<Record<string, string>>({ ism: 'Ali', sum: '100', id: '1001', from: '1001', to: '1002' })
  const def = OPS.find(o => o.t === t)!
  const set = (k: string, v: string) => setVals(p => ({ ...p, [k]: v }))

  const exec = () => {
    const op = { t, ...Object.fromEntries(def.fields.map(f => [f.k, vals[f.k] ?? ''])) } as Op
    const r = run(bank, op)
    setBank(r.bank)
    setEvs(p => [...p.slice(-7), { op, lines: r.lines, error: r.error }])
  }
  const reset = () => { setBank(initBank()); setEvs([]) }

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">Interaktiv: bitta bank mantig'i — uch xil qurilma</div>
      <p className="mb-3 text-sm opacity-80">Amalni tanlang va bajaring: <b>yadro bir xil</b> ishlaydi (xabarlar ham bir xil), faqat ko'rinish almashadi.</p>
      <div className="viz-tabs" role="tablist">
        {OPS.map(o => (
          <button key={o.t} type="button" role="tab" aria-selected={t === o.t} className={t === o.t ? 'on' : ''} onClick={() => setT(o.t)}>{o.label}</button>
        ))}
      </div>
      <div className="mb-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, def.fields.length) + 1}, minmax(0,1fr))` }}>
        {def.fields.map(f => (
          <input key={f.k} className={inp} aria-label={f.ph} placeholder={f.ph} value={vals[f.k] ?? ''} onChange={e => set(f.k, e.target.value)} />
        ))}
        <div className="viz-btns" style={{ margin: 0 }}>
          <button type="button" onClick={exec}>Bajarish</button>
          <button type="button" onClick={reset}>Boshidan</button>
        </div>
      </div>

      <div className="viz-tabs" role="tablist" aria-label="Qurilma">
        {FACES.map(f => (
          <button key={f.id} type="button" role="tab" aria-selected={face === f.id} className={face === f.id ? 'on' : ''} onClick={() => setFace(f.id)}>{f.label}</button>
        ))}
      </div>

      {face === 'console' && (
        <pre className="overflow-x-auto rounded-lg bg-black p-3 text-xs leading-relaxed text-green-400" aria-label="Konsol">
          {evs.length === 0 && <span className="opacity-60">$ ./bank   (amal bajaring)</span>}
          {evs.map((e, i) => (
            <div key={i}>
              <span className="text-gray-400">{consoleInput(e.op).map(x => `> ${x}`).join('\n')}</span>{'\n'}
              {e.error ? <span className="text-red-400">Xato: {e.error}</span> : e.lines.join('\n')}
            </div>
          ))}
        </pre>
      )}

      {face === 'phone' && (
        <div className="mx-auto w-full max-w-[300px] rounded-[26px] border-4 border-gray-600 p-3" aria-label="Telefon ekrani">
          <div className="mb-2 text-center text-xs font-bold opacity-70">🏦 Mini Bank</div>
          {bank.accs.length === 0 && <div className="py-6 text-center text-sm opacity-60">Hisoblar yo'q</div>}
          {bank.accs.map(a => (
            <div key={a.id} className="mb-2 rounded-xl p-3 text-white" style={{ background: 'linear-gradient(135deg,#2563eb,#7c3aed)' }}>
              <div className="text-xs opacity-80">#{a.id} · {a.ism}</div>
              <div className="text-xl font-bold">{a.balans.toLocaleString('en-US').replace(/,/g, ' ')} so'm</div>
            </div>
          ))}
          {evs.length > 0 && (
            <div className="rounded-lg px-3 py-2 text-xs font-semibold text-white" style={{ background: evs[evs.length - 1].error ? C.red : C.green }}>
              {evs[evs.length - 1].error ? `⚠ ${evs[evs.length - 1].error}` : `✓ ${evs[evs.length - 1].lines[0]}`}
            </div>
          )}
        </div>
      )}

      {face === 'bot' && (
        <div className="mx-auto w-full max-w-[380px] space-y-2 rounded-xl border border-gray-600 p-3 text-sm" aria-label="Telegram chat">
          {evs.length === 0 && <div className="py-4 text-center opacity-60">Chat bo'sh</div>}
          {evs.map((e, i) => (
            <div key={i} className="space-y-1">
              <div className="ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm bg-blue-600 px-3 py-1.5 text-white">{botCommand(e.op)}</div>
              <div className="w-fit max-w-[85%] whitespace-pre-line rounded-xl rounded-bl-sm border border-gray-600 px-3 py-1.5">
                {e.error ? `❌ ${e.error}` : e.lines.join('\n')}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs opacity-70">Hisob holati ({bank.accs.length} ta): {bank.accs.map(a => `${a.id}=${a.balans}`).join(', ') || '—'}</p>
    </div>
  )
}

// ───────────────────────── Matn muharriri ─────────────────────────
export function EditorDevicesViz() {
  const [ed, setEd] = useState<Editor>(() => initEditor('print(a[0'))
  const [face, setFace] = useState<Face>('console')
  const [add, setAdd] = useState('])')
  const [log, setLog] = useState<string[]>(['yozildi: print(a[0'])
  const br = check(ed.text)
  const note = (s: string) => setLog(p => [...p.slice(-5), s])

  const doInsert = () => { const n = insert(ed, ed.text.length, add); setEd(n); note(`yozildi: ${n.text}`) }
  const doErase = () => { const n = erase(ed, Math.max(0, ed.text.length - 2), 2); setEd(n); note(`o'chirildi: ${n.text || '(bo\'sh)'}`) }
  const doUndo = () => { const n = undo(ed); setEd(n); note(n === ed ? 'undo: bekor qiladigan amal yo\'q' : `undo: ${n.text}`) }
  const doRedo = () => { const n = redo(ed); setEd(n); note(n === ed ? 'redo: qaytaradigan amal yo\'q' : `redo: ${n.text}`) }
  const status = br.ok ? 'qavslar: OK' : `qavslar: xato: ${br.msg}`

  return (
    <div className="viz-box not-prose">
      <div className="viz-title">Interaktiv: bitta muharrir yadrosi — uch xil qurilma</div>
      <div className="mb-3 grid gap-2" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
        <input className={inp} aria-label="Qo'shiladigan matn" value={add} onChange={e => setAdd(e.target.value)} />
        <div className="viz-btns" style={{ margin: 0 }}>
          <button type="button" onClick={doInsert}>Oxiriga yozish</button>
          <button type="button" onClick={doErase}>Oxirgi 2 belgini o'chirish</button>
          <button type="button" onClick={doUndo}>Undo</button>
          <button type="button" onClick={doRedo}>Redo</button>
        </div>
      </div>
      <div className="viz-tabs" role="tablist" aria-label="Qurilma">
        {[{ id: 'console', label: 'Konsol (C++)' }, { id: 'phone', label: 'Telefon (Izohlar)' }, { id: 'bot', label: 'Veb (brauzer)' }].map(f => (
          <button key={f.id} type="button" role="tab" aria-selected={face === f.id} className={face === f.id ? 'on' : ''} onClick={() => setFace(f.id as Face)}>{f.label}</button>
        ))}
      </div>
      {face === 'console' && (
        <pre className="overflow-x-auto rounded-lg bg-black p-3 text-xs leading-relaxed text-green-400" aria-label="Konsol">
          {log.map((l, i) => <div key={i}>{l}</div>)}
          <div className={br.ok ? '' : 'text-red-400'}>{status}  undo={ed.undo.length} redo={ed.redo.length}</div>
        </pre>
      )}
      {face === 'phone' && (
        <div className="mx-auto w-full max-w-[300px] rounded-[26px] border-4 border-gray-600 p-3" aria-label="Telefon ekrani">
          <div className="mb-2 flex items-center justify-between text-xs font-bold">
            <span>📝 Izoh</span>
            <span>
              <button type="button" aria-label="Orqaga (undo)" disabled={!ed.undo.length} onClick={doUndo} className="px-2 text-base disabled:opacity-30">↶</button>
              <button type="button" aria-label="Oldinga (redo)" disabled={!ed.redo.length} onClick={doRedo} className="px-2 text-base disabled:opacity-30">↷</button>
            </span>
          </div>
          <div className="min-h-[80px] rounded-lg border border-gray-600 p-2 font-mono text-sm break-all">{ed.text || <span className="opacity-40">Bo'sh</span>}</div>
          <div className="mt-2 text-xs font-semibold" style={{ color: br.ok ? C.green : C.red }}>{br.ok ? '✓ Qavslar to\'g\'ri' : `⚠ ${br.msg}`}</div>
        </div>
      )}
      {face === 'bot' && (
        <div className="rounded-lg border border-gray-600 text-sm">
          <div className="flex items-center gap-2 border-b border-gray-600 px-3 py-1.5 text-xs opacity-80">
            <span>Ctrl+Z → Undo</span><span>Ctrl+Y → Redo</span>
          </div>
          <div className="min-h-[70px] break-all p-3 font-mono">
            {ed.text}
            <span className="inline-block h-4 w-[2px] translate-y-[3px] bg-current" />
          </div>
          <div className="border-t border-gray-600 px-3 py-1.5 text-xs font-semibold" style={{ color: br.ok ? C.green : C.red }}>
            {br.ok ? 'Qavslar muvozanatda' : br.msg}
          </div>
        </div>
      )}
    </div>
  )
}
