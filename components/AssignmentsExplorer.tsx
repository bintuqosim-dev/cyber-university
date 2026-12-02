'use client'

import { useState } from 'react'
import { ChevronDown, ExternalLink, Lock, ClipboardList, Loader2 } from 'lucide-react'
import { renderMarkdown } from '@/lib/markdown'
import type { Assignment, AssignmentMeta, AssignmentSubject } from '@/lib/assignments'

type SubjectInfo = { title: string; subtitle: string; icon: string; accent: string }

export default function AssignmentsExplorer({ meta, subjects }: { meta: AssignmentMeta[]; subjects: Record<AssignmentSubject, SubjectInfo> }) {
  const keys = Object.keys(subjects) as AssignmentSubject[]
  const [subject, setSubject] = useState<AssignmentSubject>(keys[0])
  const [openId, setOpenId] = useState<string | null>(null)
  const [data, setData] = useState<Record<string, Assignment>>({})
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openVariant, setOpenVariant] = useState<number | null>(null)
  const [query, setQuery] = useState('')

  const toggle = async (m: AssignmentMeta) => {
    if (m.status !== 'ready') return
    if (openId === m.id) { setOpenId(null); return }
    setOpenId(m.id); setOpenVariant(null); setQuery(''); setError(null)
    if (data[m.id]) return
    setLoading(m.id)
    try {
      const res = await fetch(`/api/assignments?id=${encodeURIComponent(m.id)}`)
      if (!res.ok) throw new Error('Yuklab bo\'lmadi')
      const a: Assignment = await res.json()
      setData(p => ({ ...p, [m.id]: a }))
    } catch {
      setError("Topshiriqni yuklab bo'lmadi. Sahifani yangilab ko'ring.")
    } finally {
      setLoading(null)
    }
  }

  const list = meta.filter(m => m.subject === subject).sort((a, b) => a.number - b.number)

  return (
    <div className="mb-12">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        {keys.map(k => {
          const s = subjects[k]; const on = subject === k
          return (
            <button key={k} type="button" onClick={() => { setSubject(k); setOpenId(null) }} aria-pressed={on}
              className={`text-left rounded-2xl p-0.5 bg-gradient-to-br ${on ? s.accent : 'from-gray-800 to-gray-800'} transition-all`}>
              <div className={`rounded-2xl px-5 py-4 h-full ${on ? 'bg-gray-950' : 'bg-gray-900 hover:bg-gray-800/70'}`}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{s.icon}</span>
                  <div>
                    <div className={`text-lg font-bold ${on ? 'text-fg' : 'text-gray-300'}`}>{s.title}</div>
                    <div className="text-xs text-gray-400">{s.subtitle}</div>
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <div className="space-y-3">
        {list.map(m => {
          const open = openId === m.id
          const a = data[m.id]
          const ready = m.status === 'ready'
          const q = query.trim()
          const variants = a ? a.variants.filter(v => !q || String(v.n) === q) : []
          return (
            <div key={m.id} className={`rounded-xl border ${open ? 'border-blue-800/60' : 'border-gray-800'} bg-gray-900 overflow-hidden`}>
              <button type="button" onClick={() => toggle(m)} aria-expanded={open} disabled={!ready}
                className={`w-full flex items-center gap-4 px-5 py-4 text-left ${ready ? 'hover:bg-gray-800/50' : 'opacity-60 cursor-not-allowed'}`}>
                <div className="w-10 h-10 rounded-full bg-blue-900/40 border border-blue-800/50 flex items-center justify-center font-bold text-blue-400 flex-shrink-0">{m.number}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-fg">{m.title}</div>
                  <div className="text-sm text-gray-400 truncate">{m.subtitle}</div>
                </div>
                {ready
                  ? <span className="hidden sm:inline text-xs text-gray-400 bg-gray-800 rounded-full px-2.5 py-1">{m.variantCount} variant</span>
                  : <span className="flex items-center gap-1 text-xs text-gray-500 border border-dashed border-gray-700 rounded-full px-2.5 py-1"><Lock className="w-3 h-3" />Tez orada</span>}
                {ready && <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} />}
              </button>

              {!ready && (
                <div className="px-5 pb-4 -mt-1 text-sm text-gray-500 pl-[76px]">{m.description}</div>
              )}

              {open && (
                <div className="border-t border-gray-800 px-5 py-5">
                  {loading === m.id && <div className="flex items-center gap-2 text-sm text-gray-400"><Loader2 className="w-4 h-4 animate-spin" />Yuklanmoqda…</div>}
                  {error && openId === m.id && !a && <p className="text-sm text-red-400">{error}</p>}
                  {a && (
                    <>
                      <p className="text-sm text-gray-300 leading-relaxed mb-4">{a.description}</p>
                      <details className="mb-5 rounded-lg border border-gray-800 bg-gray-950/40">
                        <summary className="cursor-pointer select-none px-4 py-2.5 text-sm text-gray-300 flex items-center gap-2"><ClipboardList className="w-4 h-4" />Topshirish tartibi va baholash</summary>
                        <ul className="px-6 pb-3 pt-1 list-disc text-sm text-gray-400 space-y-1">
                          {a.rules.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      </details>

                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <h3 className="text-sm font-semibold text-fg">{a.variants.length} ta variant</h3>
                        <input value={query} onChange={e => { setQuery(e.target.value.replace(/\D/g, '')); setOpenVariant(null) }} inputMode="numeric"
                          placeholder="Variant raqami" aria-label="Variant raqamini qidirish"
                          className="w-36 rounded-md border border-gray-700 bg-transparent px-2.5 py-1 text-sm text-fg" />
                      </div>

                      <div className="space-y-2">
                        {variants.length === 0 && <p className="text-sm text-gray-500">Bunday variant yo'q.</p>}
                        {variants.map(v => {
                          const vo = openVariant === v.n || (q !== '' && variants.length === 1)
                          return (
                            <div key={v.n} className={`rounded-lg border ${vo ? 'border-blue-800/60' : 'border-gray-800'} bg-gray-950/40`}>
                              <button type="button" aria-expanded={vo} onClick={() => setOpenVariant(vo ? null : v.n)}
                                className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-800/40">
                                <span className="mt-0.5 w-8 h-8 rounded-md bg-gray-800 text-sm font-bold text-blue-300 flex items-center justify-center flex-shrink-0">{v.n}</span>
                                <span className="flex-1 min-w-0">
                                  {v.topic && <span className="block text-[11px] text-gray-500 mb-0.5">{v.topic}</span>}
                                  {v.problems.map(p => (
                                    <span key={p.n} className="block text-sm text-gray-200 truncate">
                                      {v.problems.length > 1 && <span className="text-gray-500">{p.n}. </span>}
                                      {p.ident && <span className="text-gray-500">{p.ident} · </span>}{p.title}
                                    </span>
                                  ))}
                                </span>
                                <ChevronDown className={`w-4 h-4 mt-2 text-gray-500 transition-transform flex-shrink-0 ${vo ? 'rotate-180' : ''}`} />
                              </button>
                              {vo && (
                                <div className="border-t border-gray-800 px-4 py-4 space-y-6">
                                  {v.problems.map(p => (
                                    <div key={p.n}>
                                      <div className="flex flex-wrap items-center gap-2 mb-3">
                                        <h4 className="font-semibold text-fg">{v.problems.length > 1 ? `${p.n}-masala. ` : ''}{p.ident ? `${p.ident}. ` : ''}{p.title}</h4>
                                        {p.note && <span className="text-[11px] text-yellow-400 bg-yellow-900/30 border border-yellow-800/50 rounded-full px-2 py-0.5">{p.note}</span>}
                                        {p.url && (
                                          <a href={p.url} target="_blank" rel="noopener noreferrer"
                                            className="ml-auto inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 border border-blue-800/60 rounded-md px-2.5 py-1">
                                            Saytda ochish <ExternalLink className="w-3 h-3" />
                                          </a>
                                        )}
                                      </div>
                                      <div className="prose-cyber text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.statement) }} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
