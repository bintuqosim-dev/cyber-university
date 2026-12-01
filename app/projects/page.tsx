import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { getProjects, TRACKS, ProjectTrack } from '@/lib/projects'
import Navbar from '@/components/Navbar'
import { ChevronRight, Hammer, Smartphone, Star } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
  const session = await getSession()
  const projects = await getProjects()
  const tracks = Object.keys(TRACKS) as ProjectTrack[]

  return (
    <div className="min-h-screen bg-page">
      <Navbar user={session} />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-gray-300 transition-colors">Bosh sahifa</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-gray-300">Loyihalar</span>
        </div>

        <div className="mb-10">
          <h1 className="text-3xl font-bold text-fg mb-3 flex items-center gap-3">
            <Hammer className="w-8 h-8 text-blue-400" /> Loyihalar
          </h1>
          <p className="text-gray-400 max-w-3xl leading-relaxed">
            O'rgangan mavzularingizni haqiqiy mini-mahsulotga aylantiring. Har bir loyihada: topshiriq, <b>nimani bilishingiz kerakligi</b>,
            bosqichlar va GitHub portfolioga qo'yishga tayyor natija. Fanni tanlang:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tracks.map(t => {
            const info = TRACKS[t]
            const list = projects.filter(p => p.track === t)
            const sample = list.find(p => p.sample)
            return (
              <Link key={t} href={`/projects/${t}`} className={`group block bg-gradient-to-br ${info.accent} p-0.5 rounded-2xl`}>
                <div className="bg-gray-950 rounded-2xl p-6 h-full">
                  <div className="text-4xl mb-3">{info.icon}</div>
                  <h2 className="text-xl font-bold text-fg mb-1 group-hover:text-blue-300 transition-colors">{info.title}</h2>
                  <p className="text-sm text-gray-400 mb-4">{info.subtitle}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                    <span className="flex items-center gap-1"><Hammer className="w-3.5 h-3.5" />{list.length} ta mini-loyiha</span>
                    {sample && <span className="flex items-center gap-1 text-yellow-400"><Star className="w-3.5 h-3.5" />1 ta namunaviy loyiha</span>}
                    <span className="flex items-center gap-1"><Smartphone className="w-3.5 h-3.5" />turli qurilmalar uchun g'oyalar</span>
                  </div>
                  <div className="mt-5 text-sm text-blue-400 flex items-center gap-1 group-hover:gap-2 transition-all">
                    Loyihalarni ko'rish <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
