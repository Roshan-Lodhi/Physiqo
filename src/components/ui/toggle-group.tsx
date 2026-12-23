import * as React from "react";
import { type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { toggleVariants } from "@/components/ui/toggle";

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    value?: string | string[];
    onToggle?: (val: string) => void;
  }
>({
  size: "default",
  variant: "default",
});

export interface ToggleGroupProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof toggleVariants> {
  type?: "single" | "multiple";
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: any) => void;
}

const ToggleGroup = React.forwardRef<HTMLDivElement, ToggleGroupProps>(
  ({ className, variant, size, type = "single", value, defaultValue, onValueChange, children, ...props }, ref) => {
    const [internal, setInternal] = React.useState<string | string[]>(
      defaultValue ?? (type === "multiple" ? [] : "")
    );
    const isControlled = value !== undefined;
    const current = isControlled ? value : internal;

    const onToggle = React.useCallback(
      (itemVal: string) => {
        let next: string | string[];
        if (type === "multiple") {
          const arr = Array.isArray(current) ? current : [];
          next = arr.includes(itemVal) ? arr.filter((v) => v !== itemVal) : [...arr, itemVal];
        } else {
          next = current === itemVal ? "" : itemVal;
        }
        if (!isControlled) setInternal(next);
        onValueChange?.(next);
      },
      [type, current, isControlled, onValueChange]
    );

    return (
      <div ref={ref} role="group" className={cn("flex items-center justify-center gap-1", className)} {...props}>
        <ToggleGroupContext.Provider value={{ variant, size, value: current, onToggle }}>
          {children}
        </ToggleGroupContext.Provider>
      </div>
    );
  }
);

ToggleGroup.displayName = "ToggleGroup";

const ToggleGroupItem = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof toggleVariants> & { value: string }
>(({ className, children, variant, size, value, onClick, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext);
  const isOn = Array.isArray(context.value)
    ? context.value.includes(value)
    : context.value === value;

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={isOn}
      data-state={isOn ? "on" : "off"}
      onClick={(e) => {
        context.onToggle?.(value);
        onClick?.(e);
      }}
      className={cn(
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});

ToggleGroupItem.displayName = "ToggleGroupItem";

export { ToggleGroup, ToggleGroupItem };
