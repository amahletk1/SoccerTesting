
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Camera,
  Building2,
  Phone,
  Mail,
  Globe,
  MapPin,
  Save,
  Edit2,
  X,
  User,
  Briefcase,
  Users,
  Trophy,
  Award,
  Clock,
  FileText,
  Eye,
  Shield,
  CheckCircle,
  XCircle,
  AlertCircle,
  UploadCloud,
  FileIcon,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react'

export default function AgentProfilePage() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [uploadingLicense, setUploadingLicense] = useState(false)
  const [editing, setEditing] = useState(false)
  const [clients, setClients] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  const [stats, setStats] = useState({
    totalPlayers: 0,
    successfulDeals: 0,
    activeEngagements: 0,
    profileViews: 0,
  })

  const [formData, setFormData] = useState({
    name: '',
    agency: '',
    license_number: '',
    years_experience: '',
    phone: '',
    email: '',
    website: '',
    location: '',
    bio: '',
    specializations: [] as string[],
    languages: [] as string[],
  })

  const [newDocument, setNewDocument] = useState({
    type: 'license',
    description: '',
  })

  const [newSpecialization, setNewSpecialization] = useState('')
  const [newLanguage, setNewLanguage] = useState('')

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchAgentData()
  }, [])

  const fetchAgentData = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { data: agent } = await supabase
      .from('agents')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!agent) {
      router.push('/dashboard')
      return
    }

    setProfile(agent)

    setFormData({
      name: agent.name || '',
      agency: agent.agency || '',
      license_number: agent.license_number || '',
      years_experience: agent.years_experience?.toString() || '',
      phone: agent.phone || '',
      email: agent.email || '',
      website: agent.website || '',
      location: agent.location || '',
      bio: agent.bio || '',
      specializations: agent.specializations || [],
      languages: agent.languages || [],
    })

    const { data: clientData } = await supabase
      .from('players')
      .select('id, name, position, age, profile_picture, current_club')
      .eq('agent_id', agent.id)
      .limit(5)

    if (clientData) {
      setClients(clientData)
      setStats((prev) => ({
        ...prev,
        totalPlayers: clientData.length,
      }))
    }

    const { data: docData } = await supabase
      .from('agent_documents')
      .select('*')
      .eq('agent_id', agent.id)
      .order('uploaded_at', { ascending: false })

    if (docData) setDocuments(docData)

    const { data: engagements } = await supabase
      .from('engagements')
      .select('status')
      .eq('agent_id', agent.id)

    if (engagements) {
      setStats((prev) => ({
        ...prev,
        activeEngagements: engagements.filter((e) => e.status === 'pending').length,
        successfulDeals: engagements.filter((e) => e.status === 'accepted').length,
      }))
    }

    setHasUnsavedChanges(false)
    setLoading(false)
  }

  const handleProfilePictureUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file || !profile) return

    setUploading(true)

    const fileExt = file.name.split('.').pop()
    const fileName = `${profile.id}/profile.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('agent-profiles')
      .upload(fileName, file, { upsert: true })

    if (uploadError) {
      alert('Upload error: ' + uploadError.message)
      setUploading(false)
      return
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('agent-profiles').getPublicUrl(fileName)

    await supabase
      .from('agents')
      .update({ profile_picture: publicUrl })
      .eq('id', profile.id)

    setProfile({ ...profile, profile_picture: publicUrl })
    alert('Profile picture updated!')
    setUploading(false)
  }

  const handleLicenseUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file || !profile) return

    setUploadingLicense(true)

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']

    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a PDF, JPG, or PNG file')
      setUploadingLicense(false)
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB')
      setUploadingLicense(false)
      return
    }

    const fileExt = file.name.split('.').pop()
    const fileName = `${profile.id}/license-${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('agent-documents')
      .upload(fileName, file, { upsert: true })

    if (uploadError) {
      alert('Upload error: ' + uploadError.message)
      setUploadingLicense(false)
      return
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('agent-documents').getPublicUrl(fileName)

    const { error: updateError } = await supabase
      .from('agents')
      .update({ license_document_url: publicUrl })
      .eq('id', profile.id)

    if (updateError) {
      alert('Error saving license document: ' + updateError.message)
    } else {
      setProfile({ ...profile, license_document_url: publicUrl })
      alert('License document uploaded! Awaiting verification.')
    }

    setUploadingLicense(false)
  }

  const saveProfileData = async () => {
    const { error } = await supabase
      .from('agents')
      .update({
        name: formData.name,
        agency: formData.agency,
        license_number: formData.license_number,
        years_experience: formData.years_experience
          ? parseInt(formData.years_experience)
          : null,
        phone: formData.phone,
        email: formData.email,
        website: formData.website,
        location: formData.location,
        bio: formData.bio,
        specializations: formData.specializations,
        languages: formData.languages,
      })
      .eq('id', profile.id)

    if (error) {
      alert('Error saving profile: ' + error.message)
      return false
    }

    return true
  }

  const handleDocumentUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file || !profile) return

    if (hasUnsavedChanges) {
      const confirmSave = confirm(
        'You have unsaved changes. Save before uploading document?'
      )

      if (confirmSave) {
        const saved = await saveProfileData()

        if (!saved) {
          setUploadingDoc(false)
          return
        }

        setHasUnsavedChanges(false)
        alert('Profile saved! Now uploading document...')
      } else {
        setUploadingDoc(false)
        return
      }
    }

    setUploadingDoc(true)

    const fileExt = file.name.split('.').pop()
    const fileName = `${profile.id}/documents/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('agent-documents')
      .upload(fileName, file)

    if (uploadError) {
      alert('Upload error: ' + uploadError.message)
      setUploadingDoc(false)
      return
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('agent-documents').getPublicUrl(fileName)

    await supabase.from('agent_documents').insert({
      agent_id: profile.id,
      document_url: publicUrl,
      document_type: newDocument.type,
      description: newDocument.description,
      status: 'pending',
      uploaded_at: new Date().toISOString(),
    })

    alert('Document uploaded! Pending verification.')

    setNewDocument({ type: 'license', description: '' })

    const { data: docData } = await supabase
      .from('agent_documents')
      .select('*')
      .eq('agent_id', profile.id)
      .order('uploaded_at', { ascending: false })

    if (docData) setDocuments(docData)

    setUploadingDoc(false)
  }

  const addSpecialization = () => {
    if (
      newSpecialization.trim() &&
      !formData.specializations.includes(newSpecialization.trim())
    ) {
      setFormData({
        ...formData,
        specializations: [...formData.specializations, newSpecialization.trim()],
      })
      setHasUnsavedChanges(true)
      setNewSpecialization('')
    }
  }

  const removeSpecialization = (spec: string) => {
    setFormData({
      ...formData,
      specializations: formData.specializations.filter((s) => s !== spec),
    })
    setHasUnsavedChanges(true)
  }

  const addLanguage = () => {
    if (
      newLanguage.trim() &&
      !formData.languages.includes(newLanguage.trim())
    ) {
      setFormData({
        ...formData,
        languages: [...formData.languages, newLanguage.trim()],
      })
      setHasUnsavedChanges(true)
      setNewLanguage('')
    }
  }

  const removeLanguage = (lang: string) => {
    setFormData({
      ...formData,
      languages: formData.languages.filter((l) => l !== lang),
    })
    setHasUnsavedChanges(true)
  }

  const handleUpdateProfile = async () => {
    setLoading(true)

    const { error } = await supabase
      .from('agents')
      .update({
        name: formData.name,
        agency: formData.agency,
        license_number: formData.license_number,
        years_experience: formData.years_experience
          ? parseInt(formData.years_experience)
          : null,
        phone: formData.phone,
        email: formData.email,
        website: formData.website,
        location: formData.location,
        bio: formData.bio,
        specializations: formData.specializations,
        languages: formData.languages,
      })
      .eq('id', profile.id)

    if (error) {
      console.error('Update error:', error)
      alert('Error updating profile: ' + error.message)
    } else {
      console.log('Update successful!')
      setEditing(false)
      setHasUnsavedChanges(false)
      alert('Profile updated!')
      fetchAgentData()
    }

    setLoading(false)
  }

  const handleFormChange = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value })
    setHasUnsavedChanges(true)
  }

  const getVerificationBadge = () => {
    const status = profile?.verification_status || 'pending'

    switch (status) {
      case 'verified':
        return {
          text: 'Verified Agent',
          color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          icon: CheckCircle,
        }
      case 'rejected':
        return {
          text: 'Verification Rejected',
          color: 'bg-red-500/10 text-red-400 border-red-500/30',
          icon: XCircle,
        }
      default:
        return {
          text: 'Verification Pending',
          color: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          icon: AlertCircle,
        }
    }
  }

  const getDocumentStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return {
          text: 'Verified',
          color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
        }
      case 'rejected':
        return {
          text: 'Rejected',
          color: 'bg-red-500/10 text-red-400 border-red-500/30',
        }
      default:
        return {
          text: 'Pending',
          color: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        }
    }
  }

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:opacity-50'

  const cardClass =
    'overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171717] shadow-lg shadow-black/10'

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#0B0B0B]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-white/10" />
            <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-transparent border-t-red-600" />
          </div>
          <p className="text-sm font-medium text-gray-400">
            Loading your profile...
          </p>
        </div>
      </div>
    )
  }

  const verificationBadge = getVerificationBadge()
  const VerificationIcon = verificationBadge.icon

  return (
    <div className="min-h-screen bg-[#0B0B0B] pb-12 text-gray-200">

      {/* Page heading */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
            <span>Agent Dashboard</span>
            <span>/</span>
            <span className="text-red-500">My Profile</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white md:text-3xl">
            My Agent Profile
          </h1>

          <p className="mt-1.5 text-sm text-gray-400">
            Manage your professional identity and representation details.
          </p>
        </div>

        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition hover:-translate-y-0.5 hover:bg-red-700"
          >
            <Edit2 className="h-4 w-4" />
            Edit Profile
          </button>
        )}
      </div>

      {/* Unsaved changes */}
      {hasUnsavedChanges && editing && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10">
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-300">Unsaved changes</p>
            <p className="text-xs text-amber-200/70">
              Save your profile before leaving this page.
            </p>
          </div>
        </div>
      )}

      {/* Profile hero */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/[0.07] bg-[#171717] shadow-xl shadow-black/30">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full bg-red-600/30 blur-3xl" />
          <div className="absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-red-900/30 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(135deg,white_1px,transparent_1px)] [background-size:32px_32px]" />
          <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-red-600/10 to-transparent" />
        </div>

        <div className="relative px-6 py-8 md:px-9 md:py-10">
          <div className="flex flex-col gap-7 md:flex-row md:items-center">

            {/* Avatar */}
            <div className="relative w-fit shrink-0">
              {profile?.profile_picture ? (
                <img
                  src={profile.profile_picture}
                  alt={profile.name}
                  className="h-28 w-28 rounded-2xl border-4 border-white/15 object-cover shadow-2xl md:h-32 md:w-32"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-2xl md:h-32 md:w-32">
                  <Building2 className="h-14 w-14 text-white/70" />
                </div>
              )}

              <label
                htmlFor="profile-picture"
                title="Change profile picture"
                className="absolute -bottom-2 -right-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border-4 border-[#171717] bg-red-600 text-white shadow-lg transition hover:bg-red-700"
              >
                {uploading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </label>

              <input
                id="profile-picture"
                type="file"
                accept="image/*"
                onChange={handleProfilePictureUpload}
                disabled={uploading}
                className="hidden"
              />
            </div>

            {/* Identity */}
            <div className="min-w-0 flex-1 text-white">
              {editing ? (
                <div className="max-w-xl space-y-3">
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleFormChange('name', e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#242424] px-4 py-3 text-xl font-bold text-white outline-none placeholder:text-gray-500 focus:border-red-400 md:text-2xl"
                    placeholder="Full name"
                  />
                  <input
                    type="text"
                    value={formData.agency}
                    onChange={(e) => handleFormChange('agency', e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-[#242424] px-4 py-2.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-red-400"
                    placeholder="Agency name"
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-2xl font-black tracking-tight md:text-4xl">
                      {profile?.name || 'Agent Name'}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${verificationBadge.color}`}
                    >
                      <VerificationIcon className="h-3.5 w-3.5" />
                      {verificationBadge.text}
                    </span>
                  </div>

                  <p className="mt-2 text-base font-medium text-white/65">
                    {profile?.agency || 'Independent Football Agent'}
                  </p>
                </>
              )}

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm text-white/65">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-400" />
                  {profile?.location || 'Location not set'}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-red-400" />
                  {profile?.years_experience
                    ? `${profile.years_experience}+ years experience`
                    : 'Experience not set'}
                </span>
                {profile?.license_number && (
                  <span className="inline-flex items-center gap-2">
                    <Shield className="h-4 w-4 text-red-400" />
                    Licensed
                  </span>
                )}
              </div>
            </div>

            {/* Editing actions */}
            {editing && (
              <div className="flex shrink-0 gap-2 md:flex-col">
                <button
                  onClick={() => {
                    setEditing(false)
                    fetchAgentData()
                    setHasUnsavedChanges(false)
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
                <button
                  onClick={handleUpdateProfile}
                  className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-red-700"
                >
                  <Save className="h-4 w-4" />
                  Save All
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Statistics */}
      <div className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          {
            label: 'Players Represented',
            value: stats.totalPlayers,
            icon: Users,
          },
          {
            label: 'Successful Deals',
            value: stats.successfulDeals,
            icon: Trophy,
          },
          {
            label: 'Active Engagements',
            value: stats.activeEngagements,
            icon: Clock,
          },
          {
            label: 'Profile Views',
            value: stats.profileViews,
            icon: Eye,
          },
        ].map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.label}
              className="group rounded-2xl border border-white/[0.07] bg-[#171717] p-5 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-red-500/30 hover:bg-[#1D1D1D]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-2xl font-black tracking-tight text-white md:text-3xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-gray-400 md:text-sm">
                    {stat.label}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-500 transition group-hover:bg-red-600 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Main content */}
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* Left column */}
        <div className="space-y-5">

          {/* Contact information */}
          <div className={cardClass}>
            <div className="border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Contact Information</h3>
                  <p className="text-xs text-gray-400">
                    How clubs and players can reach you
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5">
              {[
                {
                  label: 'Email Address',
                  icon: Mail,
                  field: 'email',
                  type: 'email',
                  value: formData.email,
                  placeholder: 'agent@example.com',
                },
                {
                  label: 'Phone Number',
                  icon: Phone,
                  field: 'phone',
                  type: 'tel',
                  value: formData.phone,
                  placeholder: '+27 123 456 789',
                },
                {
                  label: 'Website',
                  icon: Globe,
                  field: 'website',
                  type: 'url',
                  value: formData.website,
                  placeholder: 'https://yourwebsite.com',
                },
                {
                  label: 'Location',
                  icon: MapPin,
                  field: 'location',
                  type: 'text',
                  value: formData.location,
                  placeholder: 'Johannesburg, South Africa',
                },
              ].map((item) => {
                const Icon = item.icon

                return (
                  <div key={item.field}>
                    <label className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      <Icon className="h-3.5 w-3.5 text-red-500" />
                      {item.label}
                    </label>

                    {editing ? (
                      <input
                        type={item.type}
                        value={item.value}
                        onChange={(e) =>
                          handleFormChange(item.field, e.target.value)
                        }
                        className={inputClass}
                        placeholder={item.placeholder}
                      />
                    ) : (
                      <p className="break-words text-sm font-semibold text-gray-200">
                        {profile?.[item.field] || 'Not set'}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Professional details */}
          <div className={cardClass}>
            <div className="border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Professional Details</h3>
                  <p className="text-xs text-gray-400">
                    Licensing and experience
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  License Number
                </label>
                {editing ? (
                  <input
                    type="text"
                    value={formData.license_number}
                    onChange={(e) =>
                      handleFormChange('license_number', e.target.value)
                    }
                    className={`mt-2 ${inputClass}`}
                    placeholder="FIFA Agent License Number"
                  />
                ) : (
                  <p className="mt-2 text-sm font-semibold text-gray-200">
                    {profile?.license_number || 'Not provided'}
                  </p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Years of Experience
                </label>
                {editing ? (
                  <input
                    type="number"
                    min="0"
                    value={formData.years_experience}
                    onChange={(e) =>
                      handleFormChange('years_experience', e.target.value)
                    }
                    className={`mt-2 ${inputClass}`}
                    placeholder="e.g. 8"
                  />
                ) : (
                  <p className="mt-2 text-sm font-semibold text-gray-200">
                    {profile?.years_experience
                      ? `${profile.years_experience} years`
                      : 'Not provided'}
                  </p>
                )}
              </div>

              <div className="border-t border-white/[0.07] pt-4">
                <label
                  htmlFor="license-upload"
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#202020] px-4 py-3 transition hover:border-red-500/50 hover:bg-red-500/5 ${
                    uploadingLicense ? 'pointer-events-none opacity-50' : ''
                  }`}
                >
                  <UploadCloud className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-semibold text-gray-200">
                    {uploadingLicense ? 'Uploading...' : 'Upload License'}
                  </span>
                </label>

                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleLicenseUpload}
                  disabled={uploadingLicense}
                  className="hidden"
                  id="license-upload"
                />

                {profile?.license_document_url && (
                  <a
                    href={profile.license_document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#202020] p-3 transition hover:border-red-500/30 hover:bg-[#252020]"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-gray-200">
                      <FileText className="h-4 w-4 text-red-500" />
                      View license document
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-gray-500" />
                  </a>
                )}

                <p className="mt-2 text-[11px] text-gray-500">
                  PDF, JPG or PNG · Maximum 10MB
                </p>
              </div>

              {profile?.license_verified && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                  <CheckCircle className="h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <p className="text-sm font-bold text-emerald-300">
                      License verified
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-200/70">
                      Verified on{' '}
                      {new Date(profile.license_verified_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Specializations */}
          <div className={`${cardClass} p-5`}>
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                <Award className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-white">Specializations</h3>
                <p className="text-xs text-gray-400">Your areas of expertise</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {formData.specializations.length === 0 && !editing && (
                <p className="text-sm text-gray-500">
                  No specializations added
                </p>
              )}

              {formData.specializations.map((spec) => (
                <span
                  key={spec}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400"
                >
                  {spec}
                  {editing && (
                    <button
                      onClick={() => removeSpecialization(spec)}
                      className="transition hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>

            {editing && (
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newSpecialization}
                  onChange={(e) => setNewSpecialization(e.target.value)}
                  placeholder="e.g. Contract Negotiations"
                  className={`min-w-0 flex-1 ${inputClass}`}
                  onKeyDown={(e) =>
                    e.key === 'Enter' && addSpecialization()
                  }
                />
                <button
                  onClick={addSpecialization}
                  className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
                >
                  Add
                </button>
              </div>
            )}
          </div>

          {/* Languages */}
          <div className={`${cardClass} p-5`}>
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-gray-300">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-white">Languages</h3>
                <p className="text-xs text-gray-400">
                  Languages you communicate in
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {formData.languages.length === 0 && !editing && (
                <p className="text-sm text-gray-500">No languages added</p>
              )}

              {formData.languages.map((lang) => (
                <span
                  key={lang}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#242424] px-3 py-1.5 text-xs font-bold text-gray-300"
                >
                  {lang}
                  {editing && (
                    <button
                      onClick={() => removeLanguage(lang)}
                      className="transition hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>

            {editing && (
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  placeholder="e.g. English, Spanish"
                  className={`min-w-0 flex-1 ${inputClass}`}
                  onKeyDown={(e) => e.key === 'Enter' && addLanguage()}
                />
                <button
                  onClick={addLanguage}
                  className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5 xl:col-span-2">

          {/* Biography */}
          <div className={cardClass}>
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-gray-300">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">
                    Professional Biography
                  </h3>
                  <p className="text-xs text-gray-400">
                    Tell clubs and players about your experience
                  </p>
                </div>
              </div>
              <Sparkles className="h-5 w-5 text-red-500" />
            </div>

            <div className="p-5">
              {editing ? (
                <>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => handleFormChange('bio', e.target.value)}
                    rows={8}
                    className={`${inputClass} resize-y leading-relaxed`}
                    placeholder="Write about your agency, experience, successful deals, philosophy..."
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    Share your background, expertise and approach to player
                    representation.
                  </p>
                </>
              ) : (
                <div className="rounded-xl border border-white/[0.07] bg-[#202020] p-5">
                  <p className="whitespace-pre-line text-sm leading-7 text-gray-300 md:text-base">
                    {profile?.bio ||
                      'No professional biography has been added yet.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Clients */}
          <div className={cardClass}>
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Clients Represented</h3>
                  <p className="text-xs text-gray-400">
                    Players currently connected to your profile
                  </p>
                </div>
              </div>

              {clients.length > 0 && (
                <span className="rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-xs font-bold text-red-400">
                  {clients.length}
                </span>
              )}
            </div>

            <div className="p-5">
              {clients.length > 0 ? (
                <div className="space-y-3">
                  {clients.map((client) => (
                    <div
                      key={client.id}
                      className="group flex flex-col gap-4 rounded-xl border border-white/[0.07] bg-[#202020] p-4 transition hover:border-red-500/30 hover:bg-[#252020] sm:flex-row sm:items-center"
                    >
                      {client.profile_picture ? (
                        <img
                          src={client.profile_picture}
                          alt={client.name}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/5">
                          <User className="h-5 w-5 text-gray-500" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-white">
                          {client.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {client.position || 'Position not set'}
                          <span className="mx-1.5">•</span>
                          {client.current_club || 'Free Agent'}
                        </p>
                      </div>

                      <Link
                        href={`/dashboard/players/${client.id}`}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 text-sm font-bold text-red-500 transition hover:text-red-400"
                      >
                        View Profile
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-white/[0.05] bg-[#202020] py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5">
                    <Users className="h-6 w-6 text-gray-500" />
                  </div>
                  <p className="text-sm font-bold text-gray-200">No clients yet</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Players you represent will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Verification documents */}
          <div className={cardClass}>
            <div className="border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">
                    Verification Documents
                  </h3>
                  <p className="text-xs text-gray-400">
                    Documents submitted for verification
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5">
              <div className="rounded-2xl border border-white/[0.07] bg-[#202020] p-4 md:p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      Document Type
                    </label>
                    <select
                      value={newDocument.type}
                      onChange={(e) =>
                        setNewDocument({
                          ...newDocument,
                          type: e.target.value,
                        })
                      }
                      className={inputClass}
                      disabled={uploadingDoc}
                    >
                      <option value="license">License Certificate</option>
                      <option value="id">ID/Passport</option>
                      <option value="certificate">Business Certificate</option>
                      <option value="other">Other Document</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      Description
                    </label>
                    <input
                      type="text"
                      value={newDocument.description}
                      onChange={(e) =>
                        setNewDocument({
                          ...newDocument,
                          description: e.target.value,
                        })
                      }
                      placeholder="Optional description"
                      className={inputClass}
                      disabled={uploadingDoc}
                    />
                  </div>
                </div>

                <label className="mt-4 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-[#171717] px-4 py-6 text-center transition hover:border-red-500/50 hover:bg-red-500/5">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-gray-200">
                    {uploadingDoc
                      ? 'Uploading document...'
                      : 'Click to upload document'}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    PDF, JPG or PNG · Maximum 10MB
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleDocumentUpload}
                    disabled={uploadingDoc}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="mt-5">
                {documents.length === 0 ? (
                  <div className="py-8 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5">
                      <FileIcon className="h-6 w-6 text-gray-500" />
                    </div>
                    <p className="text-sm font-bold text-gray-200">
                      No documents uploaded
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Your verification documents will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc) => {
                      const docStatus = getDocumentStatusBadge(doc.status)

                      return (
                        <div
                          key={doc.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#202020] p-4 transition hover:border-white/15 hover:bg-[#252525] sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5">
                              <FileIcon className="h-4 w-4 text-red-500" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold capitalize text-gray-200">
                                {doc.document_type}
                              </p>
                              {doc.description && (
                                <p className="mt-0.5 truncate text-xs text-gray-400">
                                  {doc.description}
                                </p>
                              )}
                              <p className="mt-1 text-[11px] text-gray-500">
                                {new Date(doc.uploaded_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex self-start items-center rounded-full border px-2.5 py-1 text-[11px] font-bold sm:self-auto ${docStatus.color}`}
                          >
                            {docStatus.text}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile save bar */}
      {editing && (
        <div className="fixed bottom-4 left-4 right-4 z-40 md:hidden">
          <div className="flex gap-2 rounded-2xl border border-white/10 bg-[#171717] p-2 shadow-2xl shadow-black/50">
            <button
              onClick={() => {
                setEditing(false)
                fetchAgentData()
                setHasUnsavedChanges(false)
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 py-3 text-sm font-bold text-white transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
            <button
              onClick={handleUpdateProfile}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-700"
            >
              <Save className="h-4 w-4" />
              Save All
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
