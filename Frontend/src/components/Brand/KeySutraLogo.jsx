import React from 'react';

/**
 * KeySutra Brand Logo System
 * Variants:
 *  - horizontal: Icon + "KeySutra" wordmark (with optional tagline)
 *  - compact: Compact sidebar header lockup
 *  - icon: Icon-only mark
 * Tones:
 *  - auto: Adapts dynamically to light/dark CSS tokens
 *  - light: Explicit light-background treatment (Terracotta & Deep Brown)
 *  - dark: Explicit dark-background treatment (Peach, Copper & Ivory)
 */
const KeySutraLogo = ({
  variant = 'horizontal',
  tone = 'auto',
  showTagline = false,
  size = 'md',
  className = '',
}) => {
  const iconDimensions = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14',
  }[size] || 'w-9 h-9';

  const textSize = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-3xl',
  }[size] || 'text-xl';

  const getPalette = () => {
    if (tone === 'light') {
      return {
        primaryStroke: '#8E3214',
        secondaryStroke: '#D47C4B',
        nodeFill: '#397F78',
        wordmarkPrimary: '#38251D',
        wordmarkAccent: '#8E3214',
        tagline: '#66564C',
        tileBg: '#F5E6DA',
        tileBorder: '#E8D6C9',
      };
    }
    if (tone === 'dark') {
      return {
        primaryStroke: '#F5DCC3',
        secondaryStroke: '#F6B58D',
        nodeFill: '#76B7A8',
        wordmarkPrimary: '#F5DCC3',
        wordmarkAccent: '#F6B58D',
        tagline: '#D0AD96',
        tileBg: '#493025',
        tileBorder: '#604435',
      };
    }
    return {
      primaryStroke: 'var(--ks-brand-primary)',
      secondaryStroke: 'var(--ks-brand-accent)',
      nodeFill: 'var(--ks-ai-accent)',
      wordmarkPrimary: 'var(--ks-text-heading)',
      wordmarkAccent: 'var(--ks-brand-primary)',
      tagline: 'var(--ks-text-body)',
      tileBg: 'var(--ks-bg-secondary)',
      tileBorder: 'var(--ks-border)',
    };
  };

  const palette = getPalette();

  const SymbolMark = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${iconDimensions} flex-shrink-0`}
      aria-hidden="true"
    >
      {/* Subtle architectural frame */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill={palette.tileBg}
        stroke={palette.tileBorder}
        strokeWidth="2"
      />
      {/* Four-part interwoven geometric lattice (Sutra threads + Jaali symmetry) */}
      <path
        d="M32 10L44 22L32 34L20 22L32 10Z"
        stroke={palette.primaryStroke}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M32 30L44 42L32 54L20 42L32 30Z"
        stroke={palette.secondaryStroke}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 32L22 20L34 32L22 44L10 32Z"
        stroke={palette.primaryStroke}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M30 32L42 20L54 32L42 44L30 32Z"
        stroke={palette.secondaryStroke}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Central AI aperture & connected key node */}
      <circle
        cx="32"
        cy="32"
        r="5"
        fill={palette.nodeFill}
        stroke={palette.tileBg}
        strokeWidth="1.5"
      />
    </svg>
  );

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center justify-center ${className}`} aria-label="KeySutra">
        {SymbolMark}
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {SymbolMark}
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight ${textSize}`}
          style={{ color: palette.wordmarkPrimary }}
        >
          Key<span style={{ color: palette.wordmarkAccent }}>Sutra</span>
        </span>
        {(showTagline || variant === 'compact') && (
          <span
            className="text-[10px] font-medium tracking-wide mt-0.5"
            style={{ color: palette.tagline }}
          >
            {variant === 'compact' ? 'Work, Connected.' : 'Work, Connected Intelligently.'}
          </span>
        )}
      </div>
    </div>
  );
};

export default KeySutraLogo;
