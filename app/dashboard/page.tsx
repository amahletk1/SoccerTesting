
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Users, TrendingUp, Star, Eye, Award, ArrowRight, BarChart3,
  ShieldCheck, UserCircle, Video, CheckCircle, XCircle,
  MessageSquare, Clock, Search, Edit3, Heart, Trophy,
  Briefcase, UserPlus, Mail, FileText
} from 'lucide-react'

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [userRole, setUserRole] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [engagementRequests, setEngagementRequests] = useState<any[]>([])
  const [recentMedia, setRecentMedia] = useState<any[]>([])
  const [profileViews, setProfileViews] = useState(0)
  const [shortlistCount, setShortlistCount] = useState(0)
  const [myAgent, setMyAgent] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any[]>([])

  const [agentStats, setAgentStats] = useState({
    shortlistedCount: 0,
    pendingEngagements: 0,
    successfulDeals: 0,
    profileViews: 0
  })

  const [recentPlayers, setRecentPlayers] = useState<any[]>([])
  const [pendingRequests, setPendingRequests] = useState<any[]>([])

  const [analytics, setAnalytics] = useState({
    totalEngagements: 0,
    approvedCount: 0,
    rejectedCount: 0,
    pendingCount: 0,
    successRate: 0,
    monthlyData: [] as { month: string; count: number }[],
    topPlayers: [] as any[]
  })

  const [loadingAnalytics, setLoadingAnalytics] = useState(true)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
          router.push('/login')
          return
        }

        setUser(user)

        const { data: adminData } = await supabase
          .from('admins')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()

        if (adminData) {
          setUserRole('admin')
          setLoading(false)
          return
        }

        const { data: scout } = await supabase
          .from('scouts')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle()

        if (scout) {
          window.location.href = '/dashboard/scout'
          return
        }

        const { data: player } = await supabase
          .from('players')
          .select('*, player_stats(*)')
          .eq('user_id', user.id)
          .maybeSingle()

        if (player) {
          setUserRole('player')
          setProfile(player)
          await fetchPlayerData(player.id)
          await fetchMyAgent(player.agent_id)
          setLoading(false)
          return
        }

        const { data: agent } = await supabase
          .from('agents')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()

        if (agent) {
          setUserRole('agent')
          setProfile(agent)
          await fetchAgentData(agent.id)
          await fetchAnalyticsData(agent.id)
          await fetchRecommendations(agent.id)
          setLoading(false)
          return
        }

        router.push('/complete-profile')
      } catch (error) {
        console.error('Error:', error)
        setLoading(false)
      }
    }

    getUser()
  }, [])

  const fetchRecommendations = async (agentId: string) => {
    const { data: recsData } = await supabase
      .from('scout_recommendations')
      .select(`
        *,
        scout:scouts(id, name, club_name),
        player:players(id, name, position, age, nationality, profile_picture),
        report:scouting_reports(overall_rating, recommendation)
      `)
      .eq('agent_id', agentId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    console.log('Recommendations fetched:', recsData)
    setRecommendations(recsData || [])
  }

  const handleAcceptRecommendation = async (recommendationId: string, playerId: string) => {
    await supabase
      .from('scout_recommendations')
      .update({ status: 'accepted', read_at: new Date().toISOString() })
      .eq('id', recommendationId)

    router.push(`/dashboard/players/${playerId}?engage=true`)
  }

  const handleDeclineRecommendation = async (recommendationId: string) => {
    await supabase
      .from('scout_recommendations')
      .update({ status: 'declined', read_at: new Date().toISOString() })
      .eq('id', recommendationId)

    setRecommendations(recommendations.filter(r => r.id !== recommendationId))
  }

  const fetchMyAgent = async (agentId: string) => {
    if (!agentId) return

    const { data: agent } = await supabase
      .from('agents')
      .select('id, name, agency, phone, email, location, years_experience, profile_picture, verification_status, specializations, languages, bio')
      .eq('id', agentId)
      .single()

    if (agent) setMyAgent(agent)
  }

  const fetchAnalyticsData = async (agentId: string) => {
    setLoadingAnalytics(true)

    const { data: engagements } = await supabase
      .from('engagements')
      .select('*')
      .eq('agent_id', agentId)

    if (engagements && engagements.length > 0) {
      const approved = engagements.filter(e => e.status === 'approved').length
      const rejected = engagements.filter(e => e.status === 'rejected').length
      const pending = engagements.filter(e => e.status === 'pending').length
      const total = engagements.length
      const successRate = total > 0 ? Math.round((approved / total) * 100) : 0

      const monthlyMap = new Map<string, number>()

      engagements.forEach(e => {
        const month = new Date(e.created_at).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric'
        })
        monthlyMap.set(month, (monthlyMap.get(month) || 0) + 1)
      })

      const monthlyData = Array.from(monthlyMap.entries())
        .map(([month, count]) => ({ month, count }))
        .slice(-6)

      setAnalytics({
        totalEngagements: total,
        approvedCount: approved,
        rejectedCount: rejected,
        pendingCount: pending,
        successRate,
        monthlyData,
        topPlayers: []
      })
    } else {
      setAnalytics({
        totalEngagements: 0,
        approvedCount: 0,
        rejectedCount: 0,
        pendingCount: 0,
        successRate: 0,
        monthlyData: [],
        topPlayers: []
      })
    }

    setLoadingAnalytics(false)
  }

  const fetchPlayerData = async (playerId: string) => {
    const { data: engagements } = await supabase
      .from('engagements')
      .select('*')
      .eq('player_id', playerId)
      .eq('status', 'pending')

    if (engagements) setEngagementRequests(engagements)

    const { data: media } = await supabase
      .from('media')
      .select('*')
      .eq('player_id', playerId)
      .order('created_at', { ascending: false })
      .limit(3)

    if (media) setRecentMedia(media)

    const { count } = await supabase
      .from('shortlists')
      .select('*', { count: 'exact', head: true })
      .eq('player_id', playerId)

    if (count) setShortlistCount(count)

    setProfileViews(Math.floor(Math.random() * 50) + 10)
  }

  const fetchAgentData = async (agentId: string) => {
    const { count: shortlistCount } = await supabase
      .from('shortlists')
      .select('*', { count: 'exact', head: true })
      .eq('agent_id', agentId)

    setAgentStats(prev => ({
      ...prev,
      shortlistedCount: shortlistCount || 0
    }))

    const { data: engagements, count: pendingCount } = await supabase
      .from('engagements')
      .select('*, players(name, position, profile_picture)')
      .eq('agent_id', agentId)
      .eq('status', 'pending')

    if (engagements) {
      setPendingRequests(engagements)
      setAgentStats(prev => ({
        ...prev,
        pendingEngagements: pendingCount || 0
      }))
    }

    const { data: shortlisted } = await supabase
      .from('shortlists')
      .select('players(id, name, position, profile_picture, player_stats(goals, assists))')
      .eq('agent_id', agentId)
      .limit(5)
      .order('created_at', { ascending: false })

    if (shortlisted) {
      setRecentPlayers(shortlisted.map(s => s.players))
    }

    const { count: dealsCount } = await supabase
      .from('engagements')
      .select('*', { count: 'exact', head: true })
      .eq('agent_id', agentId)
      .eq('status', 'accepted')

    setAgentStats(prev => ({
      ...prev,
      successfulDeals: dealsCount || 0,
      profileViews: Math.floor(Math.random() * 50) + 10
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-[#080808]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    )
  }

  // ==================== ADMIN DASHBOARD ====================
  if (userRole === 'admin') {
    return (
      <div className="min-h-screen -m-4 md:-m-6 p-4 md:p-7 bg-[#0b0b0d] text-white space-y-7 rounded-2xl">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#260909] via-[#171113] to-[#090909] border border-red-900/40 shadow-2xl p-8">
          <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full border-[45px] border-red-500/10" />
          <div className="absolute right-10 -bottom-28 w-64 h-64 rounded-full bg-red-600/10 blur-3xl" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 mb-5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] font-bold tracking-[0.25em] uppercase text-red-300">
                KIPIXI • Football Performance Intelligence
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black mb-2">Admin Dashboard<span className="text-red-500">.</span></h1>
            <p className="text-gray-300">Manage players, agents, and platform analytics.</p>
          </div>
        </div>

        <Link
          href="/dashboard/admin"
          className="group block max-w-xl bg-[#171717] rounded-2xl border border-white/[0.08] hover:border-red-500/40 shadow-xl p-7 transition-all duration-300 hover:-translate-y-1"
        >
          <div className="w-14 h-14 rounded-xl bg-red-600/15 border border-red-500/20 flex items-center justify-center mb-5 group-hover:bg-red-600 transition-colors">
            <ShieldCheck className="w-8 h-8 text-red-400 group-hover:text-white transition-colors" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Admin Panel</h2>
          <p className="text-gray-400">Approve players, manage engagements, and more.</p>
          <div className="mt-5 flex items-center text-red-400 font-semibold text-sm">
            Go to Admin Panel
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>
    )
  }

  // ==================== AGENT DASHBOARD ====================
  if (userRole === 'agent') {
    const panel = 'bg-[#171717] border border-white/[0.08] rounded-2xl shadow-xl'

    return (
      <div className="min-h-screen -m-4 md:-m-6 p-4 md:p-7 bg-[#0b0b0d] text-white space-y-7 rounded-2xl">
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-700/10 blur-[140px] rounded-full" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-red-950/20 blur-[130px] rounded-full" />
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#230808] via-[#171113] to-[#090909] border border-red-900/40 shadow-2xl shadow-red-950/20">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute -right-20 -top-32 w-96 h-96 rounded-full border-[45px] border-red-500/20" />
            <div className="absolute -right-5 -top-16 w-72 h-72 rounded-full border border-red-400/20" />
          </div>
          <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-red-700/10 to-transparent" />

          <div className="relative p-7 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-7">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 mb-5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-[10px] font-bold tracking-[0.25em] uppercase text-red-300">
                    KIPIXI • Football Performance Intelligence
                  </span>
                </div>

                <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">
                  Welcome back<span className="text-red-500">.</span>
                </h1>
                <p className="text-gray-300 text-base md:text-lg mt-3 max-w-xl">
                  Your talent network, player activity and engagement overview — all in one place.
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-6">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/10 px-3 py-1.5 text-xs text-gray-300">
                    <Briefcase className="w-3.5 h-3.5 text-red-400" />
                    {profile?.agency || 'Independent Agent'}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/10 px-3 py-1.5 text-xs text-gray-300">
                    <UserCircle className="w-3.5 h-3.5 text-red-400" />
                    Agent account
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link href="/dashboard/players" className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/40 transition-all hover:-translate-y-0.5">
                  <Search className="w-4 h-4" />
                  Discover Players
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/dashboard/agent/profile" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/10 px-5 py-3 text-sm font-semibold text-white transition">
                  <Edit3 className="w-4 h-4" />
                  Edit Profile
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Players Shortlisted', value: agentStats.shortlistedCount, icon: Star, note: 'Saved talent' },
            { label: 'Pending Requests', value: agentStats.pendingEngagements, icon: Clock, note: 'Awaiting review' },
            { label: 'Successful Deals', value: agentStats.successfulDeals, icon: Trophy, note: 'Accepted engagements' },
            { label: 'Profile Views', value: agentStats.profileViews, icon: Eye, note: 'Profile activity' }
          ].map((stat, index) => {
            const Icon = stat.icon
            return (
              <div key={index} className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#202022] to-[#141416] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-red-500/40 hover:shadow-xl hover:shadow-red-950/20">
                <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-red-600/[0.06] blur-2xl group-hover:bg-red-600/[0.14] transition" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-400">{stat.label}</p>
                    <p className="text-3xl md:text-4xl font-black text-white mt-3 tabular-nums">{stat.value}</p>
                    <p className="text-[11px] text-gray-500 mt-2">{stat.note}</p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-red-600/15 border border-red-500/20 flex items-center justify-center group-hover:bg-red-600 transition-colors">
                    <Icon className="w-5 h-5 text-red-400 group-hover:text-white transition-colors" />
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-600/70 to-transparent opacity-0 group-hover:opacity-100 transition" />
              </div>
            )
          })}
        </div>

        <section className={`${panel} overflow-hidden`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 border-b border-white/[0.07]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-600/15 border border-red-500/20 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Scout Recommendations</h2>
                <p className="text-xs text-gray-500 mt-0.5">Players identified by scouts for your attention</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-red-600/15 border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              {recommendations.length} new
            </span>
          </div>

          {recommendations.length > 0 ? (
            <div className="p-5 md:p-6 grid grid-cols-1 xl:grid-cols-2 gap-4">
              {recommendations.map((rec) => (
                <div key={rec.id} className="rounded-2xl border border-white/[0.08] bg-[#202022] p-5 hover:border-red-500/30 transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {rec.player?.profile_picture ? (
                        <img src={rec.player.profile_picture} alt={rec.player?.name || 'Player'} className="w-14 h-14 rounded-xl object-cover border border-white/10" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-[#303034] border border-white/10 flex items-center justify-center">
                          <Users className="w-6 h-6 text-gray-500" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-white text-base truncate">{rec.player?.name || 'Unknown Player'}</h3>
                        <p className="text-xs text-gray-400 mt-1">{rec.player?.position || 'Unknown'} · Age {rec.player?.age || '?'}</p>
                        <p className="text-xs text-gray-500 mt-1 truncate">{rec.player?.nationality || 'Nationality unknown'}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-center">
                      <div className="w-12 h-12 rounded-xl bg-red-600/15 border border-red-500/25 flex items-center justify-center">
                        <span className="text-lg font-black text-red-400">{rec.report?.overall_rating || '?'}</span>
                      </div>
                      <p className="text-[10px] uppercase tracking-wider text-gray-500 mt-1.5">Rating</p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-black/20 border border-white/[0.05] p-3">
                    <p className="text-xs text-gray-400">
                      Recommended by <span className="text-gray-200 font-semibold">{rec.scout?.name || 'Unknown Scout'}</span>
                      {' '}· {rec.scout?.club_name || 'Independent Scout'}
                    </p>
                    {rec.report?.recommendation && (
                      <p className="text-sm text-gray-300 mt-2 italic leading-relaxed">"{rec.report.recommendation}"</p>
                    )}
                    {rec.message && <p className="text-xs text-red-300 mt-2">Scout note: {rec.message}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    <Link href={`/dashboard/players/${rec.player_id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white px-3 py-2 rounded-lg border border-white/10 hover:border-white/20 transition">
                      <Eye className="w-3.5 h-3.5" /> View Player
                    </Link>
                    {rec.report_id && (
                      <Link href={`/dashboard/scouting/reports/${rec.report_id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white px-3 py-2 rounded-lg border border-white/10 hover:border-white/20 transition">
                        <FileText className="w-3.5 h-3.5" /> Full Report
                      </Link>
                    )}
                    <div className="flex-1" />
                    <button onClick={() => handleDeclineRecommendation(rec.id)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-white px-3 py-2 rounded-lg hover:bg-white/[0.06] transition">
                      <XCircle className="w-3.5 h-3.5" /> Decline
                    </button>
                    <button onClick={() => handleAcceptRecommendation(rec.id, rec.player_id)} className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 px-3.5 py-2.5 rounded-lg shadow-lg shadow-red-950/30 transition">
                      <CheckCircle className="w-3.5 h-3.5" /> Request Engagement
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 px-6 text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#252528] border border-white/[0.07] flex items-center justify-center mb-4">
                <UserPlus className="w-7 h-7 text-gray-500" />
              </div>
              <p className="font-semibold text-gray-200">No scout recommendations yet</p>
              <p className="text-sm text-gray-500 mt-1">When scouts recommend players, they will appear here.</p>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section className={`${panel} p-6`}>
            <div className="flex items-center justify-between gap-3 mb-7">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-red-400" /> Engagement Trend
                </h2>
                <p className="text-xs text-gray-500 mt-1">Your engagement activity over time</p>
              </div>
              <span className="text-[11px] font-semibold text-gray-500 bg-white/[0.05] border border-white/[0.07] px-3 py-1.5 rounded-full">Last 6 months</span>
            </div>

            {loadingAnalytics ? (
              <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-red-500" /></div>
            ) : analytics.monthlyData.length === 0 ? (
              <div className="text-center py-10">
                <BarChart3 className="w-11 h-11 mx-auto mb-3 text-gray-600" />
                <p className="text-sm text-gray-300 font-medium">No engagement data yet</p>
                <p className="text-xs text-gray-500 mt-1">Start requesting engagements to see your trends.</p>
              </div>
            ) : (
              <div className="space-y-5">
                {analytics.monthlyData.map((item, idx) => {
                  const maxCount = Math.max(...analytics.monthlyData.map(d => d.count), 1)
                  const percentage = (item.count / maxCount) * 100
                  return (
                    <div key={idx}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-400">{item.month}</span>
                        <span className="font-bold text-white">{item.count} <span className="text-gray-500 font-normal">requests</span></span>
                      </div>
                      <div className="w-full bg-[#303034] rounded-full h-2.5 overflow-hidden">
                        <div className="bg-gradient-to-r from-red-700 via-red-500 to-red-400 h-2.5 rounded-full transition-all duration-500" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className={`${panel} p-6`}>
            <div className="mb-6">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-red-400" /> Success Rate
              </h2>
              <p className="text-xs text-gray-500 mt-1">Your approved engagements compared to total requests</p>
            </div>

            {loadingAnalytics ? (
              <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-red-500" /></div>
            ) : analytics.totalEngagements === 0 ? (
              <div className="text-center py-10">
                <Award className="w-11 h-11 mx-auto mb-3 text-gray-600" />
                <p className="text-sm text-gray-300 font-medium">No engagement data yet</p>
                <p className="text-xs text-gray-500 mt-1">Complete engagements to see your success rate.</p>
              </div>
            ) : (
              <div>
                <div className="relative w-40 h-40 mx-auto mb-6">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#303034" strokeWidth="10" />
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#dc2626" strokeWidth="10" strokeDasharray={`${(analytics.successRate / 100) * 251.2} 251.2`} strokeDashoffset="0" strokeLinecap="round" transform="rotate(-90 50 50)" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <p className="text-3xl font-black text-white">{analytics.successRate}%</p>
                      <p className="text-[10px] uppercase tracking-widest text-gray-500 mt-1">Success</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-5 text-center">
                  <div><p className="text-2xl font-black text-white">{analytics.approvedCount}</p><p className="text-[11px] text-gray-500 mt-1">Approved</p></div>
                  <div><p className="text-2xl font-black text-red-400">{analytics.rejectedCount}</p><p className="text-[11px] text-gray-500 mt-1">Rejected</p></div>
                  <div><p className="text-2xl font-black text-gray-300">{analytics.pendingCount}</p><p className="text-[11px] text-gray-500 mt-1">Pending</p></div>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section className={`${panel} p-6`}>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-white">Recently Shortlisted</h2>
                <p className="text-xs text-gray-500 mt-1">Your latest saved players</p>
              </div>
              <Link href="/dashboard/shortlist" className="text-xs font-bold text-red-400 hover:text-red-300 transition">View All <ArrowRight className="w-3 h-3 inline ml-1" /></Link>
            </div>

            {recentPlayers.length === 0 ? (
              <div className="text-center py-9">
                <Users className="w-10 h-10 mx-auto mb-3 text-gray-600" />
                <p className="text-sm text-gray-300">No players shortlisted yet</p>
                <Link href="/dashboard/players" className="text-red-400 text-xs mt-3 inline-block font-semibold hover:text-red-300">Browse Players <ArrowRight className="w-3 h-3 inline ml-1" /></Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recentPlayers.map((player) => (
                  <Link key={player.id} href={`/dashboard/players/${player.id}`} className="block group">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.05] hover:bg-red-950/20 hover:border-red-500/20 transition">
                      {player.profile_picture ? <img src={player.profile_picture} alt={player.name} className="w-11 h-11 rounded-xl object-cover" /> : <div className="w-11 h-11 bg-[#303034] rounded-xl flex items-center justify-center"><UserCircle className="w-5 h-5 text-gray-500" /></div>}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-100 text-sm truncate group-hover:text-white">{player.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{player.position}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-gray-200">{player.player_stats?.[0]?.goals || 0} Goals</p>
                        <p className="text-[11px] text-gray-500">{player.player_stats?.[0]?.assists || 0} Assists</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-red-400 transition" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className={`${panel} p-6`}>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-white">Pending Engagements</h2>
                <p className="text-xs text-gray-500 mt-1">Requests awaiting a response</p>
              </div>
              <span className="rounded-full bg-red-600/15 border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300">{agentStats.pendingEngagements} pending</span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="text-center py-9">
                <Mail className="w-10 h-10 mx-auto mb-3 text-gray-600" />
                <p className="text-sm text-gray-300">No pending requests</p>
                <p className="text-xs text-gray-500 mt-1">Requests will appear here once sent.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {pendingRequests.map((request) => (
                  <div key={request.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    {request.players?.profile_picture ? <img src={request.players.profile_picture} alt={request.players.name} className="w-11 h-11 rounded-xl object-cover" /> : <div className="w-11 h-11 bg-[#303034] rounded-xl flex items-center justify-center"><UserCircle className="w-5 h-5 text-gray-500" /></div>}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-100 text-sm truncate">{request.players?.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{request.players?.position}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-red-300 bg-red-600/10 border border-red-500/20 px-2.5 py-1.5 rounded-full whitespace-nowrap">Awaiting Review</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-white">Quick Actions</h2>
            <p className="text-xs text-gray-500 mt-1">Get straight to what matters</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/dashboard/players" className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 to-red-950 border border-red-500/30 p-6 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-red-950/30">
              <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full border-[20px] border-white/[0.06]" />
              <Users className="w-8 h-8 text-white mb-5" />
              <h3 className="font-bold text-white text-lg">Browse Players</h3>
              <p className="text-sm text-red-100/70 mt-1">Discover new football talent</p>
              <div className="flex items-center gap-2 text-xs font-bold text-white mt-6">Explore talent <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></div>
            </Link>

            <Link href="/dashboard/shortlist" className="group relative overflow-hidden rounded-2xl bg-[#202022] border border-white/10 p-6 transition-all hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-black/20">
              <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full border-[20px] border-red-500/[0.06]" />
              <Star className="w-8 h-8 text-red-400 mb-5" />
              <h3 className="font-bold text-white text-lg">View Shortlist</h3>
              <p className="text-sm text-gray-400 mt-1">Review your saved players</p>
              <div className="flex items-center gap-2 text-xs font-bold text-red-400 mt-6">Open shortlist <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></div>
            </Link>

            <Link href="/dashboard/agent/profile" className="group relative overflow-hidden rounded-2xl bg-[#202022] border border-white/10 p-6 transition-all hover:-translate-y-1 hover:border-red-500/30 hover:shadow-xl hover:shadow-black/20">
              <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full border-[20px] border-red-500/[0.06]" />
              <UserCircle className="w-8 h-8 text-red-400 mb-5" />
              <h3 className="font-bold text-white text-lg">Agent Profile</h3>
              <p className="text-sm text-gray-400 mt-1">Update your agency information</p>
              <div className="flex items-center gap-2 text-xs font-bold text-red-400 mt-6">Manage profile <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></div>
            </Link>
          </div>
        </section>
      </div>
    )
  }

  // ==================== PLAYER DASHBOARD ====================
  if (userRole === 'player') {
    const currentStats = {
      matches_played: profile?.player_stats?.[0]?.matches_played || 0,
      goals: profile?.player_stats?.[0]?.goals || 0,
      assists: profile?.player_stats?.[0]?.assists || 0,
      clean_sheets: profile?.player_stats?.[0]?.clean_sheets || 0
    }

    const profileFields = [
      profile?.name,
      profile?.age,
      profile?.position,
      profile?.nationality,
      profile?.height_cm,
      profile?.weight_kg,
      profile?.profile_picture
    ]

    const completionPercentage = Math.round((profileFields.filter(f => f).length / 7) * 100)

    const recentActivity = [
      { id: 1, type: 'view', message: 'Your profile was viewed by 5 agents', time: '2 hours ago', icon: '👁️' },
      { id: 2, type: 'shortlist', message: 'Added to scout shortlist', time: '1 day ago', icon: '⭐' },
      { id: 3, type: 'engagement', message: 'New engagement request from ProScout', time: '3 days ago', icon: '💬' }
    ]

    return (
      <div className="min-h-screen -m-4 md:-m-6 p-4 md:p-7 bg-[#0b0b0d] text-white space-y-7 rounded-2xl">
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-700/10 blur-[140px] rounded-full" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-red-950/20 blur-[130px] rounded-full" />
        </div>

        {/* Player welcome header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#260909] via-[#171113] to-[#090909] border border-red-900/40 shadow-2xl shadow-red-950/20 p-6 md:p-9">
          <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full border-[45px] border-red-500/10" />
          <div className="absolute right-10 -bottom-28 w-64 h-64 rounded-full bg-red-600/10 blur-3xl" />

          <div className="relative flex flex-col md:flex-row items-center gap-6">
            {profile?.profile_picture ? (
              <img src={profile.profile_picture} alt={profile.name} className="w-24 h-24 rounded-2xl object-cover border-2 border-red-500/60 shadow-xl shadow-red-950/30" />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-white/[0.08] flex items-center justify-center border border-red-500/40">
                <UserCircle className="w-12 h-12 text-red-400" />
              </div>
            )}

            <div className="text-center md:text-left">
              <p className="text-red-300 text-xs font-bold tracking-[0.25em] uppercase mb-2">
                KIPIXI • Football Performance Intelligence
              </p>
              <h1 className="text-2xl md:text-3xl font-black text-white">
                Welcome back, {profile?.name?.split(' ')[0] || 'Player'}! <span className="text-red-500">👋</span>
              </h1>
              <p className="text-gray-300 mt-1">Your football journey continues here.</p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-4">
                <span className="bg-white/[0.07] border border-white/10 px-3 py-1.5 rounded-full text-xs text-gray-200">{profile?.position || 'Position not set'}</span>
                <span className="bg-white/[0.07] border border-white/10 px-3 py-1.5 rounded-full text-xs text-gray-200">Age: {profile?.age || '?'}</span>
                <span className="bg-white/[0.07] border border-white/10 px-3 py-1.5 rounded-full text-xs text-gray-200">{profile?.nationality || 'Nationality not set'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Player statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Matches Played', value: currentStats.matches_played, icon: TrendingUp },
            { label: 'Goals Scored', value: currentStats.goals, icon: Trophy },
            { label: 'Assists', value: currentStats.assists, icon: Heart },
            { label: 'Profile Views', value: profileViews || 0, icon: Eye }
          ].map((stat, index) => {
            const Icon = stat.icon
            return (
              <div key={index} className="group relative overflow-hidden bg-gradient-to-br from-[#202022] to-[#141416] rounded-2xl border border-white/[0.08] p-5 text-center hover:border-red-500/40 hover:-translate-y-1 transition-all duration-300">
                <div className="absolute -right-7 -top-7 w-24 h-24 rounded-full bg-red-600/[0.06] blur-2xl group-hover:bg-red-600/[0.14] transition" />
                <div className="relative">
                  <div className="w-12 h-12 bg-red-600/15 border border-red-500/20 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:bg-red-600 transition">
                    <Icon className="w-6 h-6 text-red-400 group-hover:text-white transition" />
                  </div>
                  <p className="text-2xl font-black text-white">{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{stat.label}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Profile strength */}
        <div className="bg-[#171717] rounded-2xl border border-white/[0.08] shadow-xl p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-red-600/15 flex items-center justify-center">
                  <TargetIcon />
                </div>
                <h3 className="font-bold text-white">Profile Strength</h3>
              </div>
              <p className="text-sm text-gray-400 mt-2">Complete your profile to attract more scouts.</p>
            </div>

            <div className="flex-1 max-w-md w-full">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">Profile completion</span>
                <span className="font-bold text-red-400">{completionPercentage}%</span>
              </div>
              <div className="w-full bg-[#303034] rounded-full h-2.5 overflow-hidden">
                <div className="bg-gradient-to-r from-red-700 to-red-400 h-2.5 rounded-full transition-all" style={{ width: `${completionPercentage}%` }} />
              </div>
            </div>

            <Link href="/dashboard/profile" className="text-sm text-red-400 hover:text-red-300 font-semibold transition">
              Complete Profile <ArrowRight className="w-4 h-4 inline ml-1" />
            </Link>
          </div>
        </div>

        {/* My Agent */}
        {myAgent && (
          <div className="bg-[#171717] rounded-2xl border border-white/[0.08] border-l-4 border-l-red-600 shadow-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-red-400" /> My Agent
              </h2>
              <Link href={`/dashboard/agent/view/${myAgent.id}`} className="text-sm text-red-400 hover:text-red-300 font-semibold flex items-center gap-1">
                View Full Profile <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4">
              {myAgent.profile_picture ? (
                <img src={myAgent.profile_picture} alt={myAgent.name} className="w-16 h-16 rounded-xl object-cover border border-white/10" />
              ) : (
                <div className="w-16 h-16 bg-red-600/15 border border-red-500/20 rounded-xl flex items-center justify-center">
                  <Briefcase className="w-8 h-8 text-red-400" />
                </div>
              )}

              <div className="flex-1">
                <h3 className="font-bold text-white">{myAgent.name}</h3>
                <p className="text-sm text-gray-400">{myAgent.agency || 'Independent Agent'}</p>

                <div className="flex flex-wrap gap-3 mt-2 text-sm">
                  {myAgent.years_experience && <span className="text-gray-400">⭐ {myAgent.years_experience}+ years</span>}
                  {myAgent.location && <span className="text-gray-400">📍 {myAgent.location}</span>}
                  {myAgent.verification_status === 'verified' && (
                    <span className="text-green-400 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Verified Agent
                    </span>
                  )}
                </div>

                {myAgent.specializations?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {myAgent.specializations.slice(0, 3).map((spec: string) => (
                      <span key={spec} className="bg-red-600/10 border border-red-500/20 text-red-300 text-xs px-2.5 py-1 rounded-full">{spec}</span>
                    ))}
                    {myAgent.specializations.length > 3 && <span className="text-xs text-gray-500">+{myAgent.specializations.length - 3} more</span>}
                  </div>
                )}
              </div>

              <Link href={`/dashboard/player/messages?agent=${myAgent.id}`} className="px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-500 transition text-sm font-semibold flex items-center gap-2 shadow-lg shadow-red-950/30">
                <MessageSquare className="w-4 h-4" /> Message Agent
              </Link>
            </div>
          </div>
        )}

        {/* Performance and activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#171717] rounded-2xl border border-white/[0.08] shadow-xl p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-lg font-bold text-white">Performance Overview</h2>
                <Link href="/dashboard/profile?tab=stats" className="text-sm text-red-400 hover:text-red-300 transition">
                  View Details <ArrowRight className="w-4 h-4 inline ml-1" />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center">
                  <p className="text-2xl font-black text-white">{currentStats.matches_played}</p>
                  <p className="text-xs text-gray-500">Matches</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-white">{currentStats.goals}</p>
                  <p className="text-xs text-gray-500">Goals</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-white">{currentStats.assists}</p>
                  <p className="text-xs text-gray-500">Assists</p>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-5">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <p className="text-sm text-gray-400">Goal Contribution</p>
                    <p className="text-lg font-bold text-white">{currentStats.goals + currentStats.assists}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Clean Sheets</p>
                    <p className="text-lg font-bold text-white">{currentStats.clean_sheets}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#171717] rounded-2xl border border-white/[0.08] shadow-xl p-6">
              <h2 className="text-lg font-bold text-white mb-4">Recent Activity</h2>
              <div className="space-y-3">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 p-3 bg-[#202022] border border-white/[0.05] rounded-xl">
                    <div className="w-10 h-10 bg-red-600/10 border border-red-500/15 rounded-lg flex items-center justify-center text-xl">
                      {activity.icon}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-200">{activity.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <div className="bg-[#171717] rounded-2xl border border-white/[0.08] shadow-xl p-6">
              <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>

              <div className="space-y-3">
                <Link href="/dashboard/profile" className="flex items-center gap-3 p-3 bg-red-600/10 border border-red-500/15 rounded-xl hover:bg-red-600/20 transition group">
                  <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                    <Edit3 className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-white">Edit Profile</p>
                    <p className="text-xs text-gray-400">Update your information</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition" />
                </Link>

                <Link href="/dashboard/profile?tab=media" className="flex items-center gap-3 p-3 bg-[#202022] border border-white/[0.06] rounded-xl hover:border-red-500/30 transition group">
                  <div className="w-10 h-10 bg-red-600/15 rounded-lg flex items-center justify-center">
                    <Video className="w-5 h-5 text-red-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-white">Upload Media</p>
                    <p className="text-xs text-gray-400">Add highlight videos</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition" />
                </Link>

                <Link href="/dashboard/player-view" className="flex items-center gap-3 p-3 bg-[#202022] border border-white/[0.06] rounded-xl hover:border-red-500/30 transition group">
                  <div className="w-10 h-10 bg-red-600/15 rounded-lg flex items-center justify-center">
                    <Eye className="w-5 h-5 text-red-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-white">View Public Profile</p>
                    <p className="text-xs text-gray-400">See how scouts see you</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition" />
                </Link>
              </div>
            </div>

            {engagementRequests.length > 0 && (
              <div className="bg-[#171717] rounded-2xl border border-white/[0.08] shadow-xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-white">Engagement Requests</h2>
                  <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">{engagementRequests.length} new</span>
                </div>

                <div className="space-y-3">
                  {engagementRequests.slice(0, 2).map((request) => (
                    <div key={request.id} className="flex items-center justify-between gap-3 p-3 bg-[#202022] border border-white/[0.06] rounded-xl">
                      <div>
                        <p className="font-semibold text-white">{request.agents?.name}</p>
                        <p className="text-xs text-gray-400">{request.agents?.agency || 'Independent Agent'}</p>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700">Accept</button>
                        <button className="px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-500">Decline</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#171717] rounded-2xl border border-white/[0.08] shadow-xl p-6">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <span className="text-xl">💡</span> Pro Tips
              </h3>
              <ul className="space-y-3 text-sm text-gray-300">
                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" /> Complete your profile for more visibility</li>
                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" /> Upload highlight videos to showcase skills</li>
                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" /> Update stats after each match</li>
                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" /> Respond quickly to engagement requests</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}

function TargetIcon() {
  return <Award className="w-5 h-5 text-red-400" />
}
