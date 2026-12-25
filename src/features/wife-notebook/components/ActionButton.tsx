import React from 'react';
import type { IconType } from 'react-icons';

const BASE =
  'w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 font-sans text-ios-subheadline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-paper';

// Primary matches the red case-file button; secondary is the shared dark button.
const VARIANTS = {
  primary: 'game-btn-primary min-h-[48px] text-white',
  secondary: 'game-btn-secondary min-h-[48px] text-game-paper',
} as const;

export const ActionButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof VARIANTS;
    icon?: IconType;
    'data-testid'?: string;
  }
> = ({ variant = 'primary', icon: Icon, children, ...props }) => (
  <button type="button" className={`${BASE} ${VARIANTS[variant]}`} {...props}>
    {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
    <span>{children}</span>
  </button>
);
