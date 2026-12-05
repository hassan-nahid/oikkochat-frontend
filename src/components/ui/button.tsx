/* eslint-disable react-refresh/only-export-components */
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-bold transition-all cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ac)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070a]",
  {
    variants: {
      variant: {
        default: "oikko-btn-primary text-[#03140d]",
        mint: "oikko-btn-primary text-[#03140d]",
        glass: "oikko-btn-ghost text-[#eef3f6]",
        destructive:
          "bg-[#ff6b7d] text-white hover:bg-[#ff546a] shadow-lg shadow-[#ff6b7d]/25",
        outline:
          "border border-white/10 bg-white/[0.04] text-[#eef3f6] hover:bg-white/[0.09]",
        secondary:
          "bg-white/[0.08] text-[#eef3f6] hover:bg-white/[0.14]",
        ghost:
          "text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]",
        link: "text-[var(--ac)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5 py-2 has-[>svg]:px-4",
        sm: "h-8 rounded-xl gap-1.5 px-3.5 text-xs has-[>svg]:px-3",
        lg: "h-12 rounded-2xl px-6 text-sm has-[>svg]:px-5",
        icon: "size-10 rounded-[14px]",
        "icon-sm": "size-8 rounded-xl",
        "icon-lg": "size-11 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
