'use client'

import { X } from 'lucide-react'
import { useStore } from '@/lib/store'
import type { AmbulanceStatus } from '@/lib/types'

const numInput =
  'w-16 rounded border border-input bg-background px-2 py-1 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring'

export function Resources() {
  const { state, dispatch } = useStore()

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 lg:col-span-3">Simulation controls only. Changes here do not update Saudi Red Crescent vehicles or real hospital resources.</p>
      <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 lg:col-span-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Demo hospital data (edit for next simulation)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1.5 pr-3 font-medium">Hospital</th>
                <th className="py-1.5 pr-3 font-medium">ICU free</th>
                <th className="py-1.5 pr-3 font-medium">Doctors</th>
                <th className="py-1.5 pr-3 font-medium">Blood bank</th>
                <th className="py-1.5 font-medium">Specialties</th>
              </tr>
            </thead>
            <tbody>
              {state.hospitals.map((h) => (
                <tr key={h.id} className="border-t border-border">
                  <td className="py-1.5 pr-3">
                    <div className="font-medium">{h.name}</div>
                    <div className="text-muted-foreground">{h.area}</div>
                  </td>
                  <td className="py-1.5 pr-3">
                    <input
                      type="number"
                      min={0}
                      max={h.totalIcu}
                      value={h.icuBeds}
                      aria-label={`ICU beds free at ${h.name}`}
                      onChange={(e) =>
                        dispatch({ type: 'UPDATE_HOSPITAL', id: h.id, patch: { icuBeds: Math.max(0, Number(e.target.value)) } })
                      }
                      className={numInput}
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <input
                      type="number"
                      min={0}
                      value={h.doctors}
                      aria-label={`Doctors available at ${h.name}`}
                      onChange={(e) =>
                        dispatch({ type: 'UPDATE_HOSPITAL', id: h.id, patch: { doctors: Math.max(0, Number(e.target.value)) } })
                      }
                      className={numInput}
                    />
                  </td>
                  <td className="py-1.5 pr-3">
                    <input
                      type="checkbox"
                      checked={h.bloodBank}
                      aria-label={`Blood bank at ${h.name}`}
                      onChange={(e) => dispatch({ type: 'UPDATE_HOSPITAL', id: h.id, patch: { bloodBank: e.target.checked } })}
                      className="size-4 accent-[var(--accent)]"
                    />
                  </td>
                  <td className="py-1.5 capitalize text-muted-foreground">{h.specialties.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Demo ambulance fleet</h3>
          {state.ambulances.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono">{a.callSign}</span>
              <select
                value={a.status}
                aria-label={`Status of ${a.callSign}`}
                disabled={a.status === 'dispatched' || a.status === 'transporting'}
                onChange={(e) => dispatch({ type: 'SET_AMBULANCE_STATUS', id: a.id, status: e.target.value as AmbulanceStatus })}
                className="rounded border border-input bg-background px-2 py-1 text-foreground disabled:opacity-60"
              >
                <option value="available">available</option>
                <option value="maintenance">maintenance</option>
                {(a.status === 'dispatched' || a.status === 'transporting') && <option value={a.status}>{a.status}</option>}
              </select>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Traffic &amp; road conditions</h3>
          {state.zones.map((z) => (
            <div key={z.id} className="flex items-center justify-between gap-2 text-xs">
              <span>
                <span className={z.kind === 'blockage' ? 'text-primary' : 'text-accent'}>{z.kind}</span> &middot; {z.name}{' '}
                <span className="font-mono text-muted-foreground">x{z.factor}</span>
              </span>
              <button
                type="button"
                onClick={() => dispatch({ type: 'REMOVE_ZONE', id: z.id })}
                aria-label={`Clear ${z.name}`}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {state.zones.length === 0 && <p className="text-xs text-muted-foreground">Roads clear.</p>}
        </section>
      </div>
    </div>
  )
}
