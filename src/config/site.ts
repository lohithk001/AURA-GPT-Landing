export interface SocialLinkConfig {
  label: string;
  /** Set to your official profile URL when ready. Leave null to avoid fake/broken links. */
  url: string | null;
}

export const SITE_CONFIG = {
  brandName: 'AURA GPT',
  year: 2026,
  tagline: 'THE NEXT CHAPTER IS TAKING SHAPE.',
  status: 'COMING SOON.',
  newsletterHeading: 'BE THERE WHEN IT ARRIVES.',
  /**
   * Optional HTTP endpoint for newsletter signups (e.g. Formspree, Resend proxy,
   * Cloudflare Worker, or a Rust Axum API route). Configured via Vite env var:
   *   VITE_SUBSCRIBE_ENDPOINT=https://your-endpoint.example/subscribe
   *
   * When unset, the form honestly reports that no signup backend is configured
   * instead of pretending to persist email addresses.
   */
  subscribeEndpoint:
    (import.meta.env.VITE_SUBSCRIBE_ENDPOINT as string | undefined)?.trim() ||
    null,
  socials: {
    linkedin: {
      label: 'LinkedIn',
      url:
        (import.meta.env.VITE_LINKEDIN_URL as string | undefined)?.trim() ||
        null,
    },
    github: {
      label: 'GitHub',
      url:
        (import.meta.env.VITE_GITHUB_URL as string | undefined)?.trim() || null,
    },
  } satisfies Record<string, SocialLinkConfig>,
} as const;
