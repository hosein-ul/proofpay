"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { LoaderCircle } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const buttonStyles = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium select-none transition-[transform,box-shadow,filter] duration-200 ease-[cubic-bezier(.22,1,.36,1)] active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-[linear-gradient(180deg,rgba(255,118,56,0.96)_0%,rgba(253,76,0,0.94)_55%,rgba(212,56,0,0.96)_100%)] text-white font-semibold backdrop-blur-md shadow-[inset_0_1.5px_0_rgba(255,255,255,0.48),inset_0_-1px_0_rgba(90,16,0,0.38),0_0_0_0.5px_rgba(255,130,74,0.6),0_14px_32px_-10px_var(--light-glow)] hover:brightness-105 hover:-translate-y-0.5",
        secondary:
          "bg-[var(--lg-fill-strong)] text-text backdrop-blur-2xl shadow-[inset_0_1px_0_var(--lg-rim-top),inset_0_-1px_0_var(--lg-rim-bot),0_0_0_0.5px_var(--lg-border),0_8px_24px_-10px_rgba(0,0,0,0.22)] hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_var(--lg-rim-top),0_0_0_0.5px_rgba(253,76,0,0.45)]",
        ghost: "text-text-2 hover:bg-lift/60 hover:text-text",
        danger: "bg-bad-quiet text-bad shadow-[0_0_0_1px_color-mix(in_oklab,var(--bad)_25%,transparent)]",
        link: "text-light-text underline-offset-4 hover:underline h-auto px-0",
      },
      size: {
        md: "h-10 px-5 text-[14px]",
        sm: "h-9 px-4 text-[13px]",
        xs: "h-7 px-3 text-[12px]",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-9 w-9",
        "icon-sm": "h-7 w-7",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonStyles> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild, loading, children, disabled, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp ref={ref} className={cn(buttonStyles({ variant, size }), className)} disabled={disabled || loading} {...props}>
      {asChild ? children : <>{loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}{children}</>}
    </Comp>
  );
});
