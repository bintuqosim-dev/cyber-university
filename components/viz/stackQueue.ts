// A14/A15 vizualizatsiyalari uchun sof mantiq: stek (qat'iy va dinamik massiv) va doiraviy navbat.

export type Entry = { text: string; kind: 'ok' | 'err' | 'info' }

// ───────────────────────── Stek ─────────────────────────
export type StackMode = 'fixed' | 'dual'
export type StackState = { items: number[]; cap: number; grew: { from: number; to: number } | null }

export const FIXED_CAP = 6        // A14: qat'iy hajmli massiv
export const DUAL_MAX = 8         // A15: dinamik massiv (2 -> 4 -> 8) va bog'langan ro'yxat

export const initStack = (mode: StackMode): StackState => ({ items: [], cap: mode === 'fixed' ? FIXED_CAP : 2, grew: null })

export function stackPush(s: StackState, v: number, mode: StackMode): { s: StackState; entry: Entry } {
  const n = s.items.length
  if (mode === 'fixed') {
    if (n >= s.cap) return { s: { ...s, grew: null }, entry: { text: `push(${v}) → Stack overflow: massiv to'la (${n}/${s.cap}), element qo'shib bo'lmaydi.`, kind: 'err' } }
    return { s: { ...s, items: [...s.items, v], grew: null }, entry: { text: `push(${v}): a[${n}] = ${v}, top = ${n}`, kind: 'ok' } }
  }
  if (n >= DUAL_MAX) return { s: { ...s, grew: null }, entry: { text: `Ko'rgazma uchun stek ${DUAL_MAX} ta elementdan oshmasin (haqiqiy stekda cheklov yo'q).`, kind: 'info' } }
  if (n === s.cap) {
    const to = s.cap * 2
    return {
      s: { items: [...s.items, v], cap: to, grew: { from: s.cap, to } },
      entry: { text: `push(${v}): massiv to'lgan edi (${n}/${s.cap}) → yangi massiv (capacity ${to}) yaratildi, ${n} ta element ko'chirildi. Ro'yxatda esa faqat 1 ta yangi tugun qo'shildi.`, kind: 'info' },
    }
  }
  return { s: { ...s, items: [...s.items, v], grew: null }, entry: { text: `push(${v}): massivda a[${n}] = ${v}; ro'yxatda yangi tugun boshga ulandi.`, kind: 'ok' } }
}

export function stackPop(s: StackState): { s: StackState; entry: Entry; value: number | null } {
  if (s.items.length === 0) return { s: { ...s, grew: null }, entry: { text: "pop() → Stack underflow: stek bo'sh, olib tashlaydigan element yo'q.", kind: 'err' }, value: null }
  const v = s.items[s.items.length - 1]
  return { s: { ...s, items: s.items.slice(0, -1), grew: null }, entry: { text: `pop() → ${v}: eng oxirgi qo'shilgan element chiqdi (LIFO).`, kind: 'ok' }, value: v }
}

export function stackPeek(s: StackState): Entry {
  if (s.items.length === 0) return { text: "peek() → Stack underflow: stek bo'sh.", kind: 'err' }
  return { text: `peek() → ${s.items[s.items.length - 1]} (element o'rnida qoladi).`, kind: 'ok' }
}

// ───────────────────────── Navbat ─────────────────────────
export type QMode = 'naive' | 'circular'
export type QState = { arr: (number | null)[]; head: number; count: number; mode: QMode }
export const Q_CAP = 6

export const initQueue = (mode: QMode): QState => ({ arr: Array.from({ length: Q_CAP }, () => null), head: 0, count: 0, mode })

export function qEnqueue(s: QState, v: number): { s: QState; entry: Entry } {
  if (s.mode === 'circular') {
    if (s.count === Q_CAP) return { s, entry: { text: `enqueue(${v}) → Queue overflow: navbat to'la (${s.count}/${Q_CAP}).`, kind: 'err' } }
    const idx = (s.head + s.count) % Q_CAP
    const arr = s.arr.slice(); arr[idx] = v
    const wrapped = s.head + s.count >= Q_CAP
    return { s: { ...s, arr, count: s.count + 1 }, entry: { text: `enqueue(${v}): a[(${s.head} + ${s.count}) % ${Q_CAP}] = a[${idx}]${wrapped ? " — massiv oxiridan boshiga \"aylanib\" o'tdi!" : ''}`, kind: wrapped ? 'info' : 'ok' } }
  }
  const idx = s.head + s.count
  if (idx >= Q_CAP) {
    const free = s.head  // boshidagi foydalanib bo'lmaydigan kataklar
    return { s, entry: { text: free > 0
      ? `enqueue(${v}) → "to'ldi": tail massiv oxiriga yetdi, lekin boshida ${free} ta BO'SH katak bor — oddiy massivda ularni qayta ishlatib bo'lmaydi! (yolg'on to'lish)`
      : `enqueue(${v}) → Queue overflow: navbat to'la.`, kind: 'err' } }
  }
  const arr = s.arr.slice(); arr[idx] = v
  return { s: { ...s, arr, count: s.count + 1 }, entry: { text: `enqueue(${v}): a[${s.head} + ${s.count}] = a[${idx}]`, kind: 'ok' } }
}

export function qDequeue(s: QState): { s: QState; entry: Entry; value: number | null } {
  if (s.count === 0) return { s, entry: { text: "dequeue() → Queue underflow: navbat bo'sh.", kind: 'err' }, value: null }
  const v = s.arr[s.head] as number
  const arr = s.arr.slice(); arr[s.head] = null
  const head = s.mode === 'circular' ? (s.head + 1) % Q_CAP : s.head + 1
  return { s: { ...s, arr, head, count: s.count - 1 }, entry: { text: `dequeue() → ${v}: birinchi qo'shilgan element chiqdi (FIFO). head = ${head}`, kind: 'ok' }, value: v }
}

export function qFront(s: QState): Entry {
  if (s.count === 0) return { text: "front() → Queue underflow: navbat bo'sh.", kind: 'err' }
  return { text: `front() → ${s.arr[s.head]} (a[${s.head}]), element o'rnida qoladi.`, kind: 'ok' }
}

// navbatdagi elementlar tartibi (front -> rear)
export function qItems(s: QState): number[] {
  const res: number[] = []
  for (let k = 0; k < s.count; k++) {
    const idx = s.mode === 'circular' ? (s.head + k) % Q_CAP : s.head + k
    res.push(s.arr[idx] as number)
  }
  return res
}
