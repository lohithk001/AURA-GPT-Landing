/**
 * Shared cinematic easing curves and timing tokens for GSAP and Framer Motion.
 * Every curve prioritizes deliberate deceleration and zero bounce.
 */
export const MOTION = {
  /** Primary architectural ease: swift launch, razor-slow settle. */
  easeEditorial: [0.16, 1, 0.3, 1] as const,
  /** GSAP equivalent of easeEditorial (custom cubic-bezier curve name). */
  gsapEditorial: 'expo.out',
  /** Smooth weighted curve for horizontal sweeps and aperture masks. */
  gsapSweep: 'power4.inOut',
  /** Gentle deceleration for subtle opacity / drift transitions. */
  gsapDrift: 'power3.out',
  /** Shared micro-interaction timing in seconds. */
  micro: 0.35,
  /** Standard reveal duration in seconds. */
  reveal: 1.05,
  /** Opening preloader cadence (seconds). */
  preloaderTotal: 3.1,
} as const;
