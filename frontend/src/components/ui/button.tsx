import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// eslint-disable-next-line react-refresh/only-export-components
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[background-color,background-position,border-color,color,box-shadow,scale] duration-200 active:scale-[0.97] cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-ring",
  {
    variants: {
      variant: {
        default: "bg-brand bg-[length:180%_100%] bg-left text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(15,81,50,0.25),0_4px_12px_-6px_rgba(15,81,50,0.45)] hover:bg-right",
        secondary: "bg-accent text-accent-foreground hover:bg-accent/70",
        outline: "border border-input bg-card shadow-xs hover:border-foreground/20 hover:bg-muted",
        ghost: "hover:bg-muted",
        destructive: "bg-danger text-white hover:bg-danger/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 pointer-coarse:h-11",
        sm: "h-8 px-3 text-xs pointer-coarse:h-11 pointer-coarse:px-4",
        lg: "h-11 px-6 text-base",
        icon: "size-9 shrink-0 pointer-coarse:size-11",
        "icon-sm": "size-8 shrink-0 pointer-coarse:size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className, variant, size, asChild = false, ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
