import { SelectHTMLAttributes, forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          "w-full appearance-none rounded border border-edge-strong bg-inset px-3 py-2.5 pr-8 text-[13px] text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-flame focus:shadow-[0_0_0_3px_rgba(251,146,60,0.15)] [&>option]:bg-panel [&>option]:text-ink",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-faint"
      />
    </div>
  );
});
Select.displayName = "Select";
