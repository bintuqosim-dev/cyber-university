import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { getProjects, TRACKS, LEVELS, isTrack } from '@/lib/projects'
import Navbar from '@/components/Navbar'
import { ChevronRight, Clock, Star } from 'lucide-react'

export const dynamic = 'force-dynamic'

// Bu sahifa kategoriya sahifasi: /projects/dsa va /projects/ep
export default async function TrackPage({ params }: { params: { slug: string } }) {
  if (!isTrack(params.slug)) notFound()
  const track = params.slug
  const info = TRACKS[track]
  const session = await getSession()
  const list = (await getProjects()).filter(p => p.track === track)
  const sample = list.find(p => p.sample)

  return (
    <div className="min-h-screen bg-page">
      <Navbar user={session} />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-gray-300 transition-colors">Bosh sahifa</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href="/projects" className="hover:text-gray-300 transition-colors">Loyihalar</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-gray-300">{info.title}</span>
        </div>

        <div className={`bg-gradient-to-br ${info.accent} p-0.5 rounded-2xl mb-8`}>
          <div className="bg-gray-950 rounded-2xl px-6 py-5 flex items-center gap-4">
            <div className="text-4xl">{info.icon}</div>
            <div>
              <h1 className="text-2xl font-bold text-fg">{info.title}</h1>
              <p className="text-sm text-gray-400">{info.subtitle} · {info.course} {list.length} ta mini-loyiha</p>
            </div>
          </div>
        </div>

        {sample && (
          <Link href={`/projects/${track}/${sample.slug}`}
            className="group block mb-8 rounded-2xl border border-yellow-700/50 bg-yellow-900/10 hover:bg-yellow-900/20 px-6 py-5 transition-colors">
            <div className="flex items-center gap-2 text-xs font-semibold text-yellow-400 mb-2">
              <Star className="w-4 h-4" /> NAMUNAVIY LOYIHA — to'liq bajarilgan, bosqichma-bosqich
            </div>
            <p className="text-lg font-semibold text-fg group-hover:text-yellow-300 transition-colors">{sample.title}</p>
            <p className="text-sm text-gray-400 mt-1">{sample.summary}</p>
            <div className="flex items-center gap-1 text-sm text-yellow-400 mt-3">Namunani ochish <ChevronRight className="w-4 h-4" /></div>
          </Link>
        )}

        <h2 className="text-lg font-bold text-fg mb-4">{list.length} ta mini-loyiha</h2>
        {list.length === 0 ? (
          <p className="text-gray-500 text-sm">Hozircha loyihalar qo'shilmagan.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {list.map(p => {
              const lv = LEVELS[p.level]
              return (
                <Link key={p.slug} href={`/projects/${track}/${p.slug}`}
                  className="group block bg-gray-900 border border-gray-800 hover:border-blue-800/60 rounded-xl px-5 py-4 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-900/40 border border-blue-800/50 flex items-center justify-center text-sm font-bold text-blue-400 flex-shrink-0">
                      {p.order_num}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-fg group-hover:text-blue-300 transition-colors">{p.title}</p>
                      <p className="text-sm text-gray-400 mt-1 leading-snug">{p.summary}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-600 group-hover:text-blue-400 transition-all group-hover:translate-x-0.5 flex-shrink-0" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-3 pl-11">
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${lv.cls}`}>{lv.label}</span>
                    <span className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" />{p.hours}</span>
                    {p.sample && <span className="text-xs px-2 py-0.5 rounded-full border text-yellow-400 bg-yellow-900/30 border-yellow-800/50">Namuna</span>}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2 pl-11">
                    {p.topics.map(tp => (
                      <span key={tp} className="text-[11px] text-gray-400 bg-gray-800 rounded px-1.5 py-0.5">{tp}</span>
                    ))}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
