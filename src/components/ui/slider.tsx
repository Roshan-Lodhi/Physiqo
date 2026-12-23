import * as React from "react";

import { cn } from "@/lib/utils";

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange"> {
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
}

const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, value, defaultValue = [0], onValueChange, min = 0, max = 100, step = 1, ...props }, ref) => {
    const [internal, setInternal] = React.useState(defaultValue[0] ?? 0);
    const current = value !== undefined ? (value[0] ?? 0) : internal;

    return (
      <div className={cn("relative flex w-full touch-none select-none items-center", className)}>
        <input
          ref={ref}
          type="range"
          min={min}
          max={max}
          step={step}
          value={current}
          onChange={(e) => {
            const num = Number(e.target.value);
            if (value === undefined) setInternal(num);
            onValueChange?.([num]);
          }}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          {...props}
        />
      </div>
    );
  }
);
Slider.displayName = "Slider";

export { Slider };
