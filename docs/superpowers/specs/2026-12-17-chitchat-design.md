# ChitChat — Design Specification

**Date:** 2026-12-17  
**Status:** Draft (awaiting user approval & GitHub repo confirmation)

---

## 1. Intent & Why
Build **ChitChat**, an upgraded, zero-signup, ephemeral anonymous room-code chat web app inspired by `transfrly.com`. Unlike barebones anonymous chat tools, ChitChat combines **spy-grade zero-trace privacy** with **playful, live interactive room features**—and ships with a clean, bespoke UI free of "AI slop" (using **Stageshow** for the landing page's interactive product hero and strict anti-slop craft throughout).

## 2. Goals, Non-Goals, and Anti-Goals
- **Goals:**
  - Instant room creation with a short unique code (e.g., `X9K-42M`), shareable link, and QR code.
  - Zero accounts, zero real names—every participant gets an auto-generated anonymous persona (e.g., *Shadow Lynx*, *Velvet Owl*) and avatar.
  - True ephemerality: all rooms, messages, Q&A, polls, and doodles live **strictly in server RAM** with configurable room expiration (`15m`, `1h`, `24h`).
  - Client-side End-to-End Encryption (E2EE) via Web Crypto API (`AES-GCM`), with the key kept in the URL `#fragment` so the server only relays ciphertext.
  - Dead Drop privacy controls: per-message **Burn-After-Reading** timer, **Privacy Blur** on tab switch / hotkey, and a host **Nuke Room** button that vaporizes the room for all participants immediately.
  - Interactive room modes: **Chat** (typing indicators, live emoji reactions), **Anonymous Q&A** (with live upvoting), **Polls & Icebreakers** (1-click polls & prompt cards), and **Shared Doodle Pad** (ephemeral canvas).
  - Landing page featuring a **Stageshow**-crafted interactive product preview (no generic gradients, sparkle icons, or boxed-card clutter).
- **Non-Goals:**
  - User accounts, login/OAuth, persistent message history, or cloud database storage.
  - Native mobile apps (responsive web only).
- **Anti-Goals:**
  - Never persist chat contents to disk or a database.
  - Never ship generic "AI slop" aesthetics (purple-pink gradients, sparkle icons, floating glass cards with air on four sides, fake metrics).

## 3. Approaches Considered
1. **Next.js (App Router, TypeScript, Tailwind CSS) + Custom Node.js / Socket.IO In-Memory Server *(Selected)***
   - **Tradeoffs:** Single unified TypeScript codebase; true RAM-only storage with zero external DB/service dependencies; low-latency bi-directional WebSockets for chat, reactions, doodle strokes, countdowns, and instant room nuking. Scaling beyond one server later would require Redis pub/sub, which is acceptable for v1.
2. **Vite (React) + Managed Realtime (Supabase Realtime / PartyKit)**
   - **Tradeoffs:** Static hosting, but requires external accounts/API keys and gives less direct control over pure RAM-only zero-trace guarantees.

## 4. Architecture & UX Flow
- **Landing Page (`/`)**:
  - Focused two-action entry: **Create Room** (select timer `15m`/`1h`/`24h` + E2EE toggle) and **Join Room** (6-char code input).
  - **Stageshow Product Preview**: An authored miniature UI showcase demonstrating a room code join, an encrypted burn-after-read message, and a live reaction.
- **Room View (`/room/[code]`)**:
  - **Header**: Room code + copy/QR button, live expiration countdown, E2EE lock badge, assigned persona badge, **Privacy Blur** toggle, and host **Nuke Room** button.
  - **Workspace Tabs**:
    1. `Chat`: Real-time messages, burn-after-read toggle (`10s` / `30s`), floating reactions, typing indicator.
    2. `Q&A`: Submit anonymous questions/confessions and upvote live.
    3. `Polls`: Create quick polls or draw a random icebreaker prompt card.
    4. `Doodle`: Shared HTML5 canvas synced over Socket.IO, cleared when the room expires or is nuked.
- **Security & E2EE**:
  - When E2EE is enabled, the browser generates a 256-bit `AES-GCM` key and appends it to the URL `#fragment` (`#k=...`), which is never sent in HTTP requests. All message payloads, Q&A text, and poll options are encrypted/decrypted client-side.

## 5. Step-by-Step Build Milestones
Each milestone will be built, verified/tested, committed, and pushed one by one:
1. **Milestone 1**: Project scaffolding (Next.js + TypeScript + Tailwind + custom Socket.IO server) & clean base theme.
2. **Milestone 2**: In-memory Room Manager & Socket.IO protocol (create, join, expiration countdown, Nuke Room, random personas).
3. **Milestone 3**: Landing Page + **Stageshow** interactive product preview (rehearsed & anti-slop verified).
4. **Milestone 4**: Core Room UI + E2EE (Web Crypto `AES-GCM`), Live Chat, Burn-After-Reading, Reactions, & Privacy Blur.
5. **Milestone 5**: Interactive Tabs — Anonymous Q&A (upvoting), Polls & Icebreakers, and Shared Doodle Pad.
6. **Milestone 6**: End-to-end verification, responsive polish, and final checks.
