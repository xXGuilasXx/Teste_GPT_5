import * as React from "react";
import { cn } from "../../lib/utils";

type CheckboxProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
};

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, ...props }, ref) => {
    return (
      <label className={cn("inline-flex items-center gap-2 cursor-pointer select-none", className)}>
        <input
          ref={ref}
          type="checkbox"
          className="peer h-4 w-4 appearance-none rounded border border-border bg-background checked:bg-primary checked:border-primary focus:outline-none focus:ring-2 ring-primary"
          {...props}
        />
        <span className="text-sm text-foreground/90 peer-disabled:opacity-50">{label}</span>
      </label>
    );
  },
);
Checkbox.displayName = "Checkbox";
