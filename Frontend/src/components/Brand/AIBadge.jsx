import React from 'react';
import { HiOutlineSparkles } from 'react-icons/hi2';

/**
 * Subtle intelligence indicator for KeySutra's automated insights & telemetry.
 * Uses Muted Teal (#397F78 / #76B7A8) accents without neon or generic sci-fi aesthetics.
 */
export const AIBadge = ({ label = 'Sutra Intelligence', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border tracking-wide ${className}`}
    style={{
      backgroundColor: 'var(--ks-ai-soft)',
      color: 'var(--ks-ai-accent)',
      borderColor: 'var(--ks-ai-border)',
    }}
  >
    <HiOutlineSparkles className="text-xs flex-shrink-0" />
    <span>{label}</span>
  </span>
);

export const AIInsightPanel = ({ title, children, badge = 'Automated Insight', className = '' }) => (
  <div
    className={`rounded-2xl border p-5 texture-manuscript transition-colors ${className}`}
    style={{
      backgroundColor: 'var(--ks-bg-surface)',
      borderColor: 'var(--ks-ai-border)',
      boxShadow: 'var(--ks-shadow-sm)',
    }}
  >
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="flex items-center gap-2">
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: 'var(--ks-ai-accent)' }}
        />
        <h3 className="text-xs font-bold uppercase tracking-wider text-ks-heading">{title}</h3>
      </div>
      <AIBadge label={badge} />
    </div>
    {children}
  </div>
);

export default AIBadge;
