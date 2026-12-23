import React from "react"
import { cn } from "../../lib/utils"

interface TextShimmerProps {
  children: React.ReactNode
  as?: React.ElementType
  className?: string
  duration?: number
  spread?: number
  delay?: number
}

function TextShimmerComponent({
  children,
  as: Component = "p",
  className,
  duration = 2.4,
  spread = 2,
  delay = 0,
}: TextShimmerProps) {
  const highlightWidth = Math.min(38, Math.max(8, spread * 8))

  return (
    <Component
      className={cn(
        "shimmer-text inline-block font-medium text-muted-foreground",
        className,
      )}
      style={
        {
          "--text-shimmer-start": `${50 - highlightWidth}%`,
          "--text-shimmer-end": `${50 + highlightWidth}%`,
          "--text-shimmer-duration": `${duration}s`,
          "--text-shimmer-delay": `${delay}s`,
        } as React.CSSProperties
      }
    >
      {children}
    </Component>
  )
}

// Memoize component to prevent unnecessary re-renders
export const TextShimmer = React.memo(TextShimmerComponent)
