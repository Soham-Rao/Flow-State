import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-secondary/60"
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  pending?: boolean;
  material?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, pending, material, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size }), material && [
          "fs-focus min-h-11 rounded-fs-control transition-shadow duration-fs-feedback focus-visible:ring-0 disabled:opacity-75",
          variant === "ghost" ? "text-fs-ink hover:bg-fs-ink/10" :
            variant === "secondary" ? "border border-fs-edge bg-fs-reading text-fs-ink hover:bg-fs-canvas" :
              "bg-fs-action text-fs-on-action hover:bg-fs-action hover:shadow-md"
        ], className)}
        ref={ref}
        {...props}
        disabled={pending || props.disabled}
        aria-busy={pending || props["aria-busy"]}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };

