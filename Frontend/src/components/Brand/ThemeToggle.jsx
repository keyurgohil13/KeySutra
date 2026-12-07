import React from 'react';
import { IoSunnyOutline, IoMoonOutline } from 'react-icons/io5';
import { useTheme } from '../../Context/ThemeContext';

const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      title={`Switch to ${isDark ? 'Sandstone Light' : 'Deep Earth Dark'} mode`}
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-ks-border bg-ks-surface hover:bg-ks-secondary text-ks-heading transition-all duration-200 shadow-ks-xs active:scale-95 ${className}`}
    >
      {isDark ? (
        <IoSunnyOutline className="text-lg text-ks-copper" />
      ) : (
        <IoMoonOutline className="text-lg text-ks-primary" />
      )}
      {showLabel && (
        <span className="text-xs font-semibold">
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </span>
      )}
    </button>
  );
};

export default ThemeToggle;
