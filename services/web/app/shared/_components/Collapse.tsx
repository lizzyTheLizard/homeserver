import { Icon } from './Icon'
import style from './Collapse.module.css'
import { useState } from 'react'

export interface CollapseProps {
  header: string
  initiallyExpanded?: boolean
}

/**
 * A collapsible container element that can hold any content
 */
export function Collapse({ children, header, initiallyExpanded }: React.PropsWithChildren<CollapseProps>) {
  const [expanded, setExpanded] = useState(initiallyExpanded ?? false)

  if (!expanded) {
    return (
      <div
        className={style.box}
        onClick={() => {
          setExpanded(true)
        }}
      >
        <button type="button" className={style.header} name="Collapse">
          <Icon className={style.icon} name="caretRight" />
          {header}
        </button>
      </div>
    )
  }
  return (
    <div
      className={style.box}
      onClick={() => {
        setExpanded(false)
      }}
    >
      <button type="button" className={style.header} name="Collapse">
        <Icon className={style.icon} name="caretDown" />
        {header}
      </button>
      <div
        className={style.content}
        onClick={e => {
          e.stopPropagation()
        }}
      >
        {children}
      </div>
    </div>
  )
}
