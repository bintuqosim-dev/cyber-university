// A13 vizualizatsiyasi uchun sof mantiq: ikki tomonlama bog'langan ro'yxat operatsiyalari.
// Har bir operatsiya "reja" (Plan) bo'lib, har bir ko'rsatkich o'zgarishi alohida qadam sifatida yoziladi.
// Qadamlarning oraliq holatlarida prev/next bog'lanishlari vaqtincha mos kelmasligi mumkin — viz buni ko'rsatadi.

export type DNode = { val: number; prev: number | null; next: number | null }

export type DState = {
  nodes: Record<number, DNode>
  head: number | null
  tail: number | null
  order: number[]                       // chizmadagi joylashuv tartibi (tugun id lari)
  ptrs: Record<string, number | null>   // cur / t / n kabi vaqtinchalik ko'rsatkichlar
  floating: number[]                    // zanjirdan tashqarida (pastki qatorda) chiziladigan tugunlar
  changed: string[]                     // shu qadamda o'zgargan bog'lanishlar: "id:next", "id:prev", "head", "tail"
  nextId: number
}

export type DStep = { state: DState; line: number; note: string }
export type Plan = { name: string; code: string[]; steps: DStep[]; final: DState }
export type Result = { plan: Plan } | { error: string }

export const MAX = 7

export const CODES = {
  pushFront: [
    'Node* n = new Node(v);',
    'n->next = head;',
    'if (head) head->prev = n;',
    'else tail = n;',
    'head = n;',
  ],
  pushBack: [
    'Node* n = new Node(v);',
    'n->prev = tail;',
    'if (tail) tail->next = n;',
    'else head = n;',
    'tail = n;',
  ],
  popFront: [
    'if (!head) return;',
    'Node* t = head;',
    'head = head->next;',
    'if (head) head->prev = nullptr;',
    'else tail = nullptr;',
    'delete t;',
  ],
  popBack: [
    'if (!tail) return;',
    'Node* t = tail;',
    'tail = tail->prev;',
    'if (tail) tail->next = nullptr;',
    'else head = nullptr;',
    'delete t;',
  ],
  insertAfter: [
    'Node* cur = nodeAt(i);',
    'Node* n = new Node(v);',
    'n->next = cur->next;',
    'n->prev = cur;',
    'if (cur->next) cur->next->prev = n;',
    'else tail = n;',
    'cur->next = n;',
  ],
  removeAt: [
    'Node* t = nodeAt(i);',
    'if (t->prev) t->prev->next = t->next;',
    'else head = t->next;',
    'if (t->next) t->next->prev = t->prev;',
    'else tail = t->prev;',
    'delete t;',
  ],
  forward: [
    'Node* cur = head;',
    'while (cur) {',
    '    visit(cur->data);',
    '    cur = cur->next;',
    '}',
  ],
  backward: [
    'Node* cur = tail;',
    'while (cur) {',
    '    visit(cur->data);',
    '    cur = cur->prev;',
    '}',
  ],
}

// ───────────────────────── yordamchi funksiyalar ─────────────────────────

export function cloneState(s: DState): DState {
  const nodes: Record<number, DNode> = {}
  for (const k of Object.keys(s.nodes)) nodes[Number(k)] = { ...s.nodes[Number(k)] }
  return { nodes, head: s.head, tail: s.tail, order: s.order.slice(), ptrs: { ...s.ptrs }, floating: s.floating.slice(), changed: s.changed.slice(), nextId: s.nextId }
}

export function initialState(vals: number[]): DState {
  const nodes: Record<number, DNode> = {}
  const order: number[] = []
  vals.forEach((v, i) => {
    const id = i + 1
    nodes[id] = { val: v, prev: i > 0 ? i : null, next: i + 1 < vals.length ? i + 2 : null }
    order.push(id)
  })
  return { nodes, head: vals.length ? 1 : null, tail: vals.length ? vals.length : null, order, ptrs: {}, floating: [], changed: [], nextId: vals.length + 1 }
}

// head dan next bo'yicha yurib chiqadigan id lar (sikldan himoyalangan)
export function chainIds(s: DState): number[] {
  const res: number[] = []
  let c = s.head
  let g = 0
  while (c !== null && g++ < 50) { res.push(c); c = s.nodes[c] ? s.nodes[c].next : null }
  return res
}

export function chainVals(s: DState): number[] {
  return chainIds(s).map(id => s.nodes[id].val)
}

// "Ro'yxat to'g'ri ishlaydimi?" — head dan next bo'yicha yurib chiqilgan zanjir uchun invariantlar:
//   head.prev == null; zanjirdagi har bir A->B juftligida B.prev == A; zanjirning oxirgisi == tail va tail.next == null.
// (Zanjirdan tashqaridagi vaqtinchalik tugunlar — yangi yoki o'chirilayotgan — hisobga olinmaydi.)
export function linksOk(s: DState): boolean {
  if (s.head === null) return s.tail === null
  if (s.tail === null) return false
  if (!s.nodes[s.head] || !s.nodes[s.tail]) return false
  if (s.nodes[s.head].prev !== null) return false
  const ch = chainIds(s)
  for (let k = 1; k < ch.length; k++) {
    if (s.nodes[ch[k]].prev !== ch[k - 1]) return false
  }
  if (ch[ch.length - 1] !== s.tail) return false
  return s.nodes[s.tail].next === null
}

class Builder {
  cur: DState
  steps: DStep[] = []
  constructor(base: DState) {
    this.cur = cloneState(base)
    this.cur.ptrs = {}
    this.cur.floating = []
    this.cur.changed = []
  }
  add(line: number, note: string, fn?: (s: DState) => string[] | void) {
    this.cur.changed = []
    if (fn) {
      const ch = fn(this.cur)
      if (ch) this.cur.changed = ch
    }
    this.steps.push({ state: cloneState(this.cur), line, note })
  }
  finish(name: string, code: string[]): Result {
    const fin = cloneState(this.cur)
    fin.ptrs = {}
    fin.floating = []
    fin.changed = []
    return { plan: { name, code, steps: this.steps, final: fin } }
  }
}

const nodeIdAt = (s: DState, i: number): number => chainIds(s)[i]

// ───────────────────────── operatsiyalar ─────────────────────────

export function planPushFront(base: DState, v: number): Result {
  if (base.order.length >= MAX) return { error: `Ko'rgazma uchun ro'yxat ${MAX} ta tugundan oshmasin.` }
  const b = new Builder(base)
  const id = base.nextId
  const oldHead = base.head
  b.add(0, `Yangi tugun yaratildi: Node(${v}). Hozircha u hech narsaga ulanmagan: prev = next = null.`, s => {
    s.nodes[id] = { val: v, prev: null, next: null }
    s.order = [id, ...s.order]
    s.floating = [id]
    s.ptrs.n = id
    s.nextId = id + 1
  })
  b.add(1, `n->next = head: yangi tugun eski bosh tugunga ${oldHead === null ? '(ro\'yxat bo\'sh — null) ' : ''}qaraydi.`, s => {
    s.nodes[id].next = s.head
    return [`${id}:next`]
  })
  if (oldHead !== null) {
    b.add(2, 'head->prev = n: eski bosh tugun endi yangi tugunga QAYTIB qaraydi. Bu qadam bir tomonlama ro\'yxatda yo\'q edi!', s => {
      s.nodes[oldHead].prev = id
      return [`${oldHead}:prev`]
    })
  } else {
    b.add(3, "Ro'yxat bo'sh edi: yangi tugun ayni paytda ham bosh, ham oxirgi tugun. tail = n.", s => {
      s.tail = id
      return ['tail']
    })
  }
  b.add(4, "head = n: head yangi tugunga ko'chdi. Tugun zanjirga qo'shildi — operatsiya tugadi.", s => {
    s.head = id
    s.floating = []
    return ['head']
  })
  return b.finish("Boshiga qo'shish", CODES.pushFront)
}

export function planPushBack(base: DState, v: number): Result {
  if (base.order.length >= MAX) return { error: `Ko'rgazma uchun ro'yxat ${MAX} ta tugundan oshmasin.` }
  const b = new Builder(base)
  const id = base.nextId
  const oldTail = base.tail
  b.add(0, `Yangi tugun yaratildi: Node(${v}). Hozircha u hech narsaga ulanmagan: prev = next = null.`, s => {
    s.nodes[id] = { val: v, prev: null, next: null }
    s.order = [...s.order, id]
    s.floating = [id]
    s.ptrs.n = id
    s.nextId = id + 1
  })
  b.add(1, `n->prev = tail: yangi tugun eski oxirgi tugunga ${oldTail === null ? "(ro'yxat bo'sh — null) " : ''}QAYTIB qaraydi.`, s => {
    s.nodes[id].prev = s.tail
    return [`${id}:prev`]
  })
  if (oldTail !== null) {
    b.add(2, 'tail->next = n: eski oxirgi tugun yangi tugunga qaraydi.', s => {
      s.nodes[oldTail].next = id
      return [`${oldTail}:next`]
    })
  } else {
    b.add(3, "Ro'yxat bo'sh edi: yangi tugun ayni paytda ham bosh, ham oxirgi tugun. head = n.", s => {
      s.head = id
      return ['head']
    })
  }
  b.add(4, "tail = n: tail yangi tugunga ko'chdi — operatsiya tugadi. Oxiriga qo'shish endi O(1) (bir tomonlama ro'yxatda tail bo'lmasa O(n) edi).", s => {
    s.tail = id
    s.floating = []
    return ['tail']
  })
  return b.finish("Oxiriga qo'shish", CODES.pushBack)
}

export function planPopFront(base: DState): Result {
  if (base.head === null) return { error: "Ro'yxat bo'sh: o'chiradigan tugun yo'q (kodda `if (!head) return;`)." }
  const b = new Builder(base)
  const t = base.head
  const q = base.nodes[t].next
  b.add(0, "head null emas — ro'yxat bo'sh emas, davom etamiz.")
  b.add(1, `t = head: o'chiriladigan tugun (${base.nodes[t].val}) ni eslab qolamiz.`, s => { s.ptrs.t = t })
  b.add(2, `head = head->next: head ${q === null ? 'null ga' : `${base.nodes[q].val} ga`} ko'chdi.`, s => {
    s.head = q
    return ['head']
  })
  if (q !== null) {
    b.add(3, `head->prev = nullptr: yangi bosh tugunning prev'i eski tugunga qarab turardi — uni null qilamiz. Endi ${base.nodes[t].val} zanjirdan ajraldi.`, s => {
      s.nodes[q].prev = null
      s.floating = [t]
      return [`${q}:prev`]
    })
  } else {
    b.add(4, "Ro'yxatda bitta tugun edi: endi ro'yxat bo'sh — tail = nullptr.", s => {
      s.tail = null
      s.floating = [t]
      return ['tail']
    })
  }
  b.add(5, `delete t: ${base.nodes[t].val} tuguni xotiradan bo'shatildi.`, s => {
    delete s.nodes[t]
    s.order = s.order.filter(x => x !== t)
    s.floating = []
    delete s.ptrs.t
  })
  return b.finish("Boshdan o'chirish", CODES.popFront)
}

export function planPopBack(base: DState): Result {
  if (base.tail === null) return { error: "Ro'yxat bo'sh: o'chiradigan tugun yo'q (kodda `if (!tail) return;`)." }
  const b = new Builder(base)
  const t = base.tail
  const p = base.nodes[t].prev
  b.add(0, "tail null emas — ro'yxat bo'sh emas, davom etamiz.")
  b.add(1, `t = tail: o'chiriladigan tugun (${base.nodes[t].val}) ni eslab qolamiz.`, s => { s.ptrs.t = t })
  b.add(2, `tail = tail->prev: tail ${p === null ? 'null ga' : `${base.nodes[p].val} ga`} ko'chdi. Bir tomonlama ro'yxatda bu qadam uchun butun ro'yxatni aylanib chiqish kerak edi!`, s => {
    s.tail = p
    return ['tail']
  })
  if (p !== null) {
    b.add(3, `tail->next = nullptr: yangi oxirgi tugun endi hech narsaga ko'rsatmaydi. ${base.nodes[t].val} zanjirdan ajraldi.`, s => {
      s.nodes[p].next = null
      s.floating = [t]
      return [`${p}:next`]
    })
  } else {
    b.add(4, "Ro'yxatda bitta tugun edi: endi ro'yxat bo'sh — head = nullptr.", s => {
      s.head = null
      s.floating = [t]
      return ['head']
    })
  }
  b.add(5, `delete t: ${base.nodes[t].val} tuguni xotiradan bo'shatildi.`, s => {
    delete s.nodes[t]
    s.order = s.order.filter(x => x !== t)
    s.floating = []
    delete s.ptrs.t
  })
  return b.finish("Oxirdan o'chirish", CODES.popBack)
}

export function planInsertAfter(base: DState, i: number, v: number): Result {
  const ids = chainIds(base)
  if (ids.length === 0) return { error: "Ro'yxat bo'sh: qaysi tugundan keyin qo'shamiz? Avval boshiga yoki oxiriga qo'shing." }
  if (i < 0 || i >= ids.length) return { error: `Indeks 0 dan ${ids.length - 1} gacha bo'lishi kerak.` }
  if (base.order.length >= MAX) return { error: `Ko'rgazma uchun ro'yxat ${MAX} ta tugundan oshmasin.` }
  const b = new Builder(base)
  const cur = ids[i]
  const x = base.nodes[cur].next
  const id = base.nextId
  const hops = Math.min(i, ids.length - 1 - i)
  b.add(0, `cur = nodeAt(${i}): ${base.nodes[cur].val} tuguni topildi (ikki tomonlama ro'yxatda yaqin uchidan yuramiz: ${hops} qadam).`, s => { s.ptrs.cur = cur })
  b.add(1, `Yangi tugun yaratildi: Node(${v}). Hozircha u zanjirdan tashqarida.`, s => {
    s.nodes[id] = { val: v, prev: null, next: null }
    const pos = s.order.indexOf(cur)
    s.order = [...s.order.slice(0, pos + 1), id, ...s.order.slice(pos + 1)]
    s.floating = [id]
    s.ptrs.n = id
    s.nextId = id + 1
  })
  b.add(2, `1) n->next = cur->next: yangi tugun ${x === null ? 'null (cur oxirgi edi)' : `${base.nodes[x].val} ga`} qaraydi. TARTIB MUHIM: avval yangi tugunni ulaymiz, eski ulanishlar hali buzilmagan.`, s => {
    s.nodes[id].next = x
    return [`${id}:next`]
  })
  b.add(3, `2) n->prev = cur: yangi tugun ${base.nodes[cur].val} ga qaytib qaraydi.`, s => {
    s.nodes[id].prev = cur
    return [`${id}:prev`]
  })
  if (x !== null) {
    b.add(4, `3) cur->next->prev = n: ${base.nodes[x].val} ning prev'i endi yangi tugun. Agar bu qadam unutilsa — orqaga yurganda yangi tugun "ko'rinmay" qoladi!`, s => {
      s.nodes[x].prev = id
      return [`${x}:prev`]
    })
  } else {
    b.add(5, 'cur oxirgi tugun edi: yangi tugun ham oxirgi bo\'ladi. tail = n.', s => {
      s.tail = id
      return ['tail']
    })
  }
  b.add(6, `4) cur->next = n: ${base.nodes[cur].val} endi yangi tugunga qaraydi. Zanjir to'liq: ikki tomonlama ulanishlar mos.`, s => {
    s.nodes[cur].next = id
    s.floating = []
    return [`${cur}:next`]
  })
  return b.finish('Indeksdan keyin qo\'shish', CODES.insertAfter)
}

export function planRemoveAt(base: DState, i: number): Result {
  const ids = chainIds(base)
  if (ids.length === 0) return { error: "Ro'yxat bo'sh: o'chiradigan tugun yo'q." }
  if (i < 0 || i >= ids.length) return { error: `Indeks 0 dan ${ids.length - 1} gacha bo'lishi kerak.` }
  const b = new Builder(base)
  const t = ids[i]
  const p = base.nodes[t].prev
  const q = base.nodes[t].next
  const val = base.nodes[t].val
  const hops = Math.min(i, ids.length - 1 - i)
  b.add(0, `t = nodeAt(${i}): ${val} tuguni topildi (${hops} qadam). Muhim: bu yerda oldingi tugunni QIDIRISH shart emas — t->prev tayyor.`, s => { s.ptrs.t = t })
  if (p !== null) {
    b.add(1, `t->prev->next = t->next: ${base.nodes[p].val} endi to'g'ridan-to'g'ri ${q === null ? 'null' : base.nodes[q].val} ga qaraydi.`, s => {
      s.nodes[p].next = q
      return [`${p}:next`]
    })
  } else {
    b.add(2, `t bosh tugun edi: head = t->next (${q === null ? 'null' : base.nodes[q].val}).`, s => {
      s.head = q
      return ['head']
    })
  }
  if (q !== null) {
    b.add(3, `t->next->prev = t->prev: ${base.nodes[q].val} ning prev'i endi ${p === null ? 'null' : base.nodes[p].val}. ${val} zanjirdan ajraldi.`, s => {
      s.nodes[q].prev = p
      s.floating = [t]
      return [`${q}:prev`]
    })
  } else {
    b.add(4, `t oxirgi tugun edi: tail = t->prev (${p === null ? 'null' : base.nodes[p].val}). ${val} zanjirdan ajraldi.`, s => {
      s.tail = p
      s.floating = [t]
      return ['tail']
    })
  }
  b.add(5, `delete t: ${val} tuguni xotiradan bo'shatildi. Butun amal O(1) (tugunni topish bundan mustasno).`, s => {
    delete s.nodes[t]
    s.order = s.order.filter(x => x !== t)
    s.floating = []
    delete s.ptrs.t
  })
  return b.finish("Indeksdagi tugunni o'chirish", CODES.removeAt)
}

export function planTraverse(base: DState, backward: boolean): Result {
  const ids = chainIds(base)
  if (ids.length === 0) return { error: "Ro'yxat bo'sh: yurish uchun tugun yo'q." }
  const b = new Builder(base)
  const seq = backward ? ids.slice().reverse() : ids
  const visited: number[] = []
  b.add(0, backward ? 'cur = tail: orqaga yurish oxirgi tugundan boshlanadi. Bir tomonlama ro\'yxatda bu mumkin emas edi!' : 'cur = head: oldinga yurish bosh tugundan boshlanadi.', s => { s.ptrs.cur = seq[0] })
  seq.forEach((id, k) => {
    visited.push(base.nodes[id].val)
    b.add(k === 0 ? 2 : 3, `${k === 0 ? '' : backward ? 'cur = cur->prev. ' : 'cur = cur->next. '}visit(${base.nodes[id].val}). Ko'rilganlar: ${visited.join(', ')}`, s => { s.ptrs.cur = id })
  })
  b.add(1, `cur == null: ${backward ? 'head' : 'tail'} dan o'tib ketdik, sikl tugadi. Tartib: ${visited.join(' → ')}.`, s => { s.ptrs.cur = null })
  return b.finish(backward ? 'Orqaga yurish' : 'Oldinga yurish', backward ? CODES.backward : CODES.forward)
}
