import { useRef, useState, useEffect, type ChangeEvent } from 'react'
import { useAppDispatch, useAppSelector } from '../../store'
import { updateProfile } from '../../store/slices/profileSlice'
import type { ProfileFormData } from '../../types'

const STATUS_OPTIONS: { value: NonNullable<ProfileFormData['status']>; label: string; color: string }[] = [
  { value: 'online',  label: 'En ligne',        color: '#4ade80' },
  { value: 'away',    label: 'Absent',           color: '#fbbf24' },
  { value: 'busy',    label: 'Occupé',           color: '#f87171' },
  { value: 'offline', label: 'Apparaître hors ligne', color: '#4a5568' },
]

interface Props {
  isOpen: boolean
  onClose: () => void
}

export default function ProfileModal({ isOpen, onClose }: Props) {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector(s => s.auth.currentUser)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  const [activeTab, setActiveTab] = useState<'profile' | 'account' | 'privacy'>('profile')
  const [saved, setSaved] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(currentUser?.avatar)

  const [form, setForm] = useState<ProfileFormData>({
    name:          currentUser?.name          ?? '',
    username:      currentUser?.username      ?? '',
    email:         currentUser?.email         ?? '',
    phone:         currentUser?.phone         ?? '',
    bio:           currentUser?.bio           ?? '',
    status:        currentUser?.status        ?? 'online',
    statusMessage: currentUser?.statusMessage ?? '',
    avatar:        currentUser?.avatar,
  })

// Avec appel backend
  const handleSave = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/users/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(form),
      })

      if (!res.ok) {
        const err = await res.json()
        alert(err.message ?? 'Erreur lors de la sauvegarde')
        return
      }

      dispatch(updateProfile(form))
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      alert('Erreur réseau')
    }
  }

  // Sync si currentUser change
  useEffect(() => {
    if (currentUser) {
      setForm({
        name:          currentUser.name          ?? '',
        username:      currentUser.username      ?? '',
        email:         currentUser.email         ?? '',
        phone:         currentUser.phone         ?? '',
        bio:           currentUser.bio           ?? '',
        status:        currentUser.status        ?? 'online',
        statusMessage: currentUser.statusMessage ?? '',
        avatar:        currentUser.avatar,
      })
      setAvatarPreview(currentUser.avatar)
    }
  }, [currentUser])

  // Fermer avec Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (isOpen) window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Fermer en cliquant dehors
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) onClose()
  }

  const handleField = (field: keyof ProfileFormData) => (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((prev: any) => ({ ...prev, [field]: e.target.value }))

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { alert('Image trop lourde (max 5 Mo)'); return }
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setAvatarPreview(result)
      setForm((prev: any) => ({ ...prev, avatar: result }))
    }
    reader.readAsDataURL(file)
  }

  const removeAvatar = () => {
    setAvatarPreview(undefined)
    setForm((prev: any) => ({ ...prev, avatar: undefined }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const initials = form.name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'ME'

  const currentStatus = STATUS_OPTIONS.find(s => s.value === form.status) ?? STATUS_OPTIONS[0]

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className="w-[680px] max-h-[85vh] flex flex-col rounded-2xl overflow-hidden"
        style={{ background: '#0d1117', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(34,81,204,0.2)' }}>
              <SettingsIcon />
            </div>
            <span className="text-[15px] font-semibold" style={{ color: '#e0e6f0' }}>Paramètres du profil</span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
            style={{ color: '#3a4556' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.color = '#8b95a8' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#3a4556' }}
          >
            <CloseIcon />
          </button>
        </div>

        {/* ── Tabs ── */}
        <div className="flex gap-1 px-6 pt-3 pb-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          {([
            { key: 'profile', label: 'Profil',    icon: <UserIcon /> },
            { key: 'account', label: 'Compte',    icon: <ShieldIcon /> },
            { key: 'privacy', label: 'Sécurité',  icon: <LockIcon /> },
          ] as const).map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium transition-all rounded-t-lg relative"
              style={{
                color: activeTab === tab.key ? '#6b8ef7' : '#3a4556',
                borderBottom: activeTab === tab.key ? '2px solid #2251cc' : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto scrollbar-on-hover px-6 py-6">

          {/* ══ TAB PROFIL ══ */}
          {activeTab === 'profile' && (
            <div className="space-y-6">

              {/* Photo de profil */}
              <div>
                <Label>Photo de profil</Label>
                <div className="flex items-center gap-5 mt-3">
                  <div className="relative group">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="avatar"
                        className="w-20 h-20 rounded-full object-cover"
                        style={{ border: '2px solid rgba(255,255,255,0.1)' }}
                      />
                    ) : (
                      <div
                        className="w-20 h-20 rounded-full flex items-center justify-center text-xl font-bold"
                        style={{ background: '#2251cc', color: '#dde8ff' }}
                      >
                        {initials}
                      </div>
                    )}
                    {/* Overlay hover */}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ background: 'rgba(0,0,0,0.55)' }}
                    >
                      <CameraIcon />
                    </button>
                    {/* Badge online */}
                    <span
                      className="absolute bottom-1 right-1 w-4 h-4 rounded-full border-2"
                      style={{ background: currentStatus.color, borderColor: '#0d1117' }}
                    />
                  </div>
                  <div className="space-y-2">
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                    <ActionButton onClick={() => fileInputRef.current?.click()} primary>
                      Choisir une photo
                    </ActionButton>
                    {avatarPreview && (
                      <ActionButton onClick={removeAvatar}>
                        Supprimer
                      </ActionButton>
                    )}
                    <p className="text-[11px]" style={{ color: '#2e3a4a' }}>JPG, PNG ou GIF · max 5 Mo</p>
                  </div>
                </div>
              </div>

              <Divider />

              {/* Nom + username */}
              <div className="grid grid-cols-2 gap-4">
                <Field label="Nom complet" required>
                  <Input
                    value={form.name}
                    onChange={handleField('name')}
                    placeholder="Votre nom"
                  />
                </Field>
                <Field label="Nom d'utilisateur">
                  <Input
                    value={form.username}
                    onChange={handleField('username')}
                    placeholder="@username"
                    prefix="@"
                  />
                </Field>
              </div>

              {/* Bio */}
              <Field label="Bio" hint={`${form.bio.length}/160`}>
                <textarea
                  value={form.bio}
                  onChange={handleField('bio')}
                  maxLength={160}
                  rows={3}
                  placeholder="Parlez de vous en quelques mots…"
                  className="w-full rounded-xl px-4 py-3 text-[13px] outline-none resize-none transition-all"
                  style={{
                    background: '#141b28',
                    border: '1px solid rgba(255,255,255,0.06)',
                    color: '#c0cad8',
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'rgba(34,81,204,0.5)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)' }}
                />
              </Field>

              <Divider />

              {/* Statut */}
              <div>
                <Label>Statut de présence</Label>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {STATUS_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setForm((prev: any) => ({ ...prev, status: opt.value }))}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all"
                      style={{
                        background: form.status === opt.value ? 'rgba(34,81,204,0.15)' : '#141b28',
                        border: form.status === opt.value
                          ? '1px solid rgba(34,81,204,0.4)'
                          : '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: opt.color }} />
                      <span className="text-[13px]" style={{ color: form.status === opt.value ? '#8aabff' : '#6b7a8d' }}>
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Message de statut */}
              <Field label="Message de statut" hint={`${form.statusMessage.length}/80`}>
                <Input
                  value={form.statusMessage}
                  onChange={handleField('statusMessage')}
                  placeholder="Ex : En réunion jusqu'à 15h"
                  maxLength={80}
                />
              </Field>
            </div>
          )}

          {/* ══ TAB COMPTE ══ */}
          {activeTab === 'account' && (
            <div className="space-y-5">
              <InfoBanner>
                Ces informations sont privées et ne sont pas visibles par les autres utilisateurs.
              </InfoBanner>

              <Field label="Adresse e-mail" required>
                <Input
                  type="email"
                  value={form.email}
                  onChange={handleField('email')}
                  placeholder="vous@exemple.com"
                  icon={<MailIcon />}
                />
              </Field>

              <Field label="Numéro de téléphone">
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={handleField('phone')}
                  placeholder="+33 6 00 00 00 00"
                  icon={<PhoneIcon />}
                />
              </Field>

              <Divider />

              <div>
                <Label>Identifiant unique</Label>
                <div
                  className="mt-2 px-4 py-3 rounded-xl flex items-center gap-3"
                  style={{ background: '#0a0f18', border: '1px solid rgba(255,255,255,0.04)' }}
                >
                  <span className="text-[12px] font-mono" style={{ color: '#2e3a4a' }}>ID</span>
                  <span className="text-[13px] font-mono" style={{ color: '#4a5a6e' }}>{currentUser?.id ?? 'me'}</span>
                </div>
                <p className="text-[11px] mt-1.5" style={{ color: '#2a3344' }}>
                  Cet identifiant est permanent et ne peut pas être modifié.
                </p>
              </div>

              <Divider />

              {/* Zone dangereuse */}
              <div className="rounded-xl p-4" style={{ background: 'rgba(248,113,113,0.05)', border: '1px solid rgba(248,113,113,0.15)' }}>
                <p className="text-[13px] font-semibold mb-1" style={{ color: '#f87171' }}>Zone dangereuse</p>
                <p className="text-[12px] mb-3" style={{ color: '#4a3a3a' }}>
                  La suppression de votre compte est irréversible. Toutes vos données seront perdues.
                </p>
                <button
                  className="px-4 py-2 rounded-lg text-[12px] font-medium transition-all"
                  style={{ background: 'rgba(248,113,113,0.1)', color: '#f87171', border: '1px solid rgba(248,113,113,0.2)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(248,113,113,0.18)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(248,113,113,0.1)' }}
                >
                  Supprimer mon compte
                </button>
              </div>
            </div>
          )}

          {/* ══ TAB SÉCURITÉ ══ */}
          {activeTab === 'privacy' && (
            <div className="space-y-5">
              <InfoBanner>
                Gérez qui peut vous contacter et voir vos informations.
              </InfoBanner>

              {[
                { label: 'Confirmation de lecture', desc: 'Afficher les "lu" à vos contacts' },
                { label: "Indicateur d'activité", desc: 'Montrer quand vous êtes en train d\'écrire' },
                { label: 'Dernière connexion', desc: 'Autoriser les contacts à voir votre dernière activité' },
                { label: 'Notifications de bureau', desc: 'Recevoir des notifications hors de l\'application' },
              ].map(item => (
                <ToggleRow key={item.label} label={item.label} desc={item.desc} />
              ))}

              <Divider />

              <div>
                <Label>Changer le mot de passe</Label>
                <div className="space-y-3 mt-3">
                  <Input type="password" placeholder="Mot de passe actuel" icon={<LockIcon />} value="" onChange={() => {}} />
                  <Input type="password" placeholder="Nouveau mot de passe" icon={<LockIcon />} value="" onChange={() => {}} />
                  <Input type="password" placeholder="Confirmer le mot de passe" icon={<LockIcon />} value="" onChange={() => {}} />
                </div>
                <button
                  className="mt-3 px-4 py-2 rounded-lg text-[13px] font-medium transition-all"
                  style={{ background: 'rgba(34,81,204,0.15)', color: '#6b8ef7', border: '1px solid rgba(34,81,204,0.3)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(34,81,204,0.25)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(34,81,204,0.15)' }}
                >
                  Mettre à jour le mot de passe
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
        >
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-[13px] font-medium transition-all"
            style={{ color: '#4a5a6e' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#8b95a8' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#4a5a6e' }}
          >
            Annuler
          </button>
          <div className="flex items-center gap-3">
            {saved && (
              <div className="flex items-center gap-1.5 text-[12px]" style={{ color: '#4ade80' }}>
                <CheckIcon />
                Modifications enregistrées
              </div>
            )}
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-[13px] font-semibold transition-all"
              style={{ background: '#2251cc', color: 'white' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#2d5fe0' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#2251cc' }}
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Sous-composants utilitaires ──────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] font-semibold uppercase tracking-[0.08em]" style={{ color: '#2e3a4a' }}>{children}</p>
}

function Divider() {
  return <div style={{ height: '1px', background: 'rgba(255,255,255,0.04)' }} />
}

function InfoBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(34,81,204,0.08)', border: '1px solid rgba(34,81,204,0.15)' }}>
      <InfoCircleIcon />
      <p className="text-[12px]" style={{ color: '#4a5e8a' }}>{children}</p>
    </div>
  )
}

function Field({ label, children, hint, required }: { label: string; children: React.ReactNode; hint?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[12px] font-medium" style={{ color: '#6b7a8d' }}>
          {label}{required && <span style={{ color: '#f87171' }}> *</span>}
        </label>
        {hint && <span className="text-[11px]" style={{ color: '#2a3344' }}>{hint}</span>}
      </div>
      {children}
    </div>
  )
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode
  prefix?: string
}
function Input({ icon, prefix, ...props }: InputProps) {
  return (
    <div className="relative flex items-center">
      {icon && (
        <span className="absolute left-3 flex items-center" style={{ color: '#3a4556' }}>{icon}</span>
      )}
      {prefix && (
        <span className="absolute left-3 text-[13px]" style={{ color: '#3a4556' }}>{prefix}</span>
      )}
      <input
        {...props}
        className="w-full rounded-xl py-[9px] text-[13px] outline-none transition-all"
        style={{
          background: '#141b28',
          border: '1px solid rgba(255,255,255,0.06)',
          color: '#c0cad8',
          paddingLeft: icon ? '36px' : prefix ? '28px' : '16px',
          paddingRight: '16px',
        }}
        onFocus={e => { e.currentTarget.style.borderColor = 'rgba(34,81,204,0.5)' }}
        onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)' }}
      />
    </div>
  )
}

function ActionButton({ children, onClick, primary }: { children: React.ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      className="block w-full px-4 py-2 rounded-lg text-[12px] font-medium transition-all text-left"
      style={{
        background: primary ? 'rgba(34,81,204,0.15)' : 'rgba(255,255,255,0.04)',
        color: primary ? '#6b8ef7' : '#4a5a6e',
        border: primary ? '1px solid rgba(34,81,204,0.25)' : '1px solid rgba(255,255,255,0.06)',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.8' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
    >
      {children}
    </button>
  )
}

function ToggleRow({ label, desc }: { label: string; desc: string }) {
  const [on, setOn] = useState(true)
  return (
    <div className="flex items-center justify-between py-1">
      <div>
        <p className="text-[13px] font-medium" style={{ color: '#8b95a8' }}>{label}</p>
        <p className="text-[11px] mt-0.5" style={{ color: '#2e3a4a' }}>{desc}</p>
      </div>
      <button
        onClick={() => setOn(v => !v)}
        className="w-10 h-6 rounded-full transition-all flex-shrink-0 relative"
        style={{ background: on ? '#2251cc' : 'rgba(255,255,255,0.08)' }}
      >
        <span
          className="absolute top-1 w-4 h-4 rounded-full transition-all"
          style={{ background: 'white', left: on ? '22px' : '4px' }}
        />
      </button>
    </div>
  )
}

// ── Icônes ───────────────────────────────────────────────────────────────────

function SettingsIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6b8ef7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
}
function CloseIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
}
function CameraIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
}
function UserIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
}
function ShieldIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
}
function LockIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
}
function MailIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
}
function PhoneIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.73a16 16 0 0 0 5.95 5.95l1.62-1.62a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7a2 2 0 0 1 1.72 2.01z"/></svg>
}
function InfoCircleIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2251cc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '1px' }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
}
function CheckIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
}