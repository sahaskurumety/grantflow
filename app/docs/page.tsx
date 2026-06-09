'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useState } from 'react'

export default function Documentation() {
  const [activeSection, setActiveSection] = useState('setup-dna')

  const sections = [
    { id: 'setup-dna', title: 'Setting Up Your Research DNA' },
    { id: 'discovery', title: 'Browsing Curated Fits' },
    { id: 'scaffolding', title: 'Scaffolding Papers' },
    { id: 'compliance', title: 'Double-Checking Rules' },
    { id: 'safety', title: 'System Safety' },
  ]

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId)
    const element = document.getElementById(sectionId)
    element?.scrollIntoView({ behavior: 'smooth' })
  }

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
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className={`block w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeSection === section.id
                      ? 'bg-primary/20 text-primary border-l-2 border-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  {section.title}
                </button>
              ))}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 max-w-3xl">
            {/* Header */}
            <div className="mb-12">
              <h1 className="font-serif text-5xl sm:text-6xl font-bold text-secondary mb-4">
                GrantFlow Documentation
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed">
                Welcome to GrantFlow—a completely free, community-driven AI tool engineered to accelerate federal grant discovery and automate proposal scaffolding for academic researchers. Because this is an open-access experimental tool, it is provided strictly on an "AS IS" basis with absolutely zero warranties, guarantees, or liability.
              </p>
            </div>

            {/* Section 1: Setting Up Your Research DNA */}
            <section id="setup-dna" className="mb-16">
              <h2 className="font-serif text-4xl font-bold text-secondary mb-6">
                1. Setting Up Your Research DNA (The Profile Tab)
              </h2>
              <p className="text-lg text-foreground mb-6 leading-relaxed">
                Before the AI matching engine can map federal solicitations to your lab, you must first initialize your platform identity.
              </p>
              
              <h3 className="font-serif text-2xl font-bold text-primary mb-4">Step-by-Step Profile Set Up:</h3>
              <ol className="space-y-3 mb-8 text-foreground/90">
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">1.</span>
                  <span>Navigate to the <strong>Profile</strong> tab in the main application layout sidebar.</span>
                </li>
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">2.</span>
                  <span>Select your primary funding directorates (e.g., NSF Directorate for Biological Sciences, NIH National Cancer Institute, or DoD DARPA) so the system understands your target agency vectors.</span>
                </li>
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">3.</span>
                  <span>Input your current university or institutional affiliation.</span>
                </li>
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">4.</span>
                  <span><strong>Synchronize your publication history using one of two methods:</strong></span>
                </li>
              </ol>

              <div className="ml-8 space-y-3 mb-8 text-foreground/90">
                <div>
                  <p className="font-semibold text-foreground mb-2">Method A (ORCID Sync):</p>
                  <p>Enter your verified ORCID iD and click "Sync Profile". The backend automatically pulls your last 10-20 peer-reviewed abstracts and converts them into high-density vector embeddings.</p>
                </div>
                <div>
                  <p className="font-semibold text-foreground mb-2">Method B (Google Scholar Manual Export):</p>
                  <p>If you do not have an active ORCID account, navigate to your public Google Scholar profile. Check the top box to highlight all publications, select "Export", and choose "BibTeX". Save that .bib file locally, then drag and drop it into the manual upload box on this page.</p>
                </div>
              </div>

              {/* Visual Slot 1 */}
              <div className="bg-card border border-border/50 rounded-lg p-12 mb-8 card-shadow">
                <div className="aspect-video bg-muted/30 rounded flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-muted-foreground text-lg font-semibold mb-2">[VISUAL SLOT 1]</div>
                    <p className="text-sm text-muted-foreground">Profile Tab Screenshot: ORCID Input & BibTeX Upload</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Browsing Curated Fits */}
            <section id="discovery" className="mb-16">
              <h2 className="font-serif text-4xl font-bold text-secondary mb-6">
                2. Browsing Curated Fits (The Discovery Engine Tab)
              </h2>
              <p className="text-lg text-foreground mb-6 leading-relaxed">
                Once your publication catalog is ingested, you no longer have to manually wade through noisy federal databases. GrantFlow uses voyage-3-large 1024-dimension vector embeddings to compare your scientific background directly against newly active RFPs.
              </p>

              <h3 className="font-serif text-2xl font-bold text-primary mb-4">Navigation Walkthrough:</h3>
              <ul className="space-y-3 mb-8 text-foreground/90">
                <li className="flex gap-3">
                  <span className="text-primary font-bold flex-shrink-0">•</span>
                  <span>Open the <strong>Discovery Engine</strong> tab to see your automated match feed.</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold flex-shrink-0">•</span>
                  <span>Every grant card displays an algorithmic alignment score calculated by checking how closely the solicitation's objective overlaps with your "Research DNA" embeddings.</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold flex-shrink-0">•</span>
                  <span>Look for the explicit tags tracking the data layer metrics: verified records extracted from ORCID will display an 'orcid' origin badge, while user-supplied references will show a 'manual' badge. The AI aggregates these to weight alignment confidence levels.</span>
                </li>
              </ul>

              {/* Visual Slot 2 */}
              <div className="bg-card border border-border/50 rounded-lg p-12 mb-8 card-shadow">
                <div className="aspect-video bg-muted/30 rounded flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-muted-foreground text-lg font-semibold mb-2">[VISUAL SLOT 2]</div>
                    <p className="text-sm text-muted-foreground">Discovery Engine Tab: Grant Cards with Match Metrics</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3: Scaffolding Papers */}
            <section id="scaffolding" className="mb-16">
              <h2 className="font-serif text-4xl font-bold text-secondary mb-6">
                3. Scaffolding Papers (The Workspace / Proposal Draft Tab)
              </h2>
              <p className="text-lg text-foreground mb-6 leading-relaxed">
                When you locate a grant card that perfectly aligns with your current research pipeline, click "Initialize Workspace" to generate your foundation documents.
              </p>

              <h3 className="font-serif text-2xl font-bold text-primary mb-4">Step-by-Step Writing Workflow:</h3>
              <ol className="space-y-3 mb-8 text-foreground/90">
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">1.</span>
                  <span>Open the <strong>Proposal Workspace</strong> tab. Here, you'll find custom modular text editors for required administrative attachments.</span>
                </li>
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">2.</span>
                  <span>Select a target component from the dropdown menu (e.g., Technical Narrative Framework, NIH Biosketch Outline, Facilities & Equipment Statement, or Data Management Plan).</span>
                </li>
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">3.</span>
                  <span>Click "Generate Blueprint". GrantFlow passes your research persona safely into a long-context model, blending it with automated organizational templates.</span>
                </li>
                <li className="flex gap-4">
                  <span className="text-primary font-bold flex-shrink-0">4.</span>
                  <span>Review the drafted text output. You can edit directly in the text zone or hit "Export" to download a clean Markdown or document file.</span>
                </li>
              </ol>

              {/* Visual Slot 3 */}
              <div className="bg-card border border-border/50 rounded-lg p-12 mb-8 card-shadow">
                <div className="aspect-video bg-muted/30 rounded flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-muted-foreground text-lg font-semibold mb-2">[VISUAL SLOT 3]</div>
                    <p className="text-sm text-muted-foreground">Workspace Tab: Text Editor & Blueprint Generation</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: Double-Checking Rules */}
            <section id="compliance" className="mb-16">
              <h2 className="font-serif text-4xl font-bold text-secondary mb-6">
                4. Double-Checking Rules (The Compliance Guardrails Sidebar)
              </h2>
              <p className="text-lg text-foreground mb-6 leading-relaxed">
                To prevent severe administrative rejections, GrantFlow runs continuous compliance tracking parallel to your drafting dashboard.
              </p>

              <h3 className="font-serif text-2xl font-bold text-primary mb-4">Compliance Indicators:</h3>
              <ul className="space-y-3 mb-8 text-foreground/90">
                <li className="flex gap-3">
                  <span className="text-primary font-bold flex-shrink-0">•</span>
                  <span>On the right-side panel of your active workspace, look at the active <strong>Compliance Metrics</strong>.</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold flex-shrink-0">•</span>
                  <span>Our backend scrapers continuously extract structural rules directly from original grant source links, cross-checking elements like page bounds, strict margin spacing, and line metrics.</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-primary font-bold flex-shrink-0">•</span>
                  <span>Green checkmarks indicate your text safely conforms to guidelines, while warning states immediately flag layout adjustments you must review.</span>
                </li>
              </ul>

              {/* Visual Slot 4 */}
              <div className="bg-card border border-border/50 rounded-lg p-12 mb-8 card-shadow">
                <div className="aspect-video bg-muted/30 rounded flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-muted-foreground text-lg font-semibold mb-2">[VISUAL SLOT 4]</div>
                    <p className="text-sm text-muted-foreground">Compliance Sidebar: Rules, Alerts & Page Metrics</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 5: System Safety */}
            <section id="safety" className="mb-16">
              <h2 className="font-serif text-4xl font-bold text-secondary mb-6">
                5. System Safety & Local Work Protection
              </h2>
              <p className="text-lg text-foreground mb-6 leading-relaxed">
                Because GrantFlow is a free platform with zero service availability commitments, we do not store long-term server-side backups of your active drafts or final texts.
              </p>

              <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 mb-8">
                <p className="text-foreground font-semibold mb-2">Important Data Protection Rule:</p>
                <p className="text-foreground/90">
                  Always save your work! Ensure you copy or systematically export your workspace files to your local hard drive at the end of every active writing session to prevent unintentional loss of data during periodic system updates.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border/30 bg-card/50 mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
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
            <div>
              <h4 className="font-serif font-semibold text-foreground mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/privacy" className="hover:text-foreground transition-colors">Privacy & Security</Link></li>
                <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
                <li><Link href="/docs" className="hover:text-foreground transition-colors">Documentation</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-serif font-semibold text-foreground mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Launch App</a></li>
                <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
                <li><Link href="#" className="hover:text-foreground transition-colors">Contact</Link></li>
              </ul>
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
