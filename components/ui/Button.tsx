import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "info";
type Size = "sm" | "md";

const variantClasses: Record<Variant, string> = {
  primary:
    "border border-flame bg-flame/[0.14] text-flame-light hover:bg-flame/[0.24] hover:-translate-y-px hover:shadow-[0_0_20px_rgba(251,146,60,0.3)] disabled:opacity-40",
  secondary:
    "border border-edge-strong bg-inset text-muted hover:border-faint hover:text-ink disabled:opacity-40",
  ghost: "text-muted hover:bg-hover hover:text-ink disabled:opacity-40",
  danger:
    "border border-danger/40 bg-danger/[0.08] text-danger hover:bg-danger/[0.16] disabled:opacity-40",
  info: "border border-info/50 bg-info/[0.1] text-info hover:bg-info/[0.2] hover:-translate-y-px hover:shadow-[0_0_20px_rgba(34,211,238,0.25)] disabled:opacity-40",
};

const sizeClasses: Record<Size, string> = {
  sm: "text-[10px] px-3 py-2 gap-1.5",
  md: "text-[11px] px-4 py-2.5 gap-2",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }
>(({ className, variant = "primary", size = "md", ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center rounded font-mono font-semibold uppercase tracking-[0.14em] transition-[background,color,border-color,transform,box-shadow] duration-150 active:scale-[0.98] disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
});
Button.displayName = "Button";
