import * as React from "react";
import { cn } from "@/lib/utils";

function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") {
        ref(node);
      } else {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }
  };
}

function mergeProps(
  slotProps: Record<string, any>,
  childProps: Record<string, any>
): Record<string, any> {
  const merged: Record<string, any> = { ...slotProps, ...childProps };

  for (const key of Object.keys(slotProps)) {
    const slotVal = slotProps[key];
    const childVal = childProps[key];

    if (key === "className") {
      merged.className = cn(slotVal, childVal);
    } else if (key === "style") {
      merged.style = { ...(slotVal || {}), ...(childVal || {}) };
    } else if (/^on[A-Z]/.test(key) && typeof slotVal === "function" && typeof childVal === "function") {
      merged[key] = (...args: any[]) => {
        childVal(...args);
        slotVal(...args);
      };
    }
  }

  return merged;
}

export interface SlotProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
}

export const Slot = React.forwardRef<HTMLElement, SlotProps>(({ children, ...props }, ref) => {
  if (!React.isValidElement(children)) {
    return null;
  }

  const child = children as React.ReactElement<any> & { ref?: React.Ref<HTMLElement> };
  const merged = mergeProps(props, child.props || {});
  merged.ref = mergeRefs(ref, child.ref);

  return React.cloneElement(child, merged);
});
Slot.displayName = "Slot";
