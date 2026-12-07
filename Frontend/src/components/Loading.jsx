import React from 'react';
import KeySutraLogo from './Brand/KeySutraLogo';

const Loading = ({ message = 'Connecting workspace...' }) => {
  return (
    <div className="flex flex-col justify-center items-center py-14 gap-4">
      <div className="relative flex items-center justify-center">
        <div
          className="animate-spin rounded-full h-14 w-14 border-2 border-t-transparent"
          style={{ borderColor: 'var(--ks-border-strong)', borderTopColor: 'var(--ks-brand-primary)' }}
        />
        <div className="absolute">
          <KeySutraLogo variant="icon" size="sm" />
        </div>
      </div>
      <span className="text-sm font-medium text-ks-body tracking-wide">{message}</span>
    </div>
  );
};

export default Loading;
