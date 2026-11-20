import { useEffect, useState } from 'react'

interface NumberTickerProps {
  value: number
  direction?: 'up' | 'down'
  delay?: number
  decimalPlaces?: number
  className?: string
}

const format = (value: number, decimalPlaces: number): string =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(value)

// Counts up on mount without relying on IntersectionObserver, which can stay
// dormant in embedded/background tabs and leave the hero showing "0".
export function NumberTicker({
  value,
  direction = 'up',
  delay = 0,
  decimalPlaces = 0,
  className,
}: NumberTickerProps) {
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    let frame = 0
    let timer = 0
    const startAt = performance.now() + delay * 1000
    const duration = 900

    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startAt) / duration))
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = direction === 'down' ? value * (1 - eased) : value * eased
      setDisplay(current)
      if (progress < 1) frame = requestAnimationFrame(step)
    }

    timer = window.setTimeout(() => {
      frame = requestAnimationFrame(step)
    }, delay * 1000)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [value, direction, delay])

  return <span className={className}>{format(display, decimalPlaces)}</span>
}
