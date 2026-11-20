import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  shimmerColor?: string
  shimmerSize?: string
  borderRadius?: string
  shimmerDuration?: string
  background?: string
}

export const ShimmerButton = React.forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  (
    {
      shimmerColor = '#ffffff',
      shimmerSize = '0.12em',
      shimmerDuration = '3s',
      borderRadius = '8px',
      background = 'linear-gradient(135deg, #2ac5a6, #1a8f7a)',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        style={{ '--spread': '90deg', '--shimmer-color': shimmerColor, '--radius': borderRadius, '--speed': shimmerDuration, '--cut': shimmerSize, '--bg': background } as React.CSSProperties}
        className={cn(
          'group relative z-0 flex cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap px-6 py-3 text-white [background:var(--bg)] [border-radius:var(--radius)]',
          'transform-gpu transition-transform duration-300 ease-in-out active:translate-y-[1px]',
          className,
        )}
        {...props}
      >
        <div className="absolute -inset-px overflow-hidden rounded-[inherit] transition-opacity group-hover:opacity-100">
          <div className="animate-shimmer absolute inset-0 h-full w-full bg-[linear-gradient(var(--spread),transparent_15%,var(--shimmer-color)_30%,transparent_45%)] [mask:linear-gradient(black,black)_content-box] [--mask-composite:exclude]" />
        </div>
        <div className="absolute inset-0 -z-10 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]" />
        <div className="relative z-10 flex items-center gap-2">{children}</div>
      </button>
    )
  },
)
ShimmerButton.displayName = 'ShimmerButton'
