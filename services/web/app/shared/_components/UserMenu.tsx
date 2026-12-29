'use client'
import { Icon } from '@/app/shared/_components/Icon'
import { useEffect, useRef, useState } from 'react'
import style from './UserMenu.module.css'

export interface UserMenuProps {
  /** The account management of the identity provider */
  accountUrl: string
  userName: string
}

/** The account symbol and name of the user, opening a menu with the account commands */
export function UserMenu({ accountUrl, userName }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return undefined
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function close() {
    setOpen(false)
  }

  return (
    <div className={style.container} ref={container}>
      <button
        type="button"
        className={style.button}
        ref={button}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        <Icon className={style.icon} name="account" />
        <span className={style.name}>{userName}</span>
      </button>
      {open && (
        <ul className={style.menu}>
          <li>
            <a className={style.item} href={accountUrl} onClick={close}>
              Settings
            </a>
          </li>
          <li>
            <a className={style.item} href="/shared/auth/logout" onClick={close}>
              Logout
            </a>
          </li>
        </ul>
      )}
    </div>
  )
}
