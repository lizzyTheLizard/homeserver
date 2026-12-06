import style from './Button.module.css'

export interface ButtonProps {
  ref?: React.RefObject<HTMLButtonElement>
  disabled?: boolean | undefined
  type?: 'submit' | 'reset' | 'button' | undefined
  variant?: 'primary' | 'secondary' | 'danger' | 'link'
  className?: string
  style?: React.CSSProperties
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  children?: React.ReactNode
}

/** An simple button
 */
export function Button({ variant, type = 'button', children, ...props }: ButtonProps) {
  const buttonClasses = [style.button, props.className ?? '', style[variant ?? 'primary']].join(' ')

  return (
    // oxlint-disable-next-line react/button-has-type -- type defaults to "button" and is restricted by ButtonProps
    <button {...props} type={type} className={buttonClasses}>
      {children}
    </button>
  )
}
