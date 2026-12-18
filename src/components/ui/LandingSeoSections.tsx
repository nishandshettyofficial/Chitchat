import Link from 'next/link';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create a temporary room',
    body: 'Choose how long the room stays open (15 minutes, 1 hour, or 24 hours) and generate a random 6-digit room code.',
  },
  {
    step: '02',
    title: 'Share the code or QR link',
    body: 'Send the 6-digit code, invite link, or QR code to anyone you want to talk with. Everyone picks a display name and avatar before joining.',
  },
  {
    step: '03',
    title: 'Chat until expiry or Burn',
    body: 'Send encrypted messages, set 10s or 20s burn-after-read timers, run live polls, sketch on the shared doodle board, or burn the room anytime.',
  },
];

const FEATURES = [
  {
    title: 'No sign up or accounts',
    body: 'Join or host a private chat room in seconds without creating an account, linking a phone number, or leaving a profile behind.',
  },
  {
    title: 'Browser-side encryption',
    body: 'Messages and polls are encrypted in your browser with AES-GCM before leaving your device.',
  },
  {
    title: 'Self-destructing messages',
    body: 'Turn on 10-second or 20-second burn timers on individual messages so sensitive drops fade and disappear automatically.',
  },
  {
    title: 'Live polls & shared doodle',
    body: 'Create multi-option polls for quick group decisions or sketch together on a real-time collaborative canvas.',
  },
  {
    title: 'Host Burn & Guest Exit',
    body: 'Only the room creator can burn the room for everyone. Guests can exit anytime without closing the room for others.',
  },
  {
    title: 'Privacy Blur',
    body: 'Blur the entire workspace with one click whenever someone walks past your screen.',
  },
];

const FAQS = [
  {
    q: 'Do I need an account or email to use Chitzi?',
    a: 'No. Chitzi works without accounts, logins, or phone numbers. Just create a room or enter a 6-digit code, pick a temporary name and avatar, and start chatting.',
  },
  {
    q: 'How long does a temporary chat room stay active?',
    a: 'You choose 15 minutes, 1 hour, or 24 hours when creating a room. A live countdown runs in the top bar, followed by a 10-second warning before the room burns automatically.',
  },
  {
    q: 'Are messages encrypted?',
    a: 'Yes. Every room uses browser-side 256-bit AES-GCM encryption with a PBKDF2-derived key so message text is encrypted before it leaves your browser.',
  },
  {
    q: 'Can guests burn a room created by someone else?',
    a: 'No. Only the person who created the room holds the host token required to burn the room. Guests see an Exit button to leave cleanly.',
  },
  {
    q: 'Are private rooms indexed by Google or search engines?',
    a: 'No. All /room/* URLs are marked noindex and disallowed in robots.txt, and room codes or messages are never included in the sitemap.',
  },
];

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'Chitzi',
      url: 'https://chitzi.sitenet.in',
      description:
        'Create private chat rooms instantly with Chitzi. Share a room link or code and enjoy temporary online conversations.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Chitzi',
      applicationCategory: 'CommunicationApplication',
      operatingSystem: 'Web',
      url: 'https://chitzi.sitenet.in',
      description:
        'Anonymous, temporary online chat rooms with browser-side encryption, burn-after-read messages, live polls, and a shared doodle canvas.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ],
};

export function LandingSeoSections() {
  return (
    <div className="relative z-10 border-t border-[var(--border-subtle)] px-6 py-16 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />

      <div className="mx-auto max-w-6xl space-y-20">
        {/* How It Works */}
        <section id="how-it-works" className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              How Chitzi works
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Start an anonymous room in three quick steps—no app download or registration.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <article key={item.step} className="liquid-glass space-y-2.5 rounded-2xl p-6">
                <span className="text-xs font-medium text-[var(--text-muted)]">{item.step}</span>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Built for private, temporary conversations
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Everything inside a room is designed to stay lightweight, encrypted, and ephemeral.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => (
              <article key={feat.title} className="liquid-glass space-y-2 rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{feat.title}</h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{feat.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Frequently asked questions
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Straightforward answers on how rooms, encryption, and auto-expiry work.
            </p>
          </div>

          <div className="liquid-glass divide-y divide-[var(--border-subtle)] rounded-2xl">
            {FAQS.map((item) => (
              <div key={item.q} className="space-y-1.5 p-6">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.q}</h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Public Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-8 text-xs text-[var(--text-muted)]">
          <span>Chitzi — Anonymous temporary chat rooms</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <a href="#how-it-works" className="hover:text-[var(--text-primary)]">
              How it works
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)]">
              FAQ
            </a>
            <Link href="/privacy" className="hover:text-[var(--text-primary)]">
              Privacy &amp; Security
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
