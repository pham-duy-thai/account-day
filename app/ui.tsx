'use client'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

// Safari can resize only the visual viewport when the keyboard opens.
export function Viewport() {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const root = document.documentElement
    function resize() {
      if (!vv || vv.scale !== 1) return
      root.style.setProperty('--viewHeight', vv.height + 'px')
      root.toggleAttribute('data-keyboard', innerHeight - vv.height > 120)
    }
    resize()
    vv.addEventListener('resize', resize)
    return () => {
      vv.removeEventListener('resize', resize)
      root.style.removeProperty('--viewHeight')
      root.removeAttribute('data-keyboard')
    }
  }, [])
  return null
}

export function Modal({
  title,
  children,
  close,
  className = 'composeSheet',
  active,
}: {
  title: string
  children: ReactNode
  close?: () => void
  className?: string
  active?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const previous = document.activeElement
    el.showModal()
    return () => {
      el.close()
      if (
        previous instanceof HTMLElement &&
        previous.isConnected &&
        previous !== document.body
      )
        previous.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      data-active={active}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
    >
      {className === 'composeSheet' && (
        <header>
          <h2>{title}</h2>
          <button type="button" aria-label="Đóng" onClick={close}>
            <X size={20} />
          </button>
        </header>
      )}
      {children}
    </dialog>
  )
}

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="loadingState">
      {label}
      <span />
      <span />
      <span />
    </div>
  )
}

export function SectionPicker({
  label, value, labels, indices, onSelect,
}: {
  label: string
  value: number
  labels: string[]
  indices?: number[]
  onSelect: (index: number) => void
}) {
  return (
    <select
      className="sectionPicker"
      aria-label={label}
      value={value}
      onChange={(event) => onSelect(Number(event.target.value))}
    >
      {(indices ?? labels.map((_, i) => i)).map((i) => (
        <option key={i} value={i}>{labels[i]}</option>
      ))}
    </select>
  )
}
