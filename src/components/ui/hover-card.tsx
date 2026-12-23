import * as React from "react";
import { Slot } from "@/lib/slot";
import { cn } from "@/lib/utils";

const HoverCardContext = React.createContext<{ open: boolean; setOpen: (o: boolean) => void }>({
  open: false,
  setOpen: () => {},
});

const HoverCard = ({ children }: { children?: React.ReactNode }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <HoverCardContext.Provider value={{ open, setOpen }}>
      <span
        className="relative inline-block"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        {children}
      </span>
    </HoverCardContext.Provider>
  );
};

const HoverCardTrigger = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }
>(({ asChild = false, ...props }, ref) => {
  if (asChild) {
    return <Slot ref={ref as React.Ref<HTMLElement>} {...props} />;
  }
  return <span ref={ref} {...props} />;
});
HoverCardTrigger.displayName = "HoverCardTrigger";

const HoverCardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { align?: "start" | "center" | "end"; sideOffset?: number }
>(({ className, align = "center", sideOffset = 4, style, ...props }, ref) => {
  const { open } = React.useContext(HoverCardContext);
  if (!open) return null;

  const alignClass =
    align === "end" ? "right-0" : align === "start" ? "left-0" : "left-1/2 -translate-x-1/2";

  return (
    <div
      ref={ref}
      style={{ marginTop: sideOffset, ...style }}
      className={cn(
        "absolute top-full z-50 w-64 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none",
        alignClass,
        className
      )}
      {...props}
    />
  );
});
HoverCardContent.displayName = "HoverCardContent";

export { HoverCard, HoverCardTrigger, HoverCardContent };
