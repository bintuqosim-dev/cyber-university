import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { getProjectBySlug, TRACKS, LEVELS, isTrack } from '@/lib/projects'
import { renderMarkdown } from '@/lib/markdown'
import Navbar from '@/components/Navbar'
import VizRoot from '@/components/VizRoot'
import { ChevronRight, Clock, Hammer, Star } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ProjectPage({ params }: { params: { slug: string; project: string } }) {
  if (!isTrack(params.slug)) notFound()
  const session = await getSession()
  const project = await getProjectBySlug(params.project)
  if (!project || project.track !== params.slug || project.status !== 'ready' || !project.content) notFound()

  const track = TRACKS[project.track]
  const lv = LEVELS[project.level]

  return (
    <div className="min-h-screen bg-page">
      <Navbar user={session} />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-gray-300 transition-colors">Bosh sahifa</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href="/projects" className="hover:text-gray-300 transition-colors">Loyihalar</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href={`/projects/${project.track}`} className="hover:text-gray-300 transition-colors">{track.title}</Link>
        </div>

        <div className={`bg-gradient-to-br ${track.accent} p-0.5 rounded-2xl mb-6`}>
          <div className="bg-gray-950 rounded-2xl p-6">
            <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
              <Hammer className="w-4 h-4" /> {track.title} · Loyiha {project.order_num}
              {project.sample && <span className="ml-2 flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-3.5 h-3.5" /> Namunaviy loyiha</span>}
            </div>
            <h1 className="text-2xl font-bold text-fg mb-2">{project.title}</h1>
            <p className="text-gray-400 mb-4">{project.summary}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs px-2 py-0.5 rounded-full border ${lv.cls}`}>{lv.label}</span>
              <span className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" />{project.hours}</span>
              {project.topics.map(t => (
                <span key={t} className="text-[11px] text-gray-400 bg-gray-800 rounded px-1.5 py-0.5">{t}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="prose-cyber" dangerouslySetInnerHTML={{ __html: renderMarkdown(project.content) }} />
          <VizRoot />
        </div>

        <div className="mt-6">
          <Link href={`/projects/${project.track}`} className="text-blue-400 hover:text-blue-300 text-sm">← {track.title} loyihalari</Link>
        </div>
      </div>
    </div>
  )
}
