import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

/**
 * The single button primitive for this app.
 *
 * Replaces the hand-rolled className that had drifted into at least fourteen
 * places (ConfirmDialog, TransactionDetailModal, DailyCalendar, both error
 * boundaries, not-found, history, login, profile, groups) with five different
 * heights for the same semantic control.
 *
 * Sizing: `default` is 44px (`h-touch`), the Apple HIG / Material minimum and
 * WCAG 2.2 SC 2.5.8's comfortable target. The previous variants topped out at
 * 36px (`lg`) and bottomed out at 24px (`xs`). `sm` (36px) survives only for
 * controls inside an already-constrained row and should never be the primary
 * action on a touch surface.
 */
const buttonVariants = cva(
  cn(
    "group/button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap",
    "rounded-xl border border-transparent bg-clip-padding font-semibold select-none cursor-pointer",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    // Matches the global :focus-visible rule in globals.css so keyboard users
    // get one consistent indicator app-wide.
    "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "aria-invalid:outline-danger",
  ),
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-subtle hover:bg-primary/90",
        // The most common pattern in this codebase: high-contrast inverted fill.
        contrast: "bg-foreground text-background shadow-subtle hover:opacity-90",
        secondary: "bg-secondary text-secondary-foreground border-border/40 hover:bg-muted",
        outline: "border-border-strong bg-background text-foreground hover:bg-secondary",
        ghost: "text-foreground hover:bg-secondary",
        // `danger`, not `destructive`: white-on-red-500 measures 3.76:1 and
        // fails WCAG 1.4.3. --danger is tuned to clear 4.5:1.
        danger: "bg-danger text-destructive-foreground shadow-subtle hover:bg-danger/90",
        dangerGhost: "text-danger-foreground hover:bg-danger-subtle",
        link: "text-primary underline-offset-4 hover:underline h-auto p-0 rounded-sm",
      },
      size: {
        default: "h-touch px-5 text-sm",       /* 44px */
        lg: "h-touch-lg px-7 text-base",       /* 52px — primary CTAs */
        sm: "h-9 px-4 text-xs",                /* 36px — constrained rows only */
        icon: "size-touch p-0",                /* 44px */
        iconLg: "size-touch-lg p-0",           /* 52px */
        iconSm: "size-9 p-0",                  /* 36px */
      },
      full: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      full: false,
    },
  }
)

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /**
   * Renders a spinner, disables the control, and sets aria-busy. The label
   * stays mounted but hidden so the button keeps its width mid-action — a
   * resize under the user's finger is its own usability bug.
   */
  loading?: boolean
  loadingLabel?: string
}

function Button({
  className,
  variant = "default",
  size = "default",
  full = false,
  asChild = false,
  loading = false,
  loadingLabel = "Working…",
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"

  // Slot merges props onto its single child, so `asChild` must forward
  // `children` untouched — wrapping it would retarget the merge at the wrapper
  // instead of the <Link>. Rendering an <a> as a spinner-bearing button is not
  // a pattern this app uses, so `loading` is simply not supported there.
  const content = asChild ? (
    children
  ) : (
    <>
      {loading && (
        <>
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="size-4 rounded-full border-2 border-current/30 border-t-current animate-spin" />
          </span>
          <span className="sr-only">{loadingLabel}</span>
        </>
      )}
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>
        {children}
      </span>
    </>
  )

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, full }), "relative", className)}
      {...(asChild ? {} : { disabled: disabled || loading, "aria-busy": loading || undefined })}
      {...props}
    >
      {content}
    </Comp>
  )
}

export { Button, buttonVariants }
