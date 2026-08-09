import Link from 'next/link';
import { ArrowLeft, FileText, CheckCircle2 } from 'lucide-react';
import { WearloLogo } from '@/components/WearloLogo';

export const metadata = {
  title: 'Terms of Service — Wearlo',
  description: 'Wearlo platform terms of service and acceptable use.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-bg text-ink font-sans">
      <header className="border-b border-hairline bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-secondary hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Wearlo</span>
          </Link>
          <WearloLogo variant="horizontal" size="sm" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4">
          <div className="text-secondary text-xs font-semibold uppercase tracking-wider">Service Agreement</div>
          <h1 className="text-4xl sm:text-5xl font-serif text-ink tracking-tight">Terms of Service</h1>
          <p className="text-secondary text-base leading-relaxed">
            By accessing or using the Wearlo digital wardrobe and outfit recommendation platform, you agree to these terms.
          </p>
        </div>

        <div className="space-y-8 border-t border-hairline pt-8 text-sm leading-relaxed text-ink/90">
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <CheckCircle2 className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">1. Account Registration & Security</h2>
            </div>
            <p className="text-secondary pl-6">
              You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your digital wardrobe profile.
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <CheckCircle2 className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">2. User Content & Upload Guidelines</h2>
            </div>
            <p className="text-secondary pl-6">
              You retain all rights to the garment images and wardrobe information you upload to Wearlo. You agree not to upload abusive, unlawful, or infringing content.
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <CheckCircle2 className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">3. Platform Services & Availability</h2>
            </div>
            <p className="text-secondary pl-6">
              Wearlo provides algorithmic, rule-based outfit recommendations and packing assistance. We strive for high reliability and uptime, operating with self-hosted processing pipelines.
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <FileText className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">4. Termination & Account Removal</h2>
            </div>
            <p className="text-secondary pl-6">
              You may terminate your account at any time. Upon termination, your closet items and associated photos will be purged from our database and storage buckets.
            </p>
          </section>
        </div>

        <div className="border-t border-hairline pt-8 text-xs text-secondary">
          <p>Effective Date: August 2026. For questions regarding terms, contact <span className="text-ink font-medium">legal@wearlo.local</span>.</p>
        </div>
      </main>
    </div>
  );
}
