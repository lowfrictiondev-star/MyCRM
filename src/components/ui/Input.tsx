import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface FieldProps {
  label: string;
  children: ReactNode;
  className?: string;
  hint?: string;
  error?: string;
  required?: boolean;
}

export function Field({ label, children, className = '', hint, error, required }: FieldProps) {
  return (
    <div className={className}>
      <label className="label">
        {label}
        {required && <span className="text-error-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-error-500 mt-1">{error}</p>}
      {!error && hint && <p className="text-xs text-ink-400 mt-1">{hint}</p>}
    </div>
  );
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function TextInput({ invalid, className = '', ...rest }: TextInputProps) {
  return (
    <input
      className={`input ${invalid ? 'border-error-400 focus:border-error-400 focus:ring-error-500/10' : ''} ${className}`}
      {...rest}
    />
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export function Select({ invalid, className = '', children, ...rest }: SelectProps) {
  return (
    <select
      className={`input appearance-none bg-no-repeat bg-[right_0.75rem_center] bg-[length:1.25rem] pr-9
        bg-[url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")]
        ${invalid ? 'border-error-400' : ''} ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function TextArea({ invalid, className = '', ...rest }: TextAreaProps) {
  return (
    <textarea
      className={`input min-h-[80px] resize-y ${invalid ? 'border-error-400' : ''} ${className}`}
      {...rest}
    />
  );
}
