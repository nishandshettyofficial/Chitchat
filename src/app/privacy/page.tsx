import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy & Security',
  description:
    'Learn how Chitzi keeps temporary chat rooms private with browser-side AES-GCM encryption, zero accounts, and automatic room expiry.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy & Security | Chitzi',
    description:
      'Browser-side AES-GCM encryption, zero sign-up, and temporary rooms that self-destruct.',
    url: 'https://chitzi.sitenet.in/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl space-y-10">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Chitzi
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5" />
            Browser-side encryption
          </span>
        </header>

        <main className="space-y-8">
          <section className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Privacy &amp; Security on Chitzi
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Chitzi is built for temporary online conversations without accounts, phone numbers,
              or permanent chat history.
            </p>
          </section>

          <section className="liquid-glass space-y-3 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              1. No accounts or personal profiles
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              You never sign up or provide an email address. Before entering a room, you choose a
              temporary display name or emoji and an avatar for that session only.
            </p>
          </section>

          <section className="liquid-glass space-y-3 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              2. Browser-side AES-GCM encryption
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Messages and poll options are encrypted inside your browser using 256-bit AES-GCM
              with a PBKDF2-derived key before being transmitted. Room links keep the key fragment
              in the URL hash, which is never sent to the server.
            </p>
          </section>

          <section className="liquid-glass space-y-3 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              3. Temporary storage and instant Burn
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Rooms automatically expire after 15 minutes, 1 hour, or 24 hours, with a visible
              10-second final countdown. Individual messages can also self-destruct after 10 or 20
              seconds, and the room creator can burn the entire room at any time.
            </p>
          </section>

          <section className="liquid-glass space-y-3 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              4. Private rooms are never indexed
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              All private room routes are excluded from search engines via robots rules and
              <code className="mx-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs">noindex</code>
              metadata. Room codes, messages, and participant names never appear in sitemaps or
              public metadata.
            </p>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)]">
          <span>Chitzi — Temporary Private Chat Rooms</span>
          <div className="flex items-center gap-4">
            <Link href="/#how-it-works" className="hover:text-[var(--text-primary)]">
              How it works
            </Link>
            <Link href="/#features" className="hover:text-[var(--text-primary)]">
              Features
            </Link>
            <Link href="/#faq" className="hover:text-[var(--text-primary)]">
              FAQ
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
