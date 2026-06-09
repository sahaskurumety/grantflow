'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useState } from 'react'
import { CheckCircle2, Lock, Shield, Database } from 'lucide-react'

export default function PrivacyDisclosure() {
  const [activeSection, setActiveSection] = useState('highlights')

  const sections = [
    { id: 'highlights', title: 'Privacy Highlights' },
    { id: 'data-context', title: 'Data Context & Ingestion' },
    { id: 'intellectual-property', title: 'Intellectual Property & AI' },
    { id: 'free-tier-security', title: 'Free Tier Security' },
  ]

  const highlights = [
    { icon: Lock, label: 'Data Isolation', description: 'Row-Level Security (RLS) protects all account data' },
    { icon: Shield, label: 'No AI Training', description: 'Your workspace is never used to train LLMs' },
    { icon: Database, label: 'Secure Ingestion', description: 'ORCID & Scholar data tracked with origin metadata' },
    { icon: CheckCircle2, label: 'Experimental Service', description: 'Free platform with no SLA guarantees' },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border/30 bg-background/70 backdrop-blur-md supports-[backdrop-filter]:bg-background/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2 font-bold text-xl">
                <img 
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-zIt2B4lmWu6U0noBilM6qvV988h0YS.png"
                  alt="GrantFlow"
                  className="h-8"
                />
              </Link>
              <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Home
              </Link>
            </div>
            <Button className="bg-primary hover:bg-primary/80 text-primary-foreground font-medium" asChild>
              <a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer">Launch App</a>
            </Button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex gap-12">
          {/* Sidebar Navigation */}
          <aside className="hidden md:block w-48 flex-shrink-0 sticky top-24 h-fit">
            <nav className="space-y-2">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  onClick={() => setActiveSection(section.id)}
                  className={`block px-3 py-2 rounded-lg text-sm transition-colors ${
                    activeSection === section.id
                      ? 'bg-primary/10 text-primary font-medium border border-primary/30'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {section.title}
                </a>
              ))}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 max-w-3xl">
            <div className="space-y-8">
              {/* Privacy Highlights Card */}
              <section id="highlights" className="scroll-mt-24">
                <h1 className="font-serif text-4xl font-bold text-secondary mb-6">
                  Privacy & Security Disclosure
                </h1>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {highlights.map((item, index) => {
                    const Icon = item.icon
                    return (
                      <div 
                        key={index}
                        className="border border-border/50 rounded-lg p-4 bg-card hover:border-primary/30 transition-colors card-shadow"
                      >
                        <div className="flex items-start gap-3">
                          <Icon className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                          <div>
                            <h3 className="font-serif font-bold text-foreground text-sm">
                              {item.label}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* Section 1: Data Context and Ingestion */}
              <section id="data-context" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  Data Context and Ingestion Channels
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    To map and identify potential alignment against active federal RFPs, GrantFlow ingests publication records from public registries. This is processed via two distinct channels: authorized ORCID iD public profiles and manual user uploads of Google Scholar BibTeX citation files. Ingested records are appended with an origin metadata tag ('orcid' or 'manual') purely to help the processing engine track verification data layers accurately.
                  </p>
                  <p>
                    All data ingestion occurs through secure, authenticated channels. ORCID profile data is accessed only through your authorized connection, and Scholar uploads are processed locally within your workspace and never shared with third parties.
                  </p>
                </div>
              </section>

              {/* Section 2: Intellectual Property & AI Training Stance */}
              <section id="intellectual-property" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  Intellectual Property & AI Training Stance
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    We recognize that research abstracts, drafts, and technical narratives represent sensitive institutional information. All user account data is structurally separated via standard database Row-Level Security (RLS) layers. None of the text elements, manuscripts, profiles, or custom drafts compiled within the platform are utilized to train, tune, or optimize public or private Large Language Models (LLMs). Your workspace items are strictly isolated to your session context.
                  </p>
                  <p>
                    This commitment protects your intellectual property and ensures that your research strategy, proposal drafts, and institutional insights remain confidential and proprietary to your organization at all times.
                  </p>
                </div>
              </section>

              {/* Section 3: Free Tier Security Disclosures */}
              <section id="free-tier-security" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  Free Tier Security Disclosures
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    While standard protective mechanisms (such as TLS transmission encryption and encryption at rest) are active on our infrastructure, GrantFlow is a free service provided without a Service Level Agreement (SLA). We make no promises regarding 100% server uptime, backup retention schedules, or data permanence. Users are strongly encouraged to export and save their markdown or document drafts locally.
                  </p>
                  <p>
                    As an experimental platform, security improvements and data practices may evolve. We recommend treating GrantFlow as a powerful administrative utility for discovery and drafting assistance, while maintaining your own institutional backups of critical materials. For sensitive or high-stakes proposals, conduct thorough verification and maintain redundant copies outside the platform.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border/30 bg-card/50 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-8">
            <div>
              <img 
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-zIt2B4lmWu6U0noBilM6qvV988h0YS.png"
                alt="GrantFlow"
                className="h-8 mb-4"
              />
              <p className="text-sm text-muted-foreground">
                Democratizing access to research funding through AI.
              </p>
            </div>
            <div className="flex gap-8">
              <div>
                <h4 className="font-serif font-semibold text-foreground mb-4">Resources</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
                  <li><Link href="#" className="hover:text-foreground transition-colors">Documentation</Link></li>
                  <li><Link href="#" className="hover:text-foreground transition-colors">Contact</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-serif font-semibold text-foreground mb-4">Product</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Launch App</a></li>
                  <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-border/30 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 GrantFlow. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
