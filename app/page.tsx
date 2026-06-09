'use client'

import { Button } from '@/components/ui/button'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'

export default function Home() {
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
            </div>
            <div className="flex items-center gap-6">
              <Link href="/privacy" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Research Privacy
              </Link>
              <Link href="/terms" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Terms of Service
              </Link>
              <Button variant="ghost" className="text-muted-foreground border border-muted hover:text-foreground" asChild>
                <a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer">Log In</a>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center space-y-8">
          <div className="space-y-4">
            <h1 className="font-serif text-6xl sm:text-7xl font-bold tracking-tight text-secondary leading-tight">
              The Intelligence Layer for University Research
            </h1>
            <h2 className="font-serif text-5xl sm:text-6xl font-bold tracking-tight text-primary">
              A unified workspace for PIs and Research Offices
            </h2>
          </div>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            GrantFlow integrates ORCID data with deep-learning discovery to bridge the gap between lab expertise and federal funding.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Button size="lg" className="bg-primary hover:bg-primary/80 text-primary-foreground font-medium" asChild>
              <a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer">Get Started</a>
            </Button>
            <Button 
              variant="ghost"
              size="lg"
              className="border border-muted text-muted-foreground hover:text-foreground hover:border-muted-foreground"
              asChild
            >
              <a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer" className="gap-2">
                Log In to Dashboard
                <ArrowRight className="w-4 h-4" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* The Workflow Section */}
      <section className="px-4 py-24 sm:px-6 lg:px-8 bg-card border-y border-border/30">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="font-serif text-4xl sm:text-5xl font-bold text-secondary mb-4">
              The Workflow
            </h2>
            <p className="text-lg text-muted-foreground">
              From researcher profile to funded proposal in three intelligent steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="space-y-4">
              <div className="bg-background/50 rounded-lg p-8 aspect-square flex items-center justify-center border border-border/50 card-shadow">
                <div className="text-5xl font-serif font-bold text-primary">01</div>
              </div>
              <h3 className="text-xl font-serif font-bold text-secondary">Define DNA</h3>
              <p className="text-muted-foreground">
                Sync ORCID/Scholar data to build a semantic research persona that captures your unique expertise.
              </p>
            </div>

            {/* Step 2 */}
            <div className="space-y-4">
              <div className="bg-background/50 rounded-lg p-8 aspect-square flex items-center justify-center border border-border/50 card-shadow">
                <div className="text-5xl font-serif font-bold text-primary">02</div>
              </div>
              <h3 className="text-xl font-serif font-bold text-secondary">Intelligent Discovery</h3>
              <p className="text-muted-foreground">
                Match with federal grants (NASA, NIH, NSF) based on high-resolution lab expertise and research alignment.
              </p>
            </div>

            {/* Step 3 */}
            <div className="space-y-4">
              <div className="bg-background/50 rounded-lg p-8 aspect-square flex items-center justify-center border border-border/50 card-shadow">
                <div className="text-5xl font-serif font-bold text-primary">03</div>
              </div>
              <h3 className="text-xl font-serif font-bold text-secondary">Automated Drafting</h3>
              <p className="text-muted-foreground">
                Generate Step-1 and Step-2 proposal narratives that comply with strict federal requirements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="font-serif text-4xl sm:text-5xl font-bold text-secondary mb-4">
              Powerful Features Built for Research Excellence
            </h2>
            <p className="text-lg text-muted-foreground">
              Everything you need to navigate the grants landscape with precision
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="border border-border/50 rounded-lg p-8 bg-card hover:border-primary/30 transition-colors card-shadow">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-6 h-6 text-secondary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-serif font-bold text-secondary mb-2">Compliance Guard</h3>
                  <p className="text-muted-foreground">
                    Automated word count and font tracking based on solicitation PDFs. Never miss compliance requirements again.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="border border-border/50 rounded-lg p-8 bg-card hover:border-primary/30 transition-colors card-shadow">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-6 h-6 text-secondary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-serif font-bold text-secondary mb-2">Institutional Memory</h3>
                  <p className="text-muted-foreground">
                    Access pre-written lab equipment and facilities descriptions. Reuse institutional knowledge across proposals.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="border border-border/50 rounded-lg p-8 bg-card hover:border-primary/30 transition-colors card-shadow">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-6 h-6 text-secondary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-serif font-bold text-secondary mb-2">RAG-Powered Matching</h3>
                  <p className="text-muted-foreground">
                    No generic keywords. We use vector embeddings to match your specific science with the right opportunities.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/30 bg-card/50">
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
                <li><a href="https://grantflow2.vercel.app/login" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Log In to Dashboard</a></li>
                <li><Link href="#" className="hover:text-foreground transition-colors">Features</Link></li>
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
