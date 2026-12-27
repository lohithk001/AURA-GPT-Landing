# AURA GPT — Coming Soon

A monochrome, typography-first Coming Soon landing page for **AURA GPT**, an independent AI intelligence project built from scratch in Rust.

## Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **GSAP** + **ScrollTrigger** (opening timeline, logo stroke/clip reveals, scroll-scrubbed sequences)
- **Framer Motion** (UI state transitions & `MotionConfig reducedMotion="user"`)
- **Lenis** (smooth scrolling synced to GSAP's ticker; bypassed under `prefers-reduced-motion`)
- **Lucide React** (minimal functional icons only)

## Project Structure

```text
├── public/
│   └── favicon.svg                 # Monochrome geometric A favicon
├── src/
│   ├── animations/
│   │   └── motionConfig.ts         # Shared easing curves and timing tokens
│   ├── audio/
│   │   ├── AudioContext.tsx        # Session preference, autoplay guard, reduced-audio mode
│   │   └── auraAudioEngine.ts      # Original procedural Web Audio synthesizer & master bus
│   ├── components/
│   │   ├── AuraLogo.tsx            # Official rounded-chevron A emblem
│   │   ├── AuraWordmark.tsx        # Official custom AURA GPT vector wordmark
│   │   ├── FilmGrain.tsx           # Procedural static analog grain layer
│   │   ├── Footer.tsx              # Minimal footer with configurable links
│   │   ├── Header.tsx              # Quiet fixed bar + scroll progress hairline
│   │   ├── Hero.tsx                # Full-viewport opening hero composition
│   │   ├── HorizonFlare.tsx        # Anamorphic silver-white horizon light flare
│   │   ├── LogoReveal.tsx          # Reusable stroke-to-solid A reveal
│   │   ├── Newsletter.tsx          # Accessible launch notification signup
│   │   ├── Preloader.tsx           # 6-beat cinematic opening sequence
│   │   ├── SoundToggle.tsx         # Minimal accessible Sound On/Off control
│   │   └── TeaserSequence.tsx      # Compositions A–D (Identity, Typography, Anticipation, Reveal)
│   ├── config/
│   │   └── site.ts                 # Brand copy, endpoint, and social URL config
│   ├── hooks/
│   │   └── useReducedMotion.ts     # Reactive prefers-reduced-motion hook
│   ├── services/
│   │   └── subscription.ts         # Integration-ready signup adapter
│   ├── styles/
│   │   └── index.css               # Design tokens, grain, monochrome utilities
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── .env.example
├── index.html                      # Meta tags, fonts, and <noscript> fallback
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Getting Started

```bash
pnpm install
pnpm dev
```

Build and preview production output:

```bash
pnpm typecheck
pnpm build
pnpm preview
```

## Connecting a Real Notification Backend

This site **never pretends to store emails** when no backend is configured. Configure `VITE_SUBSCRIBE_ENDPOINT` in your `.env` or hosting environment:

```env
VITE_SUBSCRIBE_ENDPOINT=https://your-endpoint.example.com/subscribe
```

### Request Contract

`src/services/subscription.ts` sends:

```http
POST <VITE_SUBSCRIBE_ENDPOINT>
Content-Type: application/json
Accept: application/json

{
  "email": "user@domain.com",
  "source": "aura-gpt-landing",
  "timestamp": "2026-12-25T00:00:00.000Z"
}
```

### Response Handling

- Any `2xx` response marks the form as **Confirmed** and renders `response.message` if provided.
- Any `4xx`/`5xx` response displays `response.error` or `response.message` (with a safe fallback).
- Network failures show an accessible retry message and focus returns to the input on validation/submission errors.

### Quick Integration Options

- **Formspree**: Create a form endpoint and set `VITE_SUBSCRIBE_ENDPOINT=https://formspree.io/f/<id>`.
- **Cloudflare Worker / Resend**: Expose a tiny CORS-enabled `POST /subscribe` route forwarding to Resend Audiences or D1/KV.
- **Rust (Axum)**: Handle `POST /subscribe` in your own backend with `axum::Json<SubscribePayload>` and persist to Postgres/SQLite.

## Configuring Social Links

Set optional environment variables (or edit `src/config/site.ts`):

```env
VITE_LINKEDIN_URL=https://www.linkedin.com/company/your-handle
VITE_GITHUB_URL=https://github.com/your-org
```

When unset, LinkedIn and GitHub render as muted non-interactive labels so no placeholder or fake links ship.

## Cinematic Sound Design

An optional, restrained procedural sound experience built entirely with the native **Web Audio API** (zero external audio files, zero licensing ambiguity, and zero impact on page completeness when muted):

- **Sound on by default**: Attempts to start immediately on load and remembers mute/unmute state for the current session in `sessionStorage` (`aura-sound-preference`). When browser autoplay policy suspends `AudioContext` on first load, audio unlocks seamlessly on the visitor's first interaction anywhere on the page. Users can mute or re-enable anytime via the visible **Sound On / Sound Off** control.
- **Original synthesis palette**: Open-fifth low-frequency cinematic drone (`D1 / A1 / D2`), evolving dark atmospheric room texture, custom 4.6s stereo dark-gallery convolution reverb, soft reverse swells, brushed-titanium modal logo resonance, stereo-panned gentle whooshes, and a restrained low-end impact passed through a mastering limiter to prevent sudden spikes.
- **GSAP-synchronized**: Cue playback is locked directly to GSAP timeline callbacks in the Preloader, Hero entrance, Final Reveal (`COMING SOON.`), and `LogoReveal`. Scroll chapters use non-repetitive, cooldown-gated cues plus smooth continuous ambient filter modulation.
- **Reduced-motion & reduced-audio support**: Automatically shifts to a calm, lower-gain ambient mode (disabling reverse swells, spatial pans, and impacts) when `prefers-reduced-motion: reduce` or `prefers-reduced-audio: reduce` is enabled. Smoothly fades out on mute, tab hide, and exit.

## Accessibility & Motion

- Full `prefers-reduced-motion` support: skips the preloader immediately, disables Lenis smooth scroll, keeps all copy visible in its final state, and disables spatial scroll parallax.
- Keyboard-accessible **Skip** control during the opening sequence and a skip-to-content link at the top of the document.
- Monochrome high-contrast text (`#FFFFFF`, `#D4D4D4`, `#8A8A8A` on `#050505`).
- Synchronized `aria-invalid`, conditional `aria-describedby` error linking, and polite live status announcements on the email form.
- Graceful `<noscript>` fallback in `index.html`.

## Deployment

The build output is a static bundle in `dist/`, ready for any static host:

- **Vercel / Netlify / Cloudflare Pages**: Set build command to `pnpm build`, output directory to `dist`, and add `VITE_SUBSCRIBE_ENDPOINT`, `VITE_LINKEDIN_URL`, and `VITE_GITHUB_URL` as environment variables.
