import { Redis } from '@upstash/redis'

// Amaliy topshiriqlar: alohida "assignments" kolleksiyasi (seed-assignments.js bilan to'ldiriladi).
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const redis = new Redis({ url: url ?? '', token: token ?? '' })

export type AssignmentSubject = 'fundamental' | 'algorithms'
export type AProblem = { n: number; ident: string; title: string; note: string; url: string | null; statement: string }
export type AVariant = { n: number; topic: string; problems: AProblem[] }
export type Assignment = {
  id: string
  subject: AssignmentSubject
  number: number
  title: string
  subtitle: string
  description: string
  rules: string[]
  status: 'ready' | 'soon'
  variants: AVariant[]
}
export type AssignmentMeta = Omit<Assignment, 'variants' | 'rules'> & { variantCount: number }

export const SUBJECTS: Record<AssignmentSubject, { title: string; subtitle: string; icon: string; accent: string }> = {
  fundamental: { title: 'Fundamental', subtitle: 'Dasturlash 1 · C++ asoslari', icon: '⚙️', accent: 'from-blue-500 to-cyan-500' },
  algorithms: { title: 'Algorithms', subtitle: "Ma'lumotlar tuzilmasi va algoritmlar", icon: '🧮', accent: 'from-purple-500 to-pink-500' },
}

export async function getAssignments(): Promise<Assignment[]> {
  const list = (await redis.get<Assignment[]>('assignments')) ?? []
  return list.sort((a, b) => a.subject.localeCompare(b.subject) || a.number - b.number)
}

export async function getAssignmentsMeta(): Promise<AssignmentMeta[]> {
  return (await getAssignments()).map(({ variants, rules, ...m }) => ({ ...m, variantCount: variants.length }))
}

export async function getAssignment(id: string): Promise<Assignment | undefined> {
  return (await getAssignments()).find(a => a.id === id)
}
