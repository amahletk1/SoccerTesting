
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Chat from '@/app/components/Chat'
import {
  MessageSquare,
  UserCircle,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Users,
  ChevronRight,
  Inbox,
  Radio,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react'

export default function AgentMessagesPage() {
  const [conversations, setConversations] = useState<any[]>([])
  const [selectedConversation, setSelectedConversation] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [agentId, setAgentId] = useState<string>('')
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState('')
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({})
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchAgentAndConversations()
  }, [])

  useEffect(() => {
    if (!agentId) return

    const channel = supabase
      .channel('messages-updates')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMessage = payload.new

          if (newMessage.sender_id !== currentUserId) {
            setUnreadCounts((prev) => ({
              ...prev,
              [newMessage.conversation_id]:
                (prev[newMessage.conversation_id] || 0) + 1,
            }))

            if (agentId) fetchConversations(agentId)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [agentId, currentUserId])

  const fetchAgentAndConversations = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    setCurrentUserId(user.id)

    const { data: agent } = await supabase
      .from('agents')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!agent) {
      router.push('/dashboard')
      return
    }

    setAgentId(agent.id)
    await fetchConversations(agent.id)
    await fetchUnreadCounts(agent.id)
  }

  const fetchConversations = async (agentId: string) => {
    setLoading(true)

    const { data } = await supabase
      .from('conversations')
      .select(`
        *,
        player:players(id, name, position, profile_picture),
        engagement:engagements(status, restriction_level)
      `)
      .eq('agent_id', agentId)
      .order('last_message_at', { ascending: false })

    if (data) {
      const convWithLastMsg = await Promise.all(
        data.map(async (conv) => {
          const { data: lastMsg } = await supabase
            .from('messages')
            .select('message, created_at')
            .eq('conversation_id', conv.id)
            .order('created_at', { ascending: false })
            .limit(1)

          return {
            ...conv,
            last_message: lastMsg?.[0]?.message || 'No messages yet',
            last_message_time: lastMsg?.[0]?.created_at,
          }
        })
      )

      setConversations(convWithLastMsg)
    }

    setLoading(false)
  }

  const fetchUnreadCounts = async (agentId: string) => {
    const { data: convs } = await supabase
      .from('conversations')
      .select('id')
      .eq('agent_id', agentId)

    if (!convs) return

    const counts: Record<string, number> = {}

    for (const conv of convs) {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conv.id)
        .eq('is_read', false)
        .neq('sender_id', currentUserId)

      if (count && count > 0) {
        counts[conv.id] = count
      }
    }

    setUnreadCounts(counts)
  }

  const markConversationAsRead = async (conversationId: string) => {
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', currentUserId)
      .eq('is_read', false)

    setUnreadCounts((prev) => ({
      ...prev,
      [conversationId]: 0,
    }))
  }

  const handleSelectConversation = async (conversation: any) => {
    setSelectedConversation(conversation)
    await markConversationAsRead(conversation.id)
  }

  const getEngagementBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return {
          text: 'Active',
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle,
        }
      case 'pending':
        return {
          text: 'Pending',
          color: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: Clock,
        }
      case 'rejected':
        return {
          text: 'Rejected',
          color: 'bg-red-50 text-red-700 border-red-200',
          icon: XCircle,
        }
      default:
        return {
          text: 'Unknown',
          color: 'bg-slate-100 text-slate-600 border-slate-200',
          icon: AlertCircle,
        }
    }
  }

  const filteredConversations = conversations.filter((conv) =>
    conv.player?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalUnread = Object.values(unreadCounts).reduce(
    (a, b) => a + b,
    0
  )

  if (loading) {
    return (
      <div className="min-h-[70vh] -m-4 md:-m-6 flex items-center justify-center bg-[#F7F7F8] text-[#171717]">
        <div className="relative flex flex-col items-center">
          <div className="absolute -inset-20 rounded-full bg-red-500/[0.09] blur-[70px]" />

          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-red-100 bg-white shadow-[0_10px_40px_rgba(220,38,38,0.12)]">
            <RefreshCw className="h-6 w-6 animate-spin text-[#DC2626]" />
          </div>

          <p className="relative mt-5 text-sm font-bold text-[#171717]">
            Loading your messages
          </p>

          <p className="relative mt-1 text-xs text-slate-500">
            Connecting to your communication hub...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-120px)] min-h-[620px] -m-4 md:-m-6 overflow-hidden bg-[#F3F3F5] text-[#171717]">

      {/* Premium background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-48 -top-48 h-[500px] w-[500px] rounded-full bg-red-500/[0.07] blur-[130px]" />
        <div className="absolute -bottom-48 -right-48 h-[500px] w-[500px] rounded-full bg-black/[0.045] blur-[130px]" />

        <div
          className="absolute inset-0 opacity-[0.018]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(0,0,0,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.5) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="relative h-full w-full max-w-[1700px] mx-auto p-3 md:p-5 lg:p-6">

        <div className="flex h-full overflow-hidden rounded-[26px] border border-[#E7E7E9] bg-white shadow-[0_25px_80px_rgba(23,23,23,0.10)]">

          {/* CONVERSATION SIDEBAR */}
          <aside className="flex w-[330px] shrink-0 flex-col border-r border-[#E8E8EA] bg-white lg:w-[380px]">

            {/* Sidebar Header */}
            <div className="relative overflow-hidden border-b border-[#292929] bg-[#171717] px-5 py-6">

              <div className="absolute -right-20 -top-24 h-52 w-52 rounded-full bg-[#DC2626]/20 blur-3xl" />
              <div className="absolute -bottom-24 -left-20 h-52 w-52 rounded-full bg-white/[0.04] blur-3xl" />

              <div className="relative">
                <div className="flex items-center justify-between gap-3">

                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] shadow-[0_6px_20px_rgba(220,38,38,0.3)]">
                      <MessageSquare className="h-5 w-5 text-white" />
                    </div>

                    <div className="min-w-0">
                      <h2 className="text-lg font-black tracking-tight text-white">
                        Messages
                      </h2>

                      <p className="mt-0.5 truncate text-[10px] font-medium tracking-wide text-white/50">
                        AGENT COMMUNICATION HUB
                      </p>
                    </div>
                  </div>

                  {totalUnread > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-red-400/30 bg-red-500/15 px-2.5 py-1.5 text-[10px] font-black text-red-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#DC2626]" />
                      {totalUnread} new
                    </span>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-2 text-[10px] font-medium text-white/60">
                  <Users className="h-3.5 w-3.5 text-[#DC2626]" />

                  <span>
                    {conversations.length} conversation
                    {conversations.length === 1 ? '' : 's'}
                  </span>

                  <span className="h-1 w-1 rounded-full bg-white/30" />

                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <Radio className="h-3 w-3" />
                    Live
                  </span>
                </div>
              </div>
            </div>

            {/* Search */}
            <div className="border-b border-[#EEEEF0] bg-white p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#999]" />

                <input
                  type="text"
                  placeholder="Search players..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E8E8EA] bg-[#F7F7F8] pl-10 pr-4 text-sm text-[#171717] outline-none transition-all placeholder:text-[#A1A1AA] focus:border-[#DC2626] focus:bg-white focus:ring-4 focus:ring-red-500/[0.07]"
                />
              </div>
            </div>

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto bg-white">

              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EAEAEA] bg-[#F7F7F8]">
                    <Inbox className="h-6 w-6 text-[#A1A1AA]" />
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-[#171717]">
                    No conversations yet
                  </h3>

                  <p className="mt-1.5 max-w-[230px] text-xs leading-5 text-[#888]">
                    {searchTerm
                      ? 'No players match your search.'
                      : 'Your player conversations will appear here.'}
                  </p>

                  {!searchTerm && (
                    <Link
                      href="/dashboard/players"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#B91C1C] hover:shadow-lg hover:shadow-red-500/20"
                    >
                      Browse Players
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  )}

                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="mt-5 text-xs font-bold text-[#DC2626] transition hover:text-red-700"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const badge = getEngagementBadge(
                    conv.engagement?.status
                  )
                  const BadgeIcon = badge.icon
                  const unreadCount = unreadCounts[conv.id] || 0
                  const isSelected =
                    selectedConversation?.id === conv.id

                  return (
                    <button
                      key={conv.id}
                      onClick={() =>
                        handleSelectConversation(conv)
                      }
                      className={`group relative w-full border-b border-[#F0F0F1] px-4 py-4 text-left transition-all duration-200 ${
                        isSelected
                          ? 'bg-[#FFF1F1]'
                          : 'hover:bg-[#FAFAFA]'
                      }`}
                    >

                      <div
                        className={`absolute bottom-0 left-0 top-0 w-[3px] bg-[#DC2626] transition-opacity ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-0'
                        }`}
                      />

                      <div className="flex items-start gap-3">

                        {/* Avatar */}
                        <div className="relative shrink-0">
                          {conv.player?.profile_picture ? (
                            <img
                              src={conv.player.profile_picture}
                              alt={
                                conv.player?.name || 'Player'
                              }
                              className={`h-11 w-11 rounded-xl object-cover transition ${
                                isSelected
                                  ? 'ring-2 ring-[#DC2626]/30'
                                  : 'ring-1 ring-[#E8E8EA] group-hover:ring-[#DC2626]/30'
                              }`}
                            />
                          ) : (
                            <div
                              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                                isSelected
                                  ? 'border-red-200 bg-red-50'
                                  : 'border-[#E8E8EA] bg-[#F5F5F6]'
                              }`}
                            >
                              <UserCircle
                                className={`h-6 w-6 ${
                                  isSelected
                                    ? 'text-[#DC2626]'
                                    : 'text-[#999]'
                                }`}
                              />
                            </div>
                          )}

                          {unreadCount > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#DC2626] px-1 text-[9px] font-black text-white shadow-sm">
                              {unreadCount > 9
                                ? '9+'
                                : unreadCount}
                            </span>
                          )}
                        </div>

                        {/* Conversation content */}
                        <div className="min-w-0 flex-1">

                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className={`truncate text-sm ${
                                unreadCount > 0
                                  ? 'font-black text-[#171717]'
                                  : 'font-semibold text-[#404040]'
                              }`}
                            >
                              {conv.player?.name}
                            </h3>

                            {conv.last_message_time && (
                              <span className="shrink-0 text-[9px] font-medium text-[#A1A1AA]">
                                {new Date(
                                  conv.last_message_time
                                ).toLocaleDateString()}
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-[10px] text-[#999]">
                            {conv.player?.position || 'Player'}
                          </p>

                          <p
                            className={`mt-2 truncate text-xs ${
                              unreadCount > 0
                                ? 'font-semibold text-[#404040]'
                                : 'text-[#888]'
                            }`}
                          >
                            {conv.last_message}
                          </p>

                          <div className="mt-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[8px] font-black uppercase tracking-wider ${badge.color}`}
                            >
                              <BadgeIcon className="h-3 w-3" />
                              {badge.text}
                            </span>
                          </div>

                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {/* Sidebar footer */}
            <div className="border-t border-[#292929] bg-[#171717] px-4 py-4">
              <div className="flex items-center gap-2 text-[9px] font-medium tracking-wide text-white/60">
                <Shield className="h-3.5 w-3.5 text-[#DC2626]" />
                KIPIXI SECURE MESSAGING

                <span className="ml-auto flex items-center gap-1.5 text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Protected
                </span>
              </div>
            </div>
          </aside>

          {/* CHAT AREA */}
          <main className="min-w-0 flex-1 bg-[#F5F5F6]">

            {selectedConversation ? (
              <Chat
                conversationId={selectedConversation.id}
                agentId={agentId}
                playerId={selectedConversation.player_id}
                currentUserId={currentUserId}
                userType="agent"
                engagementStatus={
                  selectedConversation.engagement?.status
                }
                restrictionLevel={
                  selectedConversation.engagement
                    ?.restriction_level
                }
                onClose={() => setSelectedConversation(null)}
                onMessageRead={() => {
                  fetchUnreadCounts(agentId)
                  fetchConversations(agentId)
                }}
              />
            ) : (
              <div className="relative flex h-full items-center justify-center overflow-hidden p-8">

                {/* Background glow */}
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500/[0.06] blur-[110px]" />

                <div className="relative max-w-md text-center">

                  {/* Illustration */}
                  <div className="relative mb-7 inline-flex">

                    <div className="absolute inset-[-20px] rounded-[32px] bg-red-500/[0.07] blur-2xl" />

                    <div className="relative flex h-24 w-24 items-center justify-center rounded-[28px] border border-[#E7E7E9] bg-white shadow-[0_15px_45px_rgba(0,0,0,0.08)]">
                      <MessageSquare className="h-10 w-10 text-[#DC2626]" />
                    </div>

                    <div className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl border-4 border-[#F5F5F6] bg-[#171717]">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#DC2626]" />
                    </div>
                  </div>

                  <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-white px-3 py-1.5 shadow-sm">
                    <Sparkles className="h-3 w-3 text-[#DC2626]" />
                    <span className="text-[9px] font-black uppercase tracking-[0.16em] text-[#DC2626]">
                      Communication Hub
                    </span>
                  </div>

                  <h3 className="text-2xl font-black tracking-tight text-[#171717]">
                    Select a conversation
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-[#777]">
                    Choose a player from your conversations to
                    view messages and continue your scouting
                    communication.
                  </p>

                  {conversations.length === 0 && (
                    <Link
                      href="/dashboard/players"
                      className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-xs font-black text-white shadow-lg shadow-red-500/20 transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C] hover:shadow-xl hover:shadow-red-500/25"
                    >
                      Browse Players
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  )}

                  <div className="mt-9 flex items-center justify-center gap-2 text-[9px] font-semibold uppercase tracking-widest text-[#A1A1AA]">
                    <span className="h-px w-8 bg-[#DADADD]" />
                    KIPIXI
                    <span className="h-px w-8 bg-[#DADADD]" />
                  </div>

                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
