import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { cn } from '../../../utils/helpers'
import styles from './FormField.module.css'

export interface FormFieldProps {
  label: string
  hint?: string
  error?: string
  required?: boolean
  multiline?: boolean
  className?: string
  inputClassName?: string
  children?: ReactNode
  inputProps?: InputHTMLAttributes<HTMLInputElement>
  textareaProps?: TextareaHTMLAttributes<HTMLTextAreaElement>
}

export function FormField({
  label,
  hint,
  error,
  required,
  multiline = false,
  className,
  inputClassName,
  children,
  inputProps,
  textareaProps,
}: FormFieldProps) {
  const controlId = inputProps?.id ?? textareaProps?.id

  return (
    <div className={cn(styles.field, className)}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
        {required && <span className={styles.required}>*</span>}
      </label>

      {children ?? (
        multiline ? (
          <textarea
            className={cn(styles.control, styles.textarea, inputClassName, error && styles.hasError)}
            {...textareaProps}
          />
        ) : (
          <input
            className={cn(styles.control, inputClassName, error && styles.hasError)}
            {...inputProps}
          />
        )
      )}

      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}
