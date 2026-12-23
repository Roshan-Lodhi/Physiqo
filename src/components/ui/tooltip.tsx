import * as React from "react";

import { Slot } from "@/lib/slot";
import { cn } from "@/lib/utils";

const TooltipContext = React.createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>({ open: false, setOpen: () => {} });

const TooltipProvider = ({
  children,
}: {
  delayDuration?: number;
  skipDelayDuration?: number;
  children?: React.ReactNode;
}) => <>{children}</>;

const Tooltip = ({ children }: { children?: React.ReactNode }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <TooltipContext.Provider value={{ open, setOpen }}>
      <span className="relative inline-flex">{children}</span>
    </TooltipContext.Provider>
  );
};

const TooltipTrigger = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }
>(({ asChild = false, onMouseEnter, onMouseLeave, onFocus, onBlur, ...props }, ref) => {
  const { setOpen } = React.useContext(TooltipContext);
  const handlers = {
    onMouseEnter: (e: any) => {
      setOpen(true);
      onMouseEnter?.(e);
    },
    onMouseLeave: (e: any) => {
      setOpen(false);
      onMouseLeave?.(e);
    },
    onFocus: (e: any) => {
      setOpen(true);
      onFocus?.(e);
    },
    onBlur: (e: any) => {
      setOpen(false);
      onBlur?.(e);
    },
  };

  if (asChild) {
    return <Slot ref={ref as React.Ref<HTMLElement>} {...handlers} {...props} />;
  }
  return <span ref={ref} {...handlers} {...props} />;
});
TooltipTrigger.displayName = "TooltipTrigger";

const TooltipContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    sideOffset?: number;
    side?: "top" | "right" | "bottom" | "left";
    align?: "start" | "center" | "end";
    hidden?: boolean;
  }
>(({ className, sideOffset = 4, side = "top", align = "center", hidden, style, ...props }, ref) => {
  const { open } = React.useContext(TooltipContext);
  if (!open || hidden) return null;

  const sideClasses =
    side === "right"
      ? "left-full top-1/2 -translate-y-1/2 ml-2"
      : side === "left"
      ? "right-full top-1/2 -translate-y-1/2 mr-2"
      : side === "bottom"
      ? "top-full left-1/2 -translate-x-1/2 mt-2"
      : "bottom-full left-1/2 -translate-x-1/2 mb-2";

  return (
    <div
      ref={ref}
      role="tooltip"
      style={style}
      className={cn(
        "absolute z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md whitespace-nowrap",
        sideClasses,
        className
      )}
      {...props}
    />
  );
});
TooltipContent.displayName = "TooltipContent";

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
