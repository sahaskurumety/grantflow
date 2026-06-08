import { Suspense } from "react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import UserDNAWrapper from "./user-dna-wrapper"

function UserNameSkeleton() {
  return (
    <div className="px-3 py-1.5 mb-1">
      <div className="h-2.5 w-24 bg-zinc-800 animate-pulse rounded-sm" />
    </div>
  )
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout
      userSlot={
        <Suspense fallback={<UserNameSkeleton />}>
          <UserDNAWrapper />
        </Suspense>
      }
    >
      {children}
    </DashboardLayout>
  )
}
