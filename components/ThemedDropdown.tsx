'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export interface ThemedDropdownOption<Value extends string> {
  value: Value
  label: string
  dotClass?: string
}

interface ThemedDropdownProps<Value extends string> {
  value: Value | ''
  label: string
  placeholder?: string
  options: readonly ThemedDropdownOption<Value>[]
  onChange: (value: Value) => void
  containerClassName?: string
  triggerClassName?: string
  menuClassName?: string
  menuAlignment?: 'left' | 'right'
  menuPlacement?: 'top' | 'bottom'
  disabled?: boolean
}

export function ThemedDropdown<Value extends string>({
  value,
  label,
  placeholder = '',
  options,
  onChange,
  containerClassName = '',
  triggerClassName = '',
  menuClassName = '',
  menuAlignment = 'right',
  menuPlacement = 'bottom',
  disabled = false,
}: ThemedDropdownProps<Value>) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const menuId = useId()
  const selectedOption = options.find((option) => option.value === value)

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isOpen])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      triggerRef.current?.focus()
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative inline-block text-left ${containerClassName}`}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false)
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !isOpen) {
            event.preventDefault()
            setIsOpen(true)
            requestAnimationFrame(() => optionRefs.current[0]?.focus())
          }
        }}
        className={`inline-flex max-w-full items-center gap-2 rounded-lg bg-transparent px-2 py-1.5 text-xs font-semibold text-[#514a43] transition hover:bg-[#fff4eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8b9a8] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${triggerClassName}`}
      >
        {selectedOption?.dotClass && (
          <span className={`size-2.5 shrink-0 rounded-full ${selectedOption.dotClass}`} />
        )}
        <span className="truncate">{selectedOption?.label ?? placeholder}</span>
        <ChevronDown
          aria-hidden="true"
          size={14}
          className={`shrink-0 text-[#8a837c] transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && !disabled && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className={`absolute ${menuAlignment === 'left' ? 'left-0' : 'right-0'} ${
            menuPlacement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } z-50 min-w-48 rounded-xl border border-[#ebe5de] bg-white p-1.5 shadow-[0_12px_28px_rgba(54,42,30,0.16)] ${menuClassName}`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value

            return (
              <button
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element
                }}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange(option.value)
                  setIsOpen(false)
                  triggerRef.current?.focus()
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

                  event.preventDefault()
                  const direction = event.key === 'ArrowDown' ? 1 : -1
                  const nextIndex = (index + direction + options.length) % options.length
                  optionRefs.current[nextIndex]?.focus()
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c8b9a8] ${
                  isSelected
                    ? 'bg-[#fff3e9] font-semibold text-[#b94a1d]'
                    : 'text-[#514a43] hover:bg-[#faf6f1]'
                }`}
              >
                {option.dotClass && (
                  <span className={`size-2.5 shrink-0 rounded-full ${option.dotClass}`} />
                )}
                <span className="flex-1">{option.label}</span>
                {isSelected && <Check size={14} className="shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
