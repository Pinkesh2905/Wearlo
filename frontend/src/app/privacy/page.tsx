import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Lock, Cpu, Database } from 'lucide-react';
import { WearloLogo } from '@/components/WearloLogo';

export const metadata = {
  title: 'Privacy Policy — Wearlo',
  description: 'Wearlo privacy principles: local processing, zero third-party commercial AI sharing, and full wardrobe ownership.',
};

export default function PrivacyPage() {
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
          <div className="text-secondary text-xs font-semibold uppercase tracking-wider">Privacy & Trust Standard</div>
          <h1 className="text-4xl sm:text-5xl font-serif text-ink tracking-tight">Your wardrobe data stays strictly yours.</h1>
          <p className="text-secondary text-base leading-relaxed">
            At Wearlo, we believe clothing and personal style choices should remain personal. We operate on a strict local-first and self-hosted computation architecture.
          </p>
        </div>

        <div className="space-y-8 border-t border-hairline pt-8 text-sm leading-relaxed text-ink/90">
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <Cpu className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">1. Zero Third-Party Paid AI API Transmission</h2>
            </div>
            <p className="text-secondary pl-6">
              When you upload a garment photo, background removal (<code className="text-xs bg-[#F5F5F7] px-1 py-0.5 rounded">rembg</code>) and color extraction (<code className="text-xs bg-[#F5F5F7] px-1 py-0.5 rounded">colorthief</code> / <code className="text-xs bg-[#F5F5F7] px-1 py-0.5 rounded">CIEDE2000</code>) are executed exclusively on our self-hosted backend. Your images are never streamed, stored, or trained upon by third-party commercial LLM or vision providers.
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <Lock className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">2. Image Storage & Access Control</h2>
            </div>
            <p className="text-secondary pl-6">
              Garment photos are securely stored with signed, expiring URLs. Only your authenticated user account can access and query your digitized closet items.
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <Database className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">3. Complete Data Ownership & Deletion</h2>
            </div>
            <p className="text-secondary pl-6">
              You retain 100% ownership over all uploaded garments and logged outfit records. You can modify, delete individual items, or delete your entire account with immediate purging of associated image assets.
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-ink font-semibold">
              <ShieldCheck className="w-4 h-4 text-accent" />
              <h2 className="text-base font-semibold">4. Location & Weather Inquiries</h2>
            </div>
            <p className="text-secondary pl-6">
              Location coordinates provided for weather-adaptive suggestions are only used to fetch short-lived meteorological forecasts and are never monetized, tracked across ad networks, or sold.
            </p>
          </section>
        </div>

        <div className="border-t border-hairline pt-8 text-xs text-secondary">
          <p>Effective Date: August 2026. For privacy inquiries, reach out to <span className="text-ink font-medium">privacy@wearlo.local</span>.</p>
        </div>
      </main>
    </div>
  );
}
