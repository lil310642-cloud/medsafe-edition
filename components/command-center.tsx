'use client'

import { useStore } from '@/lib/store'
import { severityClass } from './incident-panel'

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-mono text-2xl font-semibold">{value}</span>
    </div>
  )
}

function Bars({ title, data }: { title: string; data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-2 text-xs">
          <span className="w-24 shrink-0 capitalize text-muted-foreground">{d.label}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
            <div className="h-full bg-accent" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
          <span className="w-6 text-right font-mono">{d.value}</span>
        </div>
      ))}
    </div>
  )
}

export function CommandCenter() {
  const { state, dispatch } = useStore()
  const active = state.incidents.filter((i) => i.status !== 'completed')
  const critical = state.incidents.filter((i) => i.triage.severity === 'critical').length
  const icu = state.hospitals.reduce((s, h) => s + h.icuBeds, 0)
  const avgEta = state.incidents.length
    ? (state.incidents.reduce((s, i) => s + i.legs[0].etaMin, 0) / state.incidents.length).toFixed(1)
    : '–'

  const byType = Object.entries(
    state.incidents.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.triage.category]: (acc[i.triage.category] ?? 0) + 1 }), {}),
  ).map(([label, value]) => ({ label, value }))
  const fleet = (['available', 'dispatched', 'transporting', 'maintenance'] as const).map((s) => ({
    label: s,
    value: state.ambulances.filter((a) => a.status === s).length,
  }))

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800">Demo analytics: all fleet, incident and hospital figures shown here are generated or edited within this prototype, not live operational feeds.</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Active incidents" value={active.length} />
        <Stat label="Critical" value={critical} />
        <Stat label="Available units" value={fleet[0].value} />
        <Stat label="Hospitals" value={state.hospitals.length} />
        <Stat label="ICU beds free" value={icu} />
        <Stat label="Avg response ETA" value={avgEta === '–' ? avgEta : `${avgEta}m`} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Bars title="Fleet status" data={fleet} />
        <Bars title="Incidents by type" data={byType.length ? byType : [{ label: 'none yet', value: 0 }]} />
      </div>
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">All incidents</h3>
        {state.incidents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No incidents yet. Dispatch one from the Dispatch tab.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1.5 pr-3 font-medium">ID</th>
                  <th className="py-1.5 pr-3 font-medium">Severity</th>
                  <th className="py-1.5 pr-3 font-medium">Patient</th>
                  <th className="py-1.5 pr-3 font-medium">Unit</th>
                  <th className="py-1.5 pr-3 font-medium">Hospital</th>
                  <th className="py-1.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {state.incidents.map((i) => (
                  <tr
                    key={i.id}
                    onClick={() => dispatch({ type: 'SELECT', id: i.id })}
                    className="cursor-pointer border-t border-border hover:bg-secondary"
                  >
                    <td className="py-1.5 pr-3 font-mono">{i.id}</td>
                    <td className="py-1.5 pr-3">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${severityClass[i.triage.severity]}`}>
                        {i.triage.severity}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3">
                      {i.patient.name}
                      {i.patient.bloodGroup && ` (${i.patient.bloodGroup})`}
                    </td>
                    <td className="py-1.5 pr-3 font-mono">{state.ambulances.find((a) => a.id === i.ambulanceId)?.callSign}</td>
                    <td className="py-1.5 pr-3">{state.hospitals.find((h) => h.id === i.hospitalId)?.name}</td>
                    <td className="py-1.5 capitalize">{i.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
