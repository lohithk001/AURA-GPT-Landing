import type { SVGProps } from 'react';

/**
 * Exact custom geometric vector paths for the official AURA GPT wordmark,
 * measured directly from the brand identity sheet (773 × 81 coordinate field).
 */
export const AURA_WORDMARK_PATHS = {
  aura: {
    viewBox: '0 0 444 82',
    a1: 'M0 79L52.5 5Q61 -3.5 69.5 5L122 79H101L61 21.5L21 79Z',
    u: 'M127 5H144V45C144 59 151 66 171 66C191 66 198 59 198 45V5H215V46C215 69 200 80 171 80C142 80 127 69 127 46Z',
    r: 'M229 5H291C311 5 318 14 318 29C318 42 311 51 293 52L318 79H297L272 52H259V40H290C299 40 301 35 301 29C301 22 299 18 290 18H246V79H229Z',
    a2: 'M327 79L376.5 5Q385 -3.5 393.5 5L443 79H422L385 21.5L348 79Z',
  },
  gpt: {
    viewBox: '480 0 293 82',
    g: 'M576 13H526C503 13 498 22 498 40C498 57 505 66 527 66H552C561 66 563 60 563 48H526V35H580V48C580 69 570 79 549 79H524C495 79 481 64 481 40C481 15 495 0 526 0H576Z',
    p: 'M594 5H655C676 5 683 14 683 30C683 46 675 55 655 55H611V79H594ZM611 18V42H653C663 42 666 38 666 30C666 22 663 18 653 18Z',
    t: 'M692 5H772V18H740V79H724V18H692Z',
  },
} as const;

interface AuraWordmarkProps extends SVGProps<SVGSVGElement> {
  /** Which segment of the lockup to render */
  part?: 'full' | 'aura' | 'gpt';
  /** Solid filled lettering or crisp monochrome hairline outline */
  variant?: 'solid' | 'outline';
  /** Stroke width when variant="outline" */
  outlineWidth?: number;
  /** Accessible label; omit for decorative usage */
  label?: string;
}

export function AuraWordmark({
  part = 'full',
  variant = 'solid',
  outlineWidth = 1.6,
  label,
  className = '',
  ...props
}: AuraWordmarkProps) {
  const isDecorative = !label;
  const viewBox =
    part === 'aura'
      ? AURA_WORDMARK_PATHS.aura.viewBox
      : part === 'gpt'
        ? AURA_WORDMARK_PATHS.gpt.viewBox
        : '0 0 773 82';

  const shapeProps =
    variant === 'outline'
      ? {
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: outlineWidth,
          vectorEffect: 'non-scaling-stroke' as const,
          strokeLinejoin: 'round' as const,
        }
      : {
          fill: 'currentColor',
        };

  return (
    <svg
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : label}
      aria-hidden={isDecorative ? true : undefined}
      {...props}
    >
      {(part === 'full' || part === 'aura') && (
        <>
          <path d={AURA_WORDMARK_PATHS.aura.a1} {...shapeProps} />
          <path d={AURA_WORDMARK_PATHS.aura.u} {...shapeProps} />
          <path d={AURA_WORDMARK_PATHS.aura.r} {...shapeProps} />
          <path d={AURA_WORDMARK_PATHS.aura.a2} {...shapeProps} />
        </>
      )}

      {(part === 'full' || part === 'gpt') && (
        <>
          <path d={AURA_WORDMARK_PATHS.gpt.g} {...shapeProps} />
          <path
            d={AURA_WORDMARK_PATHS.gpt.p}
            fillRule="evenodd"
            clipRule="evenodd"
            {...shapeProps}
          />
          <path d={AURA_WORDMARK_PATHS.gpt.t} {...shapeProps} />
        </>
      )}
    </svg>
  );
}
