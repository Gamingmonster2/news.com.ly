import type * as React from 'react'
import { cn } from '@/lib/utils'

export interface AnimatedGradientTextProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  colorFrom?: string
  colorTo?: string
  speed?: number
}

export function AnimatedGradientText({
  children,
  className,
  colorFrom = '#e8b23a',
  colorTo = '#2ac5a6',
  speed = 4,
  ...props
}: AnimatedGradientTextProps) {
  return (
    <div
      className={cn(
        'group relative mx-auto flex max-w-fit flex-row items-center justify-center rounded-2xl bg-white/5 px-4 py-1.5 text-sm font-medium shadow-[inset_0_-8px_10px_#8fdfff1f] backdrop-blur-sm transition-shadow duration-500 [--bg-size:300%] hover:bg-white/10 hover:shadow-[inset_0_-5px_10px_#8fdfff3f]',
        className,
      )}
      style={{ animationDuration: `${speed}s` }}
      {...props}
    >
      <div className="animate-gradient-x inline bg-gradient-to-r from-[var(--color-from)] via-[var(--color-to)] to-[var(--color-from)] bg-[length:var(--bg-size)_100%] bg-clip-text text-transparent [--color-from:var(--tw-gradient-from)] [--color-to:var(--tw-gradient-to)]"
        style={{ ['--color-from' as string]: colorFrom, ['--color-to' as string]: colorTo }}>
        {children}
      </div>
    </div>
  )
}
