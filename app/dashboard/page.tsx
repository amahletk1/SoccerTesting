
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Users, UserCheck, TrendingUp, Calendar, Activity,
  Star, Eye, Award, Bell, ArrowRight, BarChart3,
  ShieldCheck, UserCircle, Video, Target, CheckCircle,
  XCircle, MessageSquare, Upload, Clock, Search, Edit3,
  Heart, Trophy, Briefcase, DollarSign, Zap, Flame, UserPlus,
  Mail, FileText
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

        // CHECK ADMIN FIRST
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

        // CHECK SCOUT SECOND
        const { data: scout } = await supabase
          .from('scouts')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle()

        if (scout) {
          window.location.href = '/dashboard/scout'
          return
        }

        // CHECK PLAYER THIRD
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

        // CHECK AGENT FOURTH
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
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    )
  }

  // ==================== ADMIN DASHBOARD ====================
  if (userRole === 'admin') {
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden bg-gradient-to-r from-black via-red-950 to-red-700 rounded-2xl shadow-xl p-8 text-white">
          <div className="absolute -right-10 -top-20 w-64 h-64 rounded-full bg-red-500/20 blur-3xl" />
          <div className="relative">
            <p className="text-red-300 text-xs font-bold tracking-[0.25em] uppercase mb-2">
              KIPIXI • Football Performance Intelligence
            </p>
            <h1 className="text-3xl md:text-4xl font-black mb-2">Admin Dashboard</h1>
            <p className="text-white/70">Manage players, agents, and platform analytics</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/dashboard/admin"
            className="group block bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 p-7 border border-gray-100 border-l-4 border-l-red-600"
          >
            <div className="w-14 h-14 rounded-xl bg-red-50 flex items-center justify-center mb-5 group-hover:bg-red-600 transition-colors">
              <ShieldCheck className="w-8 h-8 text-red-600 group-hover:text-white transition-colors" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Admin Panel</h2>
            <p className="text-gray-500">Approve players, manage engagements, and more</p>
            <div className="mt-5 flex items-center text-red-600 font-semibold text-sm">
              Go to Admin Panel
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>
    )
  }

  // ==================== AGENT DASHBOARD ====================
  if (userRole === 'agent') {
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden bg-gradient-to-r from-black via-red-950 to-red-700 rounded-2xl shadow-xl p-7 text-white">
          <div className="absolute -right-12 -top-20 w-72 h-72 bg-red-500/20 rounded-full blur-3xl" />
          <div className="relative">
            <p className="text-red-300 text-xs font-bold tracking-[0.25em] uppercase mb-2">
              KIPIXI • Football Performance Intelligence
            </p>
            <h1 className="text-3xl md:text-4xl font-black mb-2">Agent Dashboard</h1>
            <p className="text-white/75">Discover, evaluate, and connect with elite football talent</p>
          </div>
        </div>

        {/* Agent statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Players Shortlisted', value: agentStats.shortlistedCount, icon: Star },
            { label: 'Pending Requests', value: agentStats.pendingEngagements, icon: Clock },
            { label: 'Successful Deals', value: agentStats.successfulDeals, icon: Trophy },
            { label: 'Profile Views', value: agentStats.profileViews, icon: Eye }
          ].map((stat, index) => {
            const Icon = stat.icon
            return (
              <div key={index} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 text-center hover:shadow-lg transition">
                <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-red-50 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-red-600" />
                </div>
                <p className="text-2xl font-black text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
              </div>
            )
          })}
        </div>

        {/* Scout Recommendations */}
        {recommendations.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Scout Recommendations</h2>
              <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                {recommendations.length} new
              </span>
            </div>

            <div className="space-y-4">
              {recommendations.map((rec) => (
                <div key={rec.id} className="border border-gray-100 rounded-xl p-4 hover:border-red-200 hover:shadow-md transition">
                  <div className="flex justify-between items-start flex-wrap gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {rec.player?.profile_picture ? (
                          <img src={rec.player.profile_picture} alt={rec.player?.name || 'Player'} className="w-12 h-12 rounded-full object-cover" />
                        ) : (
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                            <Users className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <h3 className="font-bold text-lg text-gray-900">{rec.player?.name || 'Unknown Player'}</h3>
                          <p className="text-sm text-gray-500">
                            {rec.player?.position || 'Unknown'} • Age {rec.player?.age || '?'} • {rec.player?.nationality || 'Unknown'}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-gray-400 mt-3">
                        Scouted by: {rec.scout?.name || 'Unknown Scout'} ({rec.scout?.club_name || 'Independent Scout'})
                      </p>

                      {rec.report?.recommendation && (
                        <p className="text-sm text-gray-600 mt-2 italic">
                          "{rec.report.recommendation}"
                        </p>
                      )}

                      {rec.message && (
                        <p className="text-xs text-red-600 mt-2">
                          Scout note: {rec.message}
                        </p>
                      )}
                    </div>

                    <div className="text-center">
                      <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center">
                        <span className="text-xl font-black text-red-700">
                          {rec.report?.overall_rating || '?'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Rating</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
                    <Link
                      href={`/dashboard/players/${rec.player_id}`}
                      className="text-sm text-red-600 hover:text-red-800 font-medium flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      View Player
                    </Link>

                    {rec.report_id && (
                      <Link
                        href={`/dashboard/scouting/reports/${rec.report_id}`}
                        className="text-sm text-gray-700 hover:text-red-600 font-medium flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" />
                        Full Report
                      </Link>
                    )}

                    <button
                      onClick={() => handleAcceptRecommendation(rec.id, rec.player_id)}
                      className="text-sm bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-1 font-semibold"
                    >
                      <CheckCircle className="w-3 h-3" />
                      Request Engagement
                    </button>

                    <button
                      onClick={() => handleDeclineRecommendation(rec.id)}
                      className="text-sm bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition flex items-center gap-1"
                    >
                      <XCircle className="w-3 h-3" />
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {recommendations.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-red-50 flex items-center justify-center">
              <UserPlus className="w-7 h-7 text-red-300" />
            </div>
            <p className="font-semibold text-gray-700">No scout recommendations yet</p>
            <p className="text-sm text-gray-400 mt-1">When scouts recommend players, they&apos;ll appear here</p>
          </div>
        )}

        {/* Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-red-600" />
                Engagement Trend
              </h2>
              <span className="text-xs text-gray-400">Last 6 months</span>
            </div>

            {loadingAnalytics ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600" />
              </div>
            ) : analytics.monthlyData.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No engagement data yet</p>
                <p className="text-xs mt-1">Start requesting engagements to see trends</p>
              </div>
            ) : (
              <div className="space-y-4">
                {analytics.monthlyData.map((item, idx) => {
                  const maxCount = Math.max(...analytics.monthlyData.map(d => d.count), 1)
                  const percentage = (item.count / maxCount) * 100

                  return (
                    <div key={idx}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">{item.month}</span>
                        <span className="font-bold text-red-600">{item.count} requests</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2.5">
                        <div
                          className="bg-gradient-to-r from-red-500 to-red-700 h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Success Rate */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
              <Award className="w-5 h-5 text-red-600" />
              Success Rate
            </h2>

            {loadingAnalytics ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600" />
              </div>
            ) : analytics.totalEngagements === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Award className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No engagement data yet</p>
                <p className="text-xs mt-1">Complete engagements to see your success rate</p>
              </div>
            ) : (
              <div>
                <div className="relative w-40 h-40 mx-auto mb-5">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#f3f4f6" strokeWidth="12" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="12"
                      strokeDasharray={`${(analytics.successRate / 100) * 251.2} 251.2`}
                      strokeDashoffset="0"
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <p className="text-2xl font-black text-red-600">{analytics.successRate}%</p>
                      <p className="text-xs text-gray-500">Success</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center pt-4 border-t border-gray-100">
                  <div>
                    <p className="text-xl font-bold text-green-600">{analytics.approvedCount}</p>
                    <p className="text-xs text-gray-500">Approved</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-red-600">{analytics.rejectedCount}</p>
                    <p className="text-xs text-gray-500">Rejected</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-yellow-600">{analytics.pendingCount}</p>
                    <p className="text-xs text-gray-500">Pending</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent players and pending requests */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">Recently Added to Shortlist</h2>
              <Link href="/dashboard/shortlist" className="text-sm text-red-600 hover:underline">
                View All →
              </Link>
            </div>

            {recentPlayers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No players shortlisted yet</p>
                <Link href="/dashboard/players" className="text-red-600 text-sm mt-2 inline-block font-medium">
                  Browse Players →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentPlayers.map((player) => (
                  <Link key={player.id} href={`/dashboard/players/${player.id}`} className="block">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-red-50 transition">
                      {player.profile_picture ? (
                        <img src={player.profile_picture} alt={player.name} className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <UserCircle className="w-5 h-5 text-gray-500" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{player.name}</p>
                        <p className="text-sm text-gray-500">{player.position}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">{player.player_stats?.[0]?.goals || 0} Goals</p>
                        <p className="text-xs text-gray-400">{player.player_stats?.[0]?.assists || 0} Assists</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">Pending Engagement Requests</h2>
              <span className="bg-red-50 text-red-700 text-xs font-semibold px-3 py-1 rounded-full">
                {agentStats.pendingEngagements} pending
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Mail className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No pending requests</p>
                <p className="text-xs text-gray-400 mt-1">Requests will appear here once sent</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div key={request.id} className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100">
                    {request.players?.profile_picture ? (
                      <img src={request.players.profile_picture} alt={request.players.name} className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <UserCircle className="w-5 h-5 text-gray-500" />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{request.players?.name}</p>
                      <p className="text-sm text-gray-500">{request.players?.position}</p>
                    </div>
                    <span className="text-xs bg-white text-red-700 border border-red-100 px-2 py-1 rounded-full">
                      Awaiting Review
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/dashboard/players" className="group bg-red-600 hover:bg-red-700 rounded-2xl shadow-sm p-5 text-white transition">
            <Users className="w-8 h-8 mb-3 opacity-90" />
            <h3 className="font-bold">Browse Players</h3>
            <p className="text-sm text-white/75 mt-1">Discover new talent</p>
            <ArrowRight className="w-5 h-5 mt-4 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link href="/dashboard/shortlist" className="group bg-gray-900 hover:bg-black rounded-2xl shadow-sm p-5 text-white transition">
            <Star className="w-8 h-8 mb-3 opacity-90" />
            <h3 className="font-bold">View Shortlist</h3>
            <p className="text-sm text-white/75 mt-1">Review saved players</p>
            <ArrowRight className="w-5 h-5 mt-4 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link href="/dashboard/agent/profile" className="group bg-white hover:bg-red-50 rounded-2xl shadow-sm p-5 text-gray-900 border border-gray-200 hover:border-red-200 transition">
            <UserCircle className="w-8 h-8 mb-3 text-red-600" />
            <h3 className="font-bold">Complete Profile</h3>
            <p className="text-sm text-gray-500 mt-1">Update your agency info</p>
            <ArrowRight className="w-5 h-5 mt-4 text-red-600 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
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
      <div className="space-y-6">
        {/* Player welcome header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-black via-red-950 to-red-700 rounded-2xl shadow-xl p-6 md:p-8 text-white">
          <div className="absolute -right-12 -top-20 w-72 h-72 bg-red-500/20 rounded-full blur-3xl" />

          <div className="relative flex flex-col md:flex-row items-center gap-6">
            {profile?.profile_picture ? (
              <img
                src={profile.profile_picture}
                alt={profile.name}
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-xl"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center border-4 border-white">
                <UserCircle className="w-12 h-12 text-white" />
              </div>
            )}

            <div className="text-center md:text-left">
              <p className="text-red-300 text-xs font-bold tracking-[0.25em] uppercase mb-2">
                KIPIXI • Football Performance Intelligence
              </p>
              <h1 className="text-2xl md:text-3xl font-black">
                Welcome back, {profile?.name?.split(' ')[0] || 'Player'}! 👋
              </h1>
              <p className="text-white/75 mt-1">Your football journey continues here</p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-4">
                <span className="bg-white/10 border border-white/15 px-3 py-1 rounded-full text-sm">
                  {profile?.position || 'Position not set'}
                </span>
                <span className="bg-white/10 border border-white/15 px-3 py-1 rounded-full text-sm">
                  Age: {profile?.age || '?'}
                </span>
                <span className="bg-white/10 border border-white/15 px-3 py-1 rounded-full text-sm">
                  {profile?.nationality || 'Nationality not set'}
                </span>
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
              <div key={index} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 text-center hover:shadow-lg transition group">
                <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:bg-red-600 transition">
                  <Icon className="w-6 h-6 text-red-600 group-hover:text-white transition" />
                </div>
                <p className="text-2xl font-black text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
              </div>
            )
          })}
        </div>

        {/* Profile Completion */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="font-bold text-gray-900">Profile Strength</h3>
              <p className="text-sm text-gray-500">Complete your profile to attract more scouts</p>
            </div>

            <div className="flex-1 max-w-md">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Profile completion</span>
                <span className="font-bold text-red-600">{completionPercentage}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-red-500 to-red-700 h-2.5 rounded-full transition-all"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
            </div>

            <Link href="/dashboard/profile" className="text-sm text-red-600 hover:text-red-800 font-semibold">
              Complete Profile →
            </Link>
          </div>
        </div>

        {/* My Agent */}
        {myAgent && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-red-600 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-red-600" />
                My Agent
              </h2>

              <Link
                href={`/dashboard/agent/view/${myAgent.id}`}
                className="text-sm text-red-600 hover:text-red-800 font-semibold flex items-center gap-1"
              >
                View Full Profile
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4">
              {myAgent.profile_picture ? (
                <img src={myAgent.profile_picture} alt={myAgent.name} className="w-16 h-16 rounded-full object-cover" />
              ) : (
                <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
                  <Briefcase className="w-8 h-8 text-red-600" />
                </div>
              )}

              <div className="flex-1">
                <h3 className="font-bold text-gray-900">{myAgent.name}</h3>
                <p className="text-sm text-gray-500">{myAgent.agency || 'Independent Agent'}</p>

                <div className="flex flex-wrap gap-3 mt-2 text-sm">
                  {myAgent.years_experience && (
                    <span className="text-gray-600">⭐ {myAgent.years_experience}+ years</span>
                  )}
                  {myAgent.location && (
                    <span className="text-gray-600">📍 {myAgent.location}</span>
                  )}
                  {myAgent.verification_status === 'verified' && (
                    <span className="text-green-600 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Verified Agent
                    </span>
                  )}
                </div>

                {myAgent.specializations?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {myAgent.specializations.slice(0, 3).map((spec: string) => (
                      <span key={spec} className="bg-red-50 text-red-700 text-xs px-2.5 py-1 rounded-full">
                        {spec}
                      </span>
                    ))}
                    {myAgent.specializations.length > 3 && (
                      <span className="text-xs text-gray-400">
                        +{myAgent.specializations.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <Link
                href={`/dashboard/player/messages?agent=${myAgent.id}`}
                className="px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-semibold flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                Message Agent
              </Link>
            </div>
          </div>
        )}

        {/* Player dashboard columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Performance Overview */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-lg font-bold text-gray-900">Performance Overview</h2>
                <Link href="/dashboard/profile?tab=stats" className="text-sm text-red-600 hover:underline">
                  View Details →
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center">
                  <p className="text-2xl font-black text-gray-900">{currentStats.matches_played}</p>
                  <p className="text-xs text-gray-500">Matches</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-gray-900">{currentStats.goals}</p>
                  <p className="text-xs text-gray-500">Goals</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-black text-gray-900">{currentStats.assists}</p>
                  <p className="text-xs text-gray-500">Assists</p>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-5">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <p className="text-sm text-gray-500">Goal Contribution</p>
                    <p className="text-lg font-bold text-gray-900">{currentStats.goals + currentStats.assists}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Clean Sheets</p>
                    <p className="text-lg font-bold text-gray-900">{currentStats.clean_sheets}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Activity</h2>
              <div className="space-y-3">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-xl shadow-sm">
                      {activity.icon}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-700">{activity.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>

              <div className="space-y-3">
                <Link href="/dashboard/profile" className="flex items-center gap-3 p-3 bg-red-50 rounded-xl hover:bg-red-100 transition group">
                  <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                    <Edit3 className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">Edit Profile</p>
                    <p className="text-xs text-gray-500">Update your information</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition" />
                </Link>

                <Link href="/dashboard/profile?tab=media" className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-red-50 transition group">
                  <div className="w-10 h-10 bg-gray-900 rounded-lg flex items-center justify-center">
                    <Video className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">Upload Media</p>
                    <p className="text-xs text-gray-500">Add highlight videos</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition" />
                </Link>

                <Link href="/dashboard/player-view" className="flex items-center gap-3 p-3 bg-red-50 rounded-xl hover:bg-red-100 transition group">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <Eye className="w-5 h-5 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">View Public Profile</p>
                    <p className="text-xs text-gray-500">See how scouts see you</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition" />
                </Link>
              </div>
            </div>

            {/* Engagement Requests */}
            {engagementRequests.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Engagement Requests</h2>
                  <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                    {engagementRequests.length} new
                  </span>
                </div>

                <div className="space-y-3">
                  {engagementRequests.slice(0, 2).map((request) => (
                    <div key={request.id} className="flex items-center justify-between gap-3 p-3 bg-gray-50 rounded-xl">
                      <div>
                        <p className="font-semibold text-gray-900">{request.agents?.name}</p>
                        <p className="text-xs text-gray-500">{request.agents?.agency || 'Independent Agent'}</p>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700">
                          Accept
                        </button>
                        <button className="px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700">
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pro Tips */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="text-xl">💡</span>
                Pro Tips
              </h3>

              <ul className="space-y-3 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  Complete your profile for more visibility
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  Upload highlight videos to showcase skills
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  Update stats after each match
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  Respond quickly to engagement requests
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
