// A12 vizualizatsiyasi uchun sof mantiq: bir tomonlama ro'yxat algoritmlarining qadamlari.
// Har bir qadam — "surat" (snapshot): tugunlar, next ko'rsatkichlari, nomli ko'rsatkichlar, psevdokod qatori va izoh.
// Bu fayl React'ga bog'liq emas — Node'da alohida sinab ko'rish mumkin.

export type Alg = 'delete' | 'reverse' | 'middle' | 'cycle'

export type Snap = {
  vals: number[]                         // tugun qiymatlari (indeks = chizmadagi o'rin)
  next: (number | null)[]                // next[i] = i-tugun ko'rsatayotgan tugun indeksi yoki null
  alive: boolean[]                       // o'chirilgan tugunlar false
  ptrs: Record<string, number | null>    // nomli ko'rsatkichlar: tugun indeksi yoki null
  hot: number[]                          // diqqat markazidagi tugunlar
  hotEdge: number[]                      // next-strelkasi shu qadamda o'zgargan tugunlar
  line: number                           // psevdokod qatori (-1 = hali boshlanmagan)
  note: string
  result?: 'ok' | 'bad'                  // yakuniy qadam belgisi
}

export const CODE: Record<Alg, string[]> = {
  delete: [
    'if (!head) return false;',
    'if (head->data == v) { head = head->next; return true; }',
    'Node* prev = head;',
    'while (prev->next && prev->next->data != v)',
    '    prev = prev->next;',
    'if (!prev->next) return false;',
    'Node* t = prev->next;',
    'prev->next = t->next;',
    'delete t;  return true;',
  ],
  reverse: [
    'Node* prev = nullptr;',
    'Node* cur = head;',
    'while (cur) {',
    '    Node* nxt = cur->next;',
    '    cur->next = prev;',
    '    prev = cur;  cur = nxt;',
    '}',
    'head = prev;',
  ],
  middle: [
    'Node* slow = head;  Node* fast = head;',
    'while (fast && fast->next) {',
    '    slow = slow->next;',
    '    fast = fast->next->next;',
    '}',
    'return slow;',
  ],
  cycle: [
    'Node* slow = head;  Node* fast = head;',
    'while (fast && fast->next) {',
    '    slow = slow->next;',
    '    fast = fast->next->next;',
    '    if (slow == fast) return true;',
    '}',
    'return false;',
  ],
}

export const TITLES: Record<Alg, string> = {
  delete: "Qiymat bo'yicha o'chirish",
  reverse: 'Teskari aylantirish',
  middle: "O'rta tugun (slow/fast)",
  cycle: 'Sikl aniqlash (Floyd)',
}

type State = { vals: number[]; next: (number | null)[]; alive: boolean[]; ptrs: Record<string, number | null> }

function build(vals: number[]): State {
  return {
    vals: vals.slice(),
    next: vals.map((_, i) => (i + 1 < vals.length ? i + 1 : null)),
    alive: vals.map(() => true),
    ptrs: { head: 0 },
  }
}

class Recorder {
  steps: Snap[] = []
  constructor(public st: State) {}
  push(line: number, note: string, extra: { hot?: number[]; hotEdge?: number[]; result?: 'ok' | 'bad' } = {}) {
    this.steps.push({
      vals: this.st.vals.slice(),
      next: this.st.next.slice(),
      alive: this.st.alive.slice(),
      ptrs: { ...this.st.ptrs },
      hot: extra.hot ?? [],
      hotEdge: extra.hotEdge ?? [],
      line,
      note,
      result: extra.result,
    })
  }
}

const fmt = (vals: number[], i: number | null) => (i === null ? 'null' : String(vals[i]))

// 1) Qiymat bo'yicha o'chirish
export function genDelete(vals: number[], v: number): Snap[] {
  const st = build(vals)
  const r = new Recorder(st)
  r.push(-1, `Ro'yxat tayyor. Qiymati ${v} bo'lgan birinchi tugunni o'chiramiz. «Keyingi» tugmasini bosing.`)
  r.push(0, "head null emas — ro'yxat bo'sh emas, davom etamiz.", { hot: [0] })

  if (vals[0] === v) {
    r.push(1, `head->data = ${vals[0]} = v. Bu bosh tugun: uni o'chirish uchun head ni keyingi tugunga ko'chirish yetarli.`, { hot: [0] })
    st.alive[0] = false
    st.ptrs.head = st.next[0]
    r.push(1, `head = head->next. Eski bosh tugun (${v}) xotiradan bo'shatildi (delete). Natija: true.`, { result: 'ok' })
    return r.steps
  }

  r.push(1, `head->data = ${vals[0]} ≠ ${v}: bosh tugun emas. Oldingi tugun (prev) kerak bo'ladi.`, { hot: [0] })
  st.ptrs.prev = 0
  r.push(2, 'prev = head. Bir tomonlama ro\'yxatda orqaga qaytib bo\'lmaydi, shuning uchun oldingi tugunni o\'zimiz ushlab boramiz.', { hot: [0] })

  let guard = 0
  while (guard++ < 20) {
    const j: number | null = st.next[st.ptrs.prev as number]
    if (j !== null && vals[j] !== v) {
      r.push(3, `prev->next->data = ${vals[j]} ≠ ${v}: hali topilmadi, davom etamiz.`, { hot: [j] })
      st.ptrs.prev = j
      r.push(4, `prev = prev->next. Endi prev = ${vals[j]}.`, { hot: [j] })
    } else if (j === null) {
      r.push(3, "prev->next == null: ro'yxat tugadi, qiymat topilmadi.")
      break
    } else {
      r.push(3, `prev->next->data = ${vals[j]} == ${v}: topdik! Tsikl to'xtaydi, prev o'chiriladigan tugundan bir oldinda turibdi.`, { hot: [j] })
      break
    }
  }

  const p = st.ptrs.prev as number
  const j = st.next[p]
  if (j === null) {
    r.push(5, `prev->next == null: ${v} qiymati ro'yxatda yo'q. Ro'yxat o'zgarmaydi. Natija: false.`, { result: 'bad' })
    return r.steps
  }
  r.push(5, "prev->next mavjud — o'chiriladigan tugun topildi.", { hot: [j] })
  st.ptrs.t = j
  r.push(6, `t = prev->next. t — o'chiriladigan tugun (${vals[j]}).`, { hot: [j] })
  st.next[p] = st.next[j]
  r.push(7, `prev->next = t->next: ${vals[p]} endi to'g'ridan-to'g'ri ${fmt(vals, st.next[p])} ga ulandi — ${vals[j]} "aylanib o'tildi".`, { hot: [p], hotEdge: [p] })
  st.alive[j] = false
  r.push(8, `delete t: ${vals[j]} tuguni xotiradan bo'shatildi. Natija: true.`, { result: 'ok' })
  return r.steps
}

// 2) Teskari aylantirish
export function genReverse(vals: number[]): Snap[] {
  const st = build(vals)
  const r = new Recorder(st)
  r.push(-1, "Ro'yxat tayyor. Maqsad: barcha next ko'rsatkichlarining yo'nalishini almashtirish.")
  st.ptrs = { head: 0, prev: null }
  r.push(0, 'prev = nullptr. Yangi ro\'yxatning "oxiri" shu bo\'ladi (birinchi tugun null ga qaraydi).')
  st.ptrs.cur = 0
  r.push(1, `cur = head. cur — hozir qayta bog'lanayotgan tugun (${vals[0]}).`, { hot: [0] })

  let guard = 0
  while (st.ptrs.cur !== null && guard++ < 20) {
    const c = st.ptrs.cur as number
    r.push(2, `cur != null (${vals[c]}) — sikl davom etadi.`, { hot: [c] })
    const nx = st.next[c]
    st.ptrs.nxt = nx
    r.push(3, `nxt = cur->next = ${fmt(vals, nx)}. Keyingi tugunni oldindan eslab qolamiz — aks holda uni yo'qotib qo'yamiz!`, { hot: [c] })
    st.next[c] = st.ptrs.prev as number | null
    r.push(4, `cur->next = prev: ${vals[c]} endi ${fmt(vals, st.next[c])} ga qaraydi. Strelka yo'nalishi teskarilandi.`, { hot: [c], hotEdge: [c] })
    st.ptrs.prev = c
    st.ptrs.cur = nx
    delete st.ptrs.nxt
    r.push(5, `prev = cur; cur = nxt. Ikkala ko'rsatkich bir qadam oldinga: prev = ${vals[c]}, cur = ${fmt(vals, nx)}.`, { hot: [c] })
  }
  r.push(2, 'cur == null: barcha tugunlar qayta bog\'landi, sikl tugadi.')
  st.ptrs.head = st.ptrs.prev
  delete st.ptrs.cur
  r.push(7, `head = prev: yangi bosh tugun — ${fmt(vals, st.ptrs.head as number | null)}. Ro'yxat teskari aylantirildi.`, { result: 'ok' })
  return r.steps
}

// 3) O'rta tugun
export function genMiddle(vals: number[]): Snap[] {
  const st = build(vals)
  const r = new Recorder(st)
  r.push(-1, "Ro'yxat uzunligi noma'lum deb hisoblaymiz. Bitta o'tishda o'rta tugunni topamiz: slow — 1 qadam, fast — 2 qadam.")
  st.ptrs = { head: 0, slow: 0, fast: 0 }
  r.push(0, "slow = fast = head. Ikkalasi bir joydan startga chiqdi.", { hot: [0] })

  let guard = 0
  while (guard++ < 20) {
    const f = st.ptrs.fast as number | null
    if (f !== null && st.next[f] !== null) {
      r.push(1, `fast va fast->next mavjud: sikl davom etadi.`, { hot: [f] })
      st.ptrs.slow = st.next[st.ptrs.slow as number]
      r.push(2, `slow = slow->next → ${fmt(vals, st.ptrs.slow as number | null)} (1 qadam).`, { hot: st.ptrs.slow !== null ? [st.ptrs.slow as number] : [] })
      st.ptrs.fast = st.next[st.next[f] as number]
      r.push(3, `fast = fast->next->next → ${fmt(vals, st.ptrs.fast as number | null)} (2 qadam).`, { hot: st.ptrs.fast !== null ? [st.ptrs.fast as number] : [] })
    } else {
      r.push(1, f === null ? 'fast == null: fast ro\'yxat oxiridan o\'tib ketdi — to\'xtaymiz.' : 'fast->next == null: fast oxirgi tugunda turibdi — to\'xtaymiz.')
      break
    }
  }
  const s = st.ptrs.slow as number
  r.push(5, `return slow: o'rta tugun — ${vals[s]}. fast oxiriga yetganda slow aynan o'rtada.`, { hot: [s], result: 'ok' })
  return r.steps
}

// 4) Siklni aniqlash (Floyd). cycleTo — oxirgi tugun ko'rsatadigan tugun indeksi (null = sikl yo'q)
export function genCycle(vals: number[], cycleTo: number | null): Snap[] {
  const st = build(vals)
  if (cycleTo !== null) st.next[vals.length - 1] = cycleTo
  const r = new Recorder(st)
  r.push(-1, cycleTo === null
    ? "Oddiy ro'yxat (sikl yo'q). Floyd algoritmi buni qanday bilib oladi?"
    : `Ro'yxatning oxirgi tugunidan (${vals[vals.length - 1]}) ${vals[cycleTo as number]} ga qaytuvchi strelka bor — sikl hosil bo'lgan. Floyd algoritmi uni topadi.`)
  st.ptrs = { head: 0, slow: 0, fast: 0 }
  r.push(0, 'slow = fast = head.', { hot: [0] })

  let guard = 0
  while (guard++ < 40) {
    const f = st.ptrs.fast as number | null
    if (f !== null && st.next[f] !== null) {
      r.push(1, 'fast va fast->next mavjud: davom etamiz.', { hot: [f] })
      st.ptrs.slow = st.next[st.ptrs.slow as number]
      r.push(2, `slow = slow->next → ${fmt(vals, st.ptrs.slow as number | null)}.`, { hot: [st.ptrs.slow as number] })
      st.ptrs.fast = st.next[st.next[f] as number]
      r.push(3, `fast = fast->next->next → ${fmt(vals, st.ptrs.fast as number | null)}.`, st.ptrs.fast !== null ? { hot: [st.ptrs.fast as number] } : {})
      if (st.ptrs.slow === st.ptrs.fast) {
        r.push(4, `slow == fast (${vals[st.ptrs.slow as number]}): tez ko'rsatkich sekinini quvib yetdi — SIKL BOR. Natija: true.`, { hot: [st.ptrs.slow as number], result: 'ok' })
        return r.steps
      }
      r.push(4, `slow (${vals[st.ptrs.slow as number]}) ≠ fast (${fmt(vals, st.ptrs.fast as number | null)}): hali uchrashmadi.`)
    } else {
      r.push(1, f === null ? "fast == null: ro'yxat oxiriga yetdik." : "fast->next == null: oxirgi tugunga yetdik.")
      break
    }
  }
  r.push(6, "Ro'yxat oxiriga (null) yetdik — sikl yo'q. Natija: false.", { result: 'ok' })
  return r.steps
}

export const LIST_VALUES = {
  delete: [10, 20, 30, 40, 50],
  reverse: [1, 2, 3, 4],
  middle5: [1, 2, 3, 4, 5],
  middle6: [10, 20, 30, 40, 50, 60],
  cycle: [1, 2, 3, 4, 5, 6],
}
