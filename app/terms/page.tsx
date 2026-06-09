'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'

export default function TermsOfService() {
  const [activeSection, setActiveSection] = useState('legal-notice')

  const sections = [
    { id: 'legal-notice', title: 'Legal Notice' },
    { id: 'as-is-license', title: 'AS IS Software License' },
    { id: 'limitation-liability', title: 'Limitation of Liability' },
    { id: 'investigator-accountability', title: 'Investigator Accountability' },
    { id: 'no-funding-promise', title: 'No Promise of Funding' },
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
            <div className="prose prose-invert max-w-none space-y-8">
              {/* Legal Notice Warning Box */}
              <div id="legal-notice" className="border-l-4 border-amber-500/70 bg-amber-500/10 rounded-r-lg p-6 not-prose">
                <div className="flex gap-4">
                  <AlertTriangle className="w-6 h-6 text-amber-500/70 flex-shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-serif text-lg font-bold text-amber-400/90 mb-3">
                      LEGAL NOTICE
                    </h2>
                    <p className="text-sm leading-relaxed text-foreground">
                      GRANTFLOW IS PROVIDED COMPLETELY FREE OF CHARGE. BY USING THIS TOOL, YOU ACKNOWLEDGE AND AGREE THAT YOU DO SO AT YOUR OWN RISK. THE PLATFORM OPERATES WITH ABSOLUTELY ZERO LIABILITY, ZERO GUARANTEES, AND NO PROMISES OF ACCURACY, SUCCESS, OR COMPLETENESS.
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 1: AS IS Software License */}
              <section id="as-is-license" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  1. "AS IS" Software License & No Warranties
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    GrantFlow is an experimental administrative utility provided entirely free of charge for academic exploration. The service is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, either express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, accuracy of AI generation, or non-infringement.
                  </p>
                </div>
              </section>

              {/* Section 2: Complete Limitation of Liability */}
              <section id="limitation-liability" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  2. Complete Limitation of Liability
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    To the maximum extent permitted by applicable law, in no event shall the creators, developers, or owners of GrantFlow be liable for any direct, indirect, incidental, special, exemplary, punitive, or consequential damages (including, but not limited to, procurement of substitute goods or services; loss of use, data, or profits; academic disqualification; missed grant deadlines; or business interruption) however caused and on any theory of liability, whether in contract, strict liability, or tort arising in any way out of the use of this free software.
                  </p>
                </div>
              </section>

              {/* Section 3: Investigator & Institutional Accountability */}
              <section id="investigator-accountability" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  3. Investigator & Institutional Accountability
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    GrantFlow provides automated search algorithms and generative framework text using artificial intelligence. It does not replace formal verification. The user (Principal Investigator, researcher, or administrator) holds sole and absolute responsibility for verifying the truth, accuracy, compliance, formatting, margin tolerances, page constraints, and ethical alignments of any output generated by the tool before submitting items to the Office of Sponsored Research (OSR) or funding agencies (such as NIH, NSF, or DoD).
                  </p>
                </div>
              </section>

              {/* Section 4: No Promise of Funding Success */}
              <section id="no-funding-promise" className="scroll-mt-24">
                <h2 className="font-serif text-3xl font-bold text-secondary mb-4">
                  4. No Promise of Funding Success
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    Using GrantFlow does not guarantee, imply, or promise grant acquisition, proposal approval, or funding selection. The tool is purely an administrative processing assistant.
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
