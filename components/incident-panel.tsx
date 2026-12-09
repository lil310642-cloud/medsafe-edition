'use client'

import { useState } from 'react'
import { Check, ClipboardCopy, Construction, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { planReroute } from '@/lib/dispatch'
import { useStore } from '@/lib/store'
import type { Incident, Severity } from '@/lib/types'

export const severityClass: Record<Severity, string> = {
  critical: 'bg-primary text-primary-foreground',
  high: 'bg-accent text-accent-foreground',
  moderate: 'bg-secondary text-foreground border border-border',
  low: 'bg-success/20 text-success',
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

export function IncidentPanel() {
  const { state, dispatch } = useStore()
  const [rerouting, setRerouting] = useState(false)
  const [copied, setCopied] = useState(false)
  const incident = state.incidents.find((i) => i.id === state.selectedId)

  if (!incident)
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        Choose a demo scenario and run demo dispatch. The AI triage, hospital scores, ambulance ranking and live route
        will appear here.
      </div>
    )

  const hospital = state.hospitals.find((h) => h.id === incident.hospitalId)
  const ambulance = state.ambulances.find((a) => a.id === incident.ambulanceId)
  const leg = incident.legs[incident.legIndex]
  const remainingMin = leg ? leg.etaMin * (1 - leg.elapsedSec / leg.durationSec) : 0
  const progress = leg ? Math.round((leg.elapsedSec / leg.durationSec) * 100) : 100

  async function copyHandover(inc: Incident) {
    const t = inc.triage
    const text = [
      `MEDSAFE HANDOVER ${inc.id}`,
      `Patient: ${inc.patient.name}, age ${inc.patient.age || '?'}, blood ${inc.patient.bloodGroup || '?'}`,
      `Situation: ${t.summary} (${t.severity.toUpperCase()} ${t.category}, ${t.severityScore}/10)`,
      `Report: ${inc.patient.description}`,
      `Unit: ${ambulance?.callSign} -> ${hospital?.name}`,
      `Needs: ${t.requiredFacilities.join(', ') || 'Emergency department'}`,
      `Location: https://maps.google.com/?q=${inc.location.lat.toFixed(5)},${inc.location.lng.toFixed(5)}`,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function reroute(inc: Incident) {
    setRerouting(true)
    try {
      const r = await planReroute(inc, state.zones)
      dispatch({ type: 'REROUTE', id: inc.id, ...r })
    } finally {
      setRerouting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-card p-4">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-sm text-muted-foreground">{incident.id}</span>
          <span className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${severityClass[incident.triage.severity]}`}>
            {incident.triage.severity} &middot; {incident.triage.category}
          </span>
        </div>
        <p className="text-pretty text-sm leading-relaxed">{incident.triage.summary}</p>
        <p className="text-xs text-muted-foreground">
          Triage by {incident.triage.source === 'ai' ? 'AI model' : 'rules fallback'} &middot; severity score{' '}
          {incident.triage.severityScore}/10 &middot; needs {incident.triage.requiredAmbulance}
        </p>
      </header>

      <Section title="Live status">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">
            {incident.status === 'completed'
              ? `Delivered to ${hospital?.name}`
              : incident.status === 'transporting'
                ? `${ambulance?.callSign} → ${hospital?.name}`
                : `${ambulance?.callSign} → patient`}
          </span>
          {incident.status !== 'completed' && (
            <span className="font-mono text-lg font-semibold text-accent">{remainingMin.toFixed(1)} min</span>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${incident.status === 'completed' ? 100 : progress}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Leg {incident.legIndex + 1}/2 &middot; {leg?.km.toFixed(1)} km via {leg?.source === 'osrm' ? 'road network (OSRM)' : 'direct line'}
          {incident.reroutes > 0 && ` · rerouted ${incident.reroutes}x`}
        </p>
        {incident.status !== 'completed' && (
          <Button variant="outline" size="sm" onClick={() => reroute(incident)} disabled={rerouting}>
            {rerouting ? <Loader2 className="animate-spin" /> : <Construction />}
            Simulate road blockage &amp; reroute
          </Button>
        )}
      </Section>

      <Button variant="outline" size="sm" onClick={() => copyHandover(incident)}>
        {copied ? <Check /> : <ClipboardCopy />}
        {copied ? 'Copied' : 'Copy hospital handover'}
      </Button>

      {incident.triage.firstAid.length > 0 && (
        <Section title="First aid until ambulance arrives">
          <ul className="flex flex-col gap-1 text-sm leading-relaxed">
            {incident.triage.firstAid.map((f) => (
              <li key={f} className="flex gap-2">
                <span className="text-accent">&bull;</span>
                {f}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Ambulance ranking (ETA + suitability)">
        <ul className="flex flex-col gap-1">
          {incident.ambulanceRanking.slice(0, 4).map((r, i) => (
            <li
              key={r.ambulance.id}
              className={`flex items-center justify-between rounded-md px-2 py-1.5 text-xs ${i === 0 ? 'bg-accent/15 ring-1 ring-accent' : 'bg-secondary'}`}
            >
              <span className="font-mono">{r.ambulance.callSign}</span>
              <span className="text-muted-foreground">
                {r.distanceKm.toFixed(1)} km &middot; x{r.trafficFactor.toFixed(1)} traffic
                {!r.suitable && ` · +${r.penaltyMin} min unsuited`}
              </span>
              <span className="font-mono font-semibold">{r.etaMin.toFixed(1)}m</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Hospital scoring">
        <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
          100 − dist×2 + ICU×3 + blood?10 + doctors×2 + match?25
        </p>
        <ul className="flex flex-col gap-1">
          {incident.hospitalRanking.slice(0, 5).map((r, i) => (
            <li
              key={r.hospital.id}
              className={`flex flex-col gap-0.5 rounded-md px-2 py-1.5 text-xs ${i === 0 ? 'bg-primary/15 ring-1 ring-primary' : 'bg-secondary'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{r.hospital.name}</span>
                <span className="font-mono font-semibold">{r.score.toFixed(1)}</span>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {r.breakdown.distance.toFixed(1)} dist · +{r.breakdown.icu} ICU · +{r.breakdown.blood} blood · +
                {r.breakdown.doctors} dr · +{r.breakdown.match} match
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Event log">
        <ol className="flex flex-col gap-1 font-mono text-[11px] text-muted-foreground">
          {[...incident.log].reverse().map((l, i) => (
            <li key={i}>
              <span className="text-foreground">{new Date(l.t).toLocaleTimeString('en-GB')}</span> {l.msg}
            </li>
          ))}
        </ol>
      </Section>
    </div>
  )
}
