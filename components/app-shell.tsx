'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { Phone } from 'lucide-react'
import { CITY_NAME, EMERGENCY_NUMBER } from '@/lib/data'
import { StoreProvider, useStore } from '@/lib/store'
import { CommandCenter } from './command-center'
import { EmergencyForm } from './emergency-form'
import { HospitalFinder } from './hospital-finder'
import { Patients } from './patients'
import { IncidentPanel } from './incident-panel'
import { Resources } from './resources'

const DispatchMap = dynamic(() => import('./dispatch-map'), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-secondary" />,
})

const TABS = ['Command Center', 'Dispatch', 'Hospitals', 'Patients', 'Resources'] as const
type Tab = (typeof TABS)[number]

function Shell() {
  const [tab, setTab] = useState<Tab>('Command Center')
  const { state } = useStore()
  const active = state.incidents.filter((i) => i.status !== 'completed').length
  const available = state.ambulances.filter((a) => a.status === 'available').length

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 32 32" className="size-9" aria-hidden="true">
            <path d="M16 2 4 7v8c0 7.5 5 13 12 15 7-2 12-7.5 12-15V7L16 2Z" fill="var(--primary)" />
            <path d="M14 9h4v5h5v4h-5v5h-4v-5H9v-4h5V9Z" fill="white" />
          </svg>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight">
              Med<span className="text-primary">Safe</span> <span className="font-normal text-muted-foreground">&middot; {CITY_NAME}</span>
            </span>
            <span className="text-xs text-muted-foreground">Smart emergency response &amp; hospital matching</span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-semibold text-amber-700">DEMO MODE</span>
          <span className="font-mono text-muted-foreground">
            {active} active &middot; {available} units free
          </span>
          <a
            href={`tel:${EMERGENCY_NUMBER}`}
            className="flex items-center gap-1 rounded-md border border-primary px-2 py-1 font-mono font-semibold text-primary"
          >
            <Phone className="size-3" /> {EMERGENCY_NUMBER}
          </a>
        </div>
      </header>

      <nav className="flex gap-1 overflow-x-auto border-b border-border px-4" aria-label="Sections">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            aria-current={tab === t ? 'page' : undefined}
            className={`border-b-2 px-3 py-2 text-sm ${tab === t ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {t === 'Command Center' ? 'Overview' : t}
          </button>
        ))}
      </nav>

      <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-800">
        Demonstration only · Simulated ambulance fleet and hospital capacity · Not connected to emergency services
      </div>

      <main className="flex flex-1 flex-col">
        <div className={tab === 'Dispatch' ? 'flex flex-1 flex-col sm:flex-row' : 'hidden'}>
          <aside className="order-2 flex w-full flex-col gap-4 overflow-y-auto p-4 sm:order-1 sm:h-[calc(100dvh-105px)] sm:w-[340px] sm:shrink-0 lg:w-[400px]">
            <EmergencyForm />
            <IncidentPanel />
          </aside>
          <div className="relative order-1 h-[45vh] flex-1 sm:order-2 sm:h-[calc(100dvh-105px)]">
            <DispatchMap />
          </div>
        </div>
        {tab === 'Hospitals' && (
          <div className="p-4">
            <HospitalFinder />
          </div>
        )}
        {tab === 'Patients' && (
          <div className="p-4">
            <Patients />
          </div>
        )}
        {tab === 'Command Center' && (
          <div className="p-4">
            <CommandCenter />
          </div>
        )}
        {tab === 'Resources' && (
          <div className="p-4">
            <Resources />
          </div>
        )}
      </main>
      <footer className="border-t border-border px-4 py-2 text-center text-xs text-muted-foreground">
        MedSafe &middot; Demonstration prototype. Fleet, incidents and hospital capacity are simulated; no ambulance is dispatched by this app. For a real emergency in Saudi Arabia, call 997.
      </footer>
    </div>
  )
}

export function AppShell() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
