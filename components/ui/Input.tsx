import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/cn";

const fieldClasses =
  "w-full rounded border border-edge-strong bg-inset px-3 py-2.5 text-[13px] text-ink placeholder:text-faint outline-none transition-[border-color,box-shadow] duration-150 focus:border-flame focus:shadow-[0_0_0_3px_rgba(251,146,60,0.15)]";

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return <input ref={ref} className={cn(fieldClasses, className)} {...props} />;
});
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea ref={ref} className={cn(fieldClasses, "resize-none leading-[1.6]", className)} {...props} />
  );
});
Textarea.displayName = "Textarea";

export const Label = ({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label
    className={cn(
      "mb-2 block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted",
      className
    )}
    {...props}
  />
);
