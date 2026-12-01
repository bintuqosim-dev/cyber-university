// Bank namunasi: bitta "yadro" (mantiq) va uni turli qurilmalarda ko'rsatish uchun sof funksiyalar.
// Xabarlar C++ etalon (2_bank.cpp) bilan aynan bir xil.

export type Acc = { id: number; ism: string; balans: number }
export type Bank = { accs: Acc[] }
export type Op =
  | { t: 'open'; ism: string; sum: string }
  | { t: 'list' }
  | { t: 'deposit'; id: string; sum: string }
  | { t: 'withdraw'; id: string; sum: string }
  | { t: 'transfer'; from: string; to: string; sum: string }
export type Outcome = { bank: Bank; lines: string[]; error: string | null }

export const KATTA = 1000000000
export const initBank = (): Bank => ({ accs: [] })

function son(s: string, min: number, max: number): number {
  const t = s.trim()
  if (t === '') throw new Error("Bo'sh qiymat kiritib bo'lmaydi!")
  if (!/^[+-]?\d+$/.test(t)) throw new Error('Son kiriting!')
  const n = Number(t)
  if (n < min || n > max) throw new Error(`Son ${min} dan ${max} gacha bo'lishi kerak!`)
  return n
}
function topish(b: Bank, id: number): number {
  const i = b.accs.findIndex(a => a.id === id)
  if (i < 0) throw new Error("Bunday hisob raqami yo'q!")
  return i
}

// Yadro: hech qanday "ekran" haqida bilmaydi — faqat holat va matn qaytaradi.
export function run(bank: Bank, op: Op): Outcome {
  const accs = bank.accs.map(a => ({ ...a }))
  const lines: string[] = []
  try {
    switch (op.t) {
      case 'open': {
        const ism = op.ism.trim()
        if (ism === '') throw new Error("Bo'sh qiymat kiritib bo'lmaydi!")
        if (ism.includes('|')) throw new Error("'|' belgisini ishlatib bo'lmaydi!")
        const bal = son(op.sum, 0, KATTA)
        const id = accs.length ? accs[accs.length - 1].id + 1 : 1001
        accs.push({ id, ism, balans: bal })
        lines.push(`Hisob ochildi. Hisob raqami: ${id}`)
        break
      }
      case 'list':
        if (!accs.length) lines.push("Hisoblar yo'q")
        for (const a of accs) lines.push(`${a.id} | ${a.ism} | ${a.balans} so'm`)
        break
      case 'deposit': {
        const i = topish({ accs }, son(op.id, 1, KATTA))
        accs[i].balans += son(op.sum, 1, KATTA)
        lines.push(`Yangi balans: ${accs[i].balans}`)
        break
      }
      case 'withdraw': {
        const i = topish({ accs }, son(op.id, 1, KATTA))
        const s = son(op.sum, 1, KATTA)
        if (s > accs[i].balans) throw new Error('Mablag\' yetarli emas!')
        accs[i].balans -= s
        lines.push(`Yangi balans: ${accs[i].balans}`)
        break
      }
      case 'transfer': {
        const a = topish({ accs }, son(op.from, 1, KATTA))
        const b = topish({ accs }, son(op.to, 1, KATTA))
        if (a === b) throw new Error("Bir hisobning o'ziga o'tkazib bo'lmaydi!")
        const s = son(op.sum, 1, KATTA)
        if (s > accs[a].balans) throw new Error('Mablag\' yetarli emas!')
        accs[a].balans -= s
        accs[b].balans += s
        lines.push("O'tkazma bajarildi.")
        break
      }
    }
    return { bank: { accs }, lines, error: null }
  } catch (e) {
    // xato bo'lsa holat O'ZGARMAYDI (C++ dagi try/catch kabi)
    return { bank, lines: [], error: (e as Error).message }
  }
}

// Konsol ko'rinishida kiritilgan qatorlar (menyu raqami + javoblar)
export function consoleInput(op: Op): string[] {
  switch (op.t) {
    case 'open': return ['1', op.ism, op.sum]
    case 'list': return ['2']
    case 'deposit': return ['3', op.id, op.sum]
    case 'withdraw': return ['4', op.id, op.sum]
    case 'transfer': return ['5', op.from, op.to, op.sum]
  }
}

// Telegram buyrug'i: /ochish Ali 100, /royxat, /qoy 1001 30, /yech 1001 30, /otkaz 1001 1002 40
export function botCommand(op: Op): string {
  switch (op.t) {
    case 'open': return `/ochish ${op.ism} ${op.sum}`
    case 'list': return '/royxat'
    case 'deposit': return `/qoy ${op.id} ${op.sum}`
    case 'withdraw': return `/yech ${op.id} ${op.sum}`
    case 'transfer': return `/otkaz ${op.from} ${op.to} ${op.sum}`
  }
}
