import { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
  icon?: ReactNode;
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  children,
  icon,
  size = 'md',
  className = '',
  ...rest
}: ButtonProps) {
  const variantClass = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
  }[variant];

  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : '';

  return (
    <button className={`${variantClass} ${sizeClass} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
}
