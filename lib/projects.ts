import { Redis } from '@upstash/redis'

// Loyihalar: alohida "projects" kolleksiyasi (seed-projects.js bilan to'ldiriladi).
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const redis = new Redis({ url: url ?? '', token: token ?? '' })

export type ProjectTrack = 'dsa' | 'ep'
export type Project = {
  id: number
  slug: string
  track: ProjectTrack
  order_num: number
  title: string
  summary: string
  level: 'easy' | 'medium' | 'hard'
  hours: string
  topics: string[]
  status: 'ready' | 'soon'
  sample?: boolean
  content: string
  created_at: string
}

export const TRACKS: Record<ProjectTrack, { title: string; subtitle: string; icon: string; accent: string; course: string }> = {
  dsa: { title: 'DSA', subtitle: "Ma'lumotlar tuzilmasi va algoritmlar", icon: '🧩', accent: 'from-purple-500 to-pink-500', course: 'DSA fani asosida' },
  ep: { title: 'Elementar programming', subtitle: 'Dasturlash 1 — C++ asoslari', icon: '⚙️', accent: 'from-blue-500 to-cyan-500', course: 'Dasturlash 1 (C++) asosida' },
}

export function isTrack(v: string): v is ProjectTrack {
  return v === 'dsa' || v === 'ep'
}

export const LEVELS: Record<Project['level'], { label: string; cls: string }> = {
  easy: { label: 'Oson', cls: 'text-green-400 bg-green-900/30 border-green-800/50' },
  medium: { label: "O'rta", cls: 'text-yellow-400 bg-yellow-900/30 border-yellow-800/50' },
  hard: { label: 'Qiyin', cls: 'text-red-400 bg-red-900/30 border-red-800/50' },
}

export async function getProjects(): Promise<Project[]> {
  const list = (await redis.get<Project[]>('projects')) ?? []
  return list.filter(p => isTrack(p.track)).sort((a, b) => a.order_num - b.order_num)
}

export async function getProjectBySlug(slug: string): Promise<Project | undefined> {
  return (await getProjects()).find(p => p.slug === slug)
}
