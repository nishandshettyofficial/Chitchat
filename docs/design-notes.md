# ChitChat — Design & Anti-Slop Notes

## 1. Unified Theme & Color Theory
- **Default Dark Mode (`data-theme="dark"`)**: Pure `#000000` background paired with the **SideRays** WebGL shader (`ogl` + GLSL volumetric shafts in `#ffffff` and `#a1a1aa` fanning from the top-right corner with smooth cursor lean and `prefers-reduced-motion` guard).
- **Day Mode (`data-theme="light"`)**: Cool alabaster-slate `#f4f6f9` ground with a subtle `24px × 24px` hairline grid (`rgba(15, 23, 42, 0.045)`), scoped strictly to light mode.
- **Pure Monochrome Palette**: High-contrast `#f8fafc` / `#0f172a` primary ink and `#0d0f13` / `#ffffff` surfaces. All blue, purple, and emerald AI-default accents were removed.
- **Stealth Theme Switch**: No visible Day/Dark button—clicking the `ChitChat` wordmark toggles themes and persists the choice in `localStorage` (`chitchat-theme`).

## 2. Surfaces, Components & Layout
- **Liquid Glass Capsule Navbar (`CardNav`)**: `.liquid-glass` `rounded-full` top bar with a 2-line menu toggle + `ChitChat` on the left, section links (`Identity`, `Self-Destruct`, `Room Tools`) in the center, and a `Zero-Trace` lock badge on the right. Expanding the menu opens a GPU-only `transform` + `opacity` drawer of 3 `.reflective-card` panels.
- **Separated Create & Join Controls**: Un-boxed `15 min` / `1 hour` / `24 hours` lifespan pills + `Encrypted` toggle + `Create Room` pill CTA on top, separated by a hairline `or join with a code` divider from a `.liquid-glass` **6-slot underline Join Now bar**.
- **Reflective Card Playing-Card Fan (`InfoFlashcards`)**: Three fanned metallic cards (`-7deg` / `0deg` / `+7deg`) with cursor-driven 3D tilt (`prefers-reduced-motion` guarded) and radial specular glare. Clicking any card slides and pops it up into the center.
- **Liquid Glass Footer Strip**: Floating 3-column `.liquid-glass` bar summarizing `No accounts or names`, `Encrypted in your browser`, and `Wiped from memory`.

## 3. Typography & Interactions
- **Native System Fonts**: Removed Google Webfonts (`DM Sans`, `Figtree`, `IBM Plex Mono`, `JetBrains Mono`) in favor of `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` and `tabular-nums`, reserving `ui-monospace` strictly for 6-character room codes.
- **Pointer Cursors**: Global `cursor: pointer` on all interactive controls (`button:not(:disabled)`, `a[href]`, `[role="button"]`, `[role="switch"]`, `select`, `summary`) and `cursor: not-allowed` on disabled buttons.

## 4. AI Slop Removed
- Removed the green-dot `RAM-only · Zero accounts` status pill above the hero headline.
- Removed uppercase bordered badge boxes (`IDENTITY`, `SELF-DESTRUCT`, `INSIDE A ROOM`) and tracked uppercase tags (`01 · PRIVACY`).
- Removed duplicate `Create`, `Join`, `Explore`, and `New Room` buttons from the navbar.
- Removed `transition-all` and `grid-template-rows` height animations on `backdrop-filter` elements that caused frame lag.
- Removed `Sparkles` icons, raw emojis in UI chrome, skeleton placeholder blobs, and non-null assertions (`!`).
- Removed unused dead files (`RoomHeader.tsx`, `ChitChatStage.tsx`) and fixed dark-mode button contrast bugs (`bg-[var(--accent)] text-white` → `bg-[var(--text-primary)] text-[var(--bg-ground)]`).
