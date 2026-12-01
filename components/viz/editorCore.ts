// Matn muharriri namunasi: Undo/Redo (ikki stek) + qavs tekshiruvi. C++ namunasi bilan bir xil mantiq.

export type Action = { isInsert: boolean; pos: number; text: string }
export type Editor = { text: string; undo: Action[]; redo: Action[] }
export const initEditor = (text = ''): Editor => ({ text, undo: [], redo: [] })

export function insert(e: Editor, pos: number, s: string): Editor {
  const p = Math.max(0, Math.min(pos, e.text.length))
  if (!s) return e
  return { text: e.text.slice(0, p) + s + e.text.slice(p), undo: [...e.undo, { isInsert: true, pos: p, text: s }], redo: [] }
}
export function erase(e: Editor, pos: number, len: number): Editor {
  if (pos < 0 || pos >= e.text.length || len <= 0) return e
  const l = Math.min(len, e.text.length - pos)
  const removed = e.text.slice(pos, pos + l)
  return { text: e.text.slice(0, pos) + e.text.slice(pos + l), undo: [...e.undo, { isInsert: false, pos, text: removed }], redo: [] }
}
function apply(text: string, a: Action, forward: boolean): string {
  const add = forward ? a.isInsert : !a.isInsert
  return add ? text.slice(0, a.pos) + a.text + text.slice(a.pos) : text.slice(0, a.pos) + text.slice(a.pos + a.text.length)
}
export function undo(e: Editor): Editor {
  if (!e.undo.length) return e
  const a = e.undo[e.undo.length - 1]
  return { text: apply(e.text, a, false), undo: e.undo.slice(0, -1), redo: [...e.redo, a] }
}
export function redo(e: Editor): Editor {
  if (!e.redo.length) return e
  const a = e.redo[e.redo.length - 1]
  return { text: apply(e.text, a, true), undo: [...e.undo, a], redo: e.redo.slice(0, -1) }
}

// Qavslar: birinchi xatoning pozitsiyasi (0 dan) yoki null
export type BracketResult = { ok: true } | { ok: false; pos: number; msg: string }
export function check(text: string): BracketResult {
  const pair: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
  const st: { c: string; i: number }[] = []
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if ('([{'.includes(c)) st.push({ c, i })
    else if (c in pair) {
      if (!st.length) return { ok: false, pos: i, msg: `${i}-pozitsiyadagi '${c}' uchun ochuvchi qavs yo'q` }
      if (st[st.length - 1].c !== pair[c]) return { ok: false, pos: i, msg: `${i}-pozitsiyadagi '${c}' juft emas` }
      st.pop()
    }
  }
  if (st.length) { const t = st[st.length - 1]; return { ok: false, pos: t.i, msg: `${t.i}-pozitsiyadagi '${t.c}' yopilmagan` } }
  return { ok: true }
}
