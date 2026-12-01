// A15 vizualizatsiyasi uchun sof mantiq: qavslar muvozanatini stek yordamida qadamma-qadam tekshirish.

export type BItem = { ch: string; pos: number }   // pos — 0 dan boshlanuvchi indeks
export type BStep = {
  i: number                       // ishlanayotgan belgi indeksi (-1: boshlanish, s.length: yakun)
  stack: BItem[]                  // stek (pastdan tepaga)
  note: string
  status: 'run' | 'ok' | 'bad'
  hot: number[]                   // xato / diqqat markazidagi belgilar indekslari
}

export const MAX_LEN = 24
const OPEN = '([{'
const CLOSE = ')]}'
const matches = (o: string, c: string) => OPEN.indexOf(o) !== -1 && OPEN.indexOf(o) === CLOSE.indexOf(c)

export function bracketSteps(input: string): BStep[] {
  const s = input.slice(0, MAX_LEN)
  const steps: BStep[] = []
  let st: BItem[] = []
  const push = (i: number, note: string, status: BStep['status'], hot: number[] = []) =>
    steps.push({ i, stack: st.slice(), note, status, hot })

  if (s.length === 0) {
    push(0, "Bo'sh satr: tekshiradigan qavs yo'q, stek bo'sh — qavslar muvozanatda (true).", 'ok')
    return steps
  }
  push(-1, "Boshlanish: stek bo'sh. Satrni chapdan o'ngga, belgima-belgi o'qiymiz.", 'run')

  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (OPEN.indexOf(c) !== -1) {
      st = [...st, { ch: c, pos: i }]
      push(i, `'${c}' — ochuvchi qavs: stekka joylaymiz (push). Kutilmoqda: unga mos yopuvchi qavs.`, 'run', [i])
    } else if (CLOSE.indexOf(c) !== -1) {
      if (st.length === 0) {
        push(i, `'${c}' — yopuvchi qavs, lekin stek bo'sh: unga juft ochuvchi qavs yo'q → muvozanat BUZILGAN (false).`, 'bad', [i])
        return steps
      }
      const top = st[st.length - 1]
      if (matches(top.ch, c)) {
        st = st.slice(0, -1)
        push(i, `'${c}' — yopuvchi qavs. Stek tepasi '${top.ch}' — bu juft! Uni stekdan chiqaramiz (pop).`, 'run', [i, top.pos])
      } else {
        push(i, `'${c}' — yopuvchi qavs, lekin stek tepasi '${top.ch}' (${top.pos + 1}-pozitsiya): juft emas → muvozanat BUZILGAN (false). Eng oxirgi ochilgan qavs birinchi yopilishi kerak edi.`, 'bad', [i, top.pos])
        return steps
      }
    } else {
      push(i, `'${c}' — qavs emas: e'tiborsiz qoldiramiz.`, 'run')
    }
  }
  if (st.length === 0) {
    push(s.length, "Satr tugadi, stek bo'sh: har bir ochuvchi qavsga juft topildi → qavslar muvozanatda (true).", 'ok')
  } else {
    push(s.length, `Satr tugadi, lekin stekda ${st.length} ta yopilmagan qavs qoldi → muvozanat BUZILGAN (false).`, 'bad', st.map(x => x.pos))
  }
  return steps
}

export const PRESETS = [
  { label: '{[()]}', value: '{[()]}' },
  { label: '([)]', value: '([)]' },
  { label: '((())', value: '((())' },
  { label: '())(', value: '())(' },
  { label: 'a*(b+c)-[d]', value: 'a*(b+c)-[d]' },
]
