'use client'

import { useState } from 'react'
import { Check, Crosshair, Loader2, Mic, MicOff, Siren } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SAMPLE_SCENARIOS } from '@/lib/data'
import { planIncident, runTriage, type PipelineStep } from '@/lib/dispatch'
import { useStore } from '@/lib/store'

const STEPS: { id: PipelineStep; label: string }[] = [
  { id: 'triage', label: 'AI triage & severity' },
  { id: 'hospitals', label: 'Score hospitals' },
  { id: 'ambulances', label: 'Rank ambulances by ETA' },
  { id: 'routing', label: 'Plan road route' },
]

const inputClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring'

export function EmergencyForm() {
  const { state, dispatch } = useStore()
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [description, setDescription] = useState('')
  const [step, setStep] = useState<PipelineStep | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const [listening, setListening] = useState(false)
  const [lang, setLang] = useState<'en-US' | 'ar-SA'>('en-US')

  function listen() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const W = window as any
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition
    if (!SR) return setError('Voice input works in Chrome or Edge. Please type instead.')
    const rec = new SR()
    rec.lang = lang
    rec.interimResults = false
    rec.onresult = (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const text = Array.from(ev.results).map((r) => r[0].transcript).join(' ')
      setDescription((d) => (d ? d + ' ' : '') + text)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => {
      setListening(false)
      setError('Could not hear you. Check microphone permission.')
    }
    setListening(true)
    rec.start()
  }

  const busy = step !== null && step !== 'done'

  function locate() {
    if (!navigator.geolocation) return setError('Geolocation is not supported by this browser.')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        dispatch({ type: 'SET_PATIENT', location: { lat: pos.coords.latitude, lng: pos.coords.longitude } })
        setLocating(false)
      },
      () => {
        setError('Could not get your location. Click on the map to set the patient position.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (description.trim().length < 5) return setError('Describe the emergency in a few words.')
    setError(null)
    const patient = { name: name || 'Unknown patient', age, bloodGroup, description }
    try {
      setStep('triage')
      const triage = await runTriage(patient)
      const incident = await planIncident(state, patient, triage, setStep)
      dispatch({ type: 'ADD_INCIDENT', incident })
      setStep('done')
      setDescription('')
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`Dispatched: ${incident.id}`, { body: incident.log[1]?.msg })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dispatch failed')
      setStep(null)
    }
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">New emergency</h2>
        <button
          type="button"
          onClick={locate}
          className="flex items-center gap-1 text-xs text-accent hover:underline"
          disabled={locating}
        >
          {locating ? <Loader2 className="size-3 animate-spin" /> : <Crosshair className="size-3" />}
          Use my location
        </button>
      </div>
      <p className="font-mono text-xs text-muted-foreground">
        Patient at {state.patient.lat.toFixed(4)}, {state.patient.lng.toFixed(4)} &middot; click map to move
      </p>

      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_SCENARIOS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => setDescription(s.text)}
            className="rounded-full border border-border bg-secondary px-2.5 py-1 text-xs text-secondary-foreground hover:border-accent"
          >
            {s.label}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        <span className="flex items-center justify-between">
          What is happening?
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'en-US' ? 'ar-SA' : 'en-US')}
              className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-foreground"
              aria-label="Switch voice language"
            >
              {lang === 'en-US' ? 'EN' : 'عربي'}
            </button>
            <button
              type="button"
              onClick={listen}
              disabled={listening}
              className="flex items-center gap-1 text-accent hover:underline"
            >
              {listening ? <MicOff className="size-3 animate-pulse" /> : <Mic className="size-3" />}
              {listening ? 'Listening...' : 'Speak'}
            </button>
          </span>
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="e.g. Man collapsed at Kingdom Centre, not breathing properly"
          className={inputClass}
          dir="auto"
        />
      </label>

      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-3 flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-1">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Optional" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Age
          <input value={age} onChange={(e) => setAge(e.target.value)} className={inputClass} inputMode="numeric" />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-1">
          Blood group
          <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputClass}>
            <option value="">Unknown</option>
            {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800">Demo simulation only: this does not contact the Saudi Red Crescent, dispatch a real ambulance, or notify a hospital. In a real emergency, call 997.</p>

      <Button type="submit" disabled={busy} size="lg" className="w-full font-semibold">
        {busy ? <Loader2 className="animate-spin" /> : <Siren />}
        {busy ? 'Running demo...' : 'Run demo dispatch'}
      </Button>

      {step && (
        <ol className="flex flex-col gap-1.5" aria-live="polite">
          {STEPS.map((s, i) => {
            const done = step === 'done' || i < stepIndex
            const active = i === stepIndex
            return (
              <li key={s.id} className="flex items-center gap-2 text-xs">
                {done ? (
                  <Check className="size-3.5 text-success" />
                ) : active ? (
                  <Loader2 className="size-3.5 animate-spin text-accent" />
                ) : (
                  <span className="size-3.5 rounded-full border border-border" />
                )}
                <span className={done || active ? 'text-foreground' : 'text-muted-foreground'}>{s.label}</span>
              </li>
            )
          })}
        </ol>
      )}
      {error && <p className="rounded-md bg-destructive/15 px-3 py-2 text-xs text-destructive">{error}</p>}
    </form>
  )
}
