import type { ReactNode } from 'react'
import { CosmicBackdrop } from '@/components/cosmic-backdrop'

export default function AuthSectionLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-screen bg-background">
      <CosmicBackdrop />
      {children}
    </div>
  )
}
