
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
        return {
          text: 'Sign Immediately',
          color: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
          icon: Target,
        }
      case 'trial_recommended':
        return {
          text: 'Trial Recommended',
          color: 'text-sky-400 bg-sky-400/10 border-sky-400/20',
          icon: Activity,
        }
      case 'monitor_further':
        return {
          text: 'Monitor Further',
          color: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
          icon: Eye,
        }
      default:
        return {
          text: 'Not Recommended',
          color: 'text-red-400 bg-red-400/10 border-red-400/20',
          icon: XCircle,
        }
    }
  }

  const filteredReports = reports.filter((report) =>
    report.player?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#080808]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-2 border-red-500/20 border-t-red-500 animate-spin" />
            <FileText className="absolute inset-0 m-auto h-5 w-5 text-red-500" />
          </div>
          <p className="text-sm text-slate-400">
            Loading your reports...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white">

      {/* Background */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute left-[-180px] top-[-150px] h-[500px] w-[500px] rounded-full bg-red-600/[0.06] blur-[150px]" />
        <div className="absolute right-[-180px] top-[20%] h-[500px] w-[500px] rounded-full bg-red-900/[0.05] blur-[150px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-3 py-6 sm:px-5 lg:px-6 lg:py-10">

        {/* Header */}
        <div className="mb-9 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">

          <div>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/20 bg-red-600/10">
                <FileText className="h-4 w-4 text-red-500" />
              </span>

              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-500">
                Scout Archives
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              My Scouting Reports
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              Manage your player evaluations, review your ratings, and track your scouting activity.
            </p>
          </div>

          <Link
            href="/dashboard/scouting"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-950/30 transition hover:bg-red-500 hover:shadow-red-900/30"
          >
            <Plus className="h-4 w-4" />
            Create New Report
          </Link>
        </div>

        {/* Search */}
        <div className="mb-7">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

            <input
              type="text"
              placeholder="Search reports by player name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-2xl border border-white/[0.08] bg-[#111111] py-4 pl-11 pr-4 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-red-500/50 focus:ring-2 focus:ring-red-500/10"
            />
          </div>

          <div className="mt-3 flex items-center justify-between px-1">
            <p className="text-xs text-slate-500">
              {filteredReports.length} {filteredReports.length === 1 ? 'report' : 'reports'} found
            </p>

            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              KIPIXI Scouting
            </span>
          </div>
        </div>

        {/* Empty State */}
        {filteredReports.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-[#111111] px-6 py-16 text-center shadow-xl shadow-black/20">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.03]">
              <FileText className="h-7 w-7 text-slate-500" />
            </div>

            <h3 className="mt-5 text-lg font-bold text-white">
              {searchTerm ? 'No reports found' : 'No reports yet'}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
              {searchTerm
                ? `We couldn't find any reports matching "${searchTerm}".`
                : 'Start scouting players and building your evaluation portfolio.'}
            </p>

            {!searchTerm && (
              <Link
                href="/dashboard/scouting"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500"
              >
                <Target className="h-4 w-4" />
                Browse Players
              </Link>
            )}
          </div>
        ) : (

          /* Reports Grid */
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

            {filteredReports.map((report) => {
              const badge = getRecommendationBadge(report.recommendation)
              const BadgeIcon = badge.icon

              return (
                <div
                  key={report.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#111111] p-5 transition duration-300 hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-red-950/10"
                >

                  {/* Card accent */}
                  <div className="absolute left-0 top-0 h-[2px] w-0 bg-red-600 transition-all duration-300 group-hover:w-full" />

                  <div>

                    {/* Player information */}
                    <div className="mb-5 flex items-start justify-between gap-3">

                      <div className="flex min-w-0 items-center gap-3">

                        {report.player?.profile_picture ? (
                          <img
                            src={report.player.profile_picture}
                            alt={report.player.name}
                            className="h-14 w-14 rounded-2xl border border-white/10 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-red-500/20 bg-red-600/10">
                            <Users className="h-6 w-6 text-red-500" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-white">
                            {report.player?.name || 'Unknown Player'}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            {report.player?.position} • Age {report.player?.age || '?'}
                          </p>

                          {report.player?.nationality && (
                            <p className="mt-1 truncate text-[10px] text-slate-600">
                              {report.player.nationality}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Overall rating */}
                      <div className="flex shrink-0 flex-col items-center rounded-xl border border-red-500/20 bg-red-500/[0.07] px-3 py-2">
                        <Star className="mb-1 h-3.5 w-3.5 fill-red-500 text-red-500" />

                        <span className="text-lg font-black leading-none text-white">
                          {report.overall_rating}
                          <span className="text-[10px] font-semibold text-slate-500">/10</span>
                        </span>

                        <span className="mt-1 text-[8px] font-bold uppercase tracking-wider text-red-400">
                          Rating
                        </span>
                      </div>
                    </div>

                    {/* Recommendation */}
                    <div className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${badge.color}`}>
                      <BadgeIcon className="h-3.5 w-3.5" />
                      {badge.text}
                    </div>

                    {/* Strengths */}
                    {report.strengths && (
                      <div className="mt-5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.15em] text-red-400">
                          Strengths
                        </p>

                        <p className="line-clamp-3 text-xs leading-relaxed text-slate-400">
                          {report.strengths}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Card footer */}
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">

                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(report.created_at).toLocaleDateString()}
                    </div>

                    <Link
                      href={`/dashboard/players/${report.player_id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-red-500 transition hover:bg-red-500/10 hover:text-red-400"
                    >
                      View Profile
                      <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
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
