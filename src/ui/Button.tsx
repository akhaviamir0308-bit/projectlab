import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'icon' | 'danger' | 'text'

const classMap: Record<Variant, string> = {
  primary: 'primary-button',
  secondary: 'secondary-button',
  icon: 'icon-button',
  danger: 'delete-button',
  text: 'text-button',
}

export function Button({
  variant = 'secondary',
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  children?: ReactNode
}) {
  return (
    <button type="button" className={`${classMap[variant]} ${className}`.trim()} {...rest}>
      {children}
    </button>
  )
}
