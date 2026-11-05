'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  FileText,
  Search,
  Star,
  Calendar,
  ChevronRight,
  Eye,
  Target,
  Activity,
  XCircle,
  Plus,
  Users,
} from 'lucide-react'

export default function MyReportsPage() {
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchReports()
  }, [])

  const fetchReports = async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const { data: scout } = await supabase
        .from('scouts')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!scout) {
        router.push('/dashboard')
        return
      }

      const { data, error } = await supabase
        .from('scouting_reports')
        .select(`
          *,
          player:players(id, name, position, age, nationality, profile_picture)
        `)
        .eq('scout_id', scout.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching reports:', error)
      } else {
        setReports(data || [])
      }
    } catch (err) {
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const getRecommendationBadge = (rec: string) => {
    switch (rec) {
      case 'sign_immediately':
        return { text: 'Sign Immediately', color: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20', icon: Target }
      case 'trial_recommended':
        return { text: 'Trial Recommended', color: 'text-sky-400 bg-sky-400/10 border-sky-400/20', icon: Activity }
      case 'monitor_further':
        return { text: 'Monitor Further', color: 'text-amber-400 bg-amber-400/10 border-amber-400/20', icon: Eye }
      default:
        return { text: 'Not Recommended', color: 'text-red-400 bg-red-400/10 border-red-400/20', icon: XCircle }
    }
  }

  const filteredReports = reports.filter((report) =>
    report.player?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 animate-spin" />
            <FileText className="absolute inset-0 m-auto h-5 w-5 text-emerald-400" />
          </div>
          {/* THIS IS THE TEXT THAT SHOULD SHOW */}
          <p className="text-sm text-slate-400">Loading your reports...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-white">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute left-[-180px] top-[-150px] h-[500px] w-[500px] rounded-full bg-emerald-500/[0.045] blur-[150px]" />
        <div className="absolute right-[-180px] top-[20%] h-[500px] w-[500px] rounded-full bg-amber-400/[0.02] blur-[150px]" />
      </div>

      <div className="mx-auto max-w-6xl px-3 py-5 sm:px-5 lg:px-6 lg:py-8">
        
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10">
                <FileText className="h-4 w-4 text-emerald-400" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                Scout Archives
              </span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              My Scouting Reports
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              Manage your player evaluations, view your ratings, and track your scouting activity.
            </p>
          </div>

          <Link
            href="/dashboard/scouting"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#061009] transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Create New Report
          </Link>
        </div>

        <div className="mb-6 relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
          <input
            type="text"
            placeholder="Search reports by player name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-white/[0.07] bg-[#0b100d] pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-emerald-500/30 focus:ring-2 focus:ring-emerald-500/10"
          />
        </div>

        {filteredReports.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.07] bg-[#0b100d] p-12 text-center shadow-xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.03]">
              <FileText className="h-7 w-7 text-slate-700" />
            </div>
            <h3 className="mt-5 text-sm font-black text-white">
              {searchTerm ? 'No reports found' : 'No reports yet'}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-600">
              {searchTerm 
                ? `We couldn't find any reports matching "${searchTerm}".`
                : 'Start scouting players and building your evaluation portfolio.'}
            </p>
            {!searchTerm && (
              <Link
                href="/dashboard/scouting"
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-5 py-2.5 text-xs font-bold text-emerald-400 transition hover:bg-white/[0.05]"
              >
                <Target className="h-4 w-4" />
                Browse Players
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredReports.map((report) => {
              const badge = getRecommendationBadge(report.recommendation)
              const BadgeIcon = badge.icon

              return (
                <div
                  key={report.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.07] bg-[#0b100d] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-500/20 hover:shadow-xl hover:shadow-emerald-950/20"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex min-w-0 items-center gap-3">
                        {report.player?.profile_picture ? (
                          <img
                            src={report.player.profile_picture}
                            alt={report.player.name}
                            className="h-12 w-12 rounded-xl object-cover ring-1 ring-white/10"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5">
                            <Users className="h-5 w-5 text-emerald-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-black text-white">
                            {report.player?.name || 'Unknown Player'}
                          </h3>
                          <p className="mt-0.5 text-[10px] text-slate-600">
                            {report.player?.position} • Age {report.player?.age || '?'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/10 bg-amber-400/5 px-2 py-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="text-xs font-black text-amber-400">
                          {report.overall_rating}/10
                        </span>
                      </div>
                    </div>

                    <div className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${badge.color}`}>
                      <BadgeIcon className="h-3 w-3" />
                      {badge.text}
                    </div>

                    {report.strengths && (
                      <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        <span className="text-emerald-400/70 font-semibold">Strengths:</span> {report.strengths}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 border-t border-white/[0.06] pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
                      <Calendar className="h-3 w-3" />
                      {new Date(report.created_at).toLocaleDateString()}
                    </div>
                    
                    <Link
                      href={`/dashboard/players/${report.player_id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 transition hover:text-emerald-300"
                    >
                      View Profile
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}