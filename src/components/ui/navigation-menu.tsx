import * as React from "react";
import { cva } from "class-variance-authority";
import { ChevronDown } from "lucide-react";

import { Slot } from "@/lib/slot";
import { cn } from "@/lib/utils";

const NavMenuContext = React.createContext<{
  activeItem: string | null;
  setActiveItem: (id: string | null) => void;
}>({ activeItem: null, setActiveItem: () => {} });

const NavItemContext = React.createContext<{ id: string }>({ id: "" });

const NavigationMenu = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, children, ...props }, ref) => {
    const [activeItem, setActiveItem] = React.useState<string | null>(null);
    return (
      <NavMenuContext.Provider value={{ activeItem, setActiveItem }}>
        <nav
          ref={ref}
          className={cn("relative z-10 flex max-w-max flex-1 items-center justify-center", className)}
          {...props}
        >
          {children}
        </nav>
      </NavMenuContext.Provider>
    );
  }
);
NavigationMenu.displayName = "NavigationMenu";

const NavigationMenuList = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(
  ({ className, ...props }, ref) => (
    <ul
      ref={ref}
      className={cn("group flex flex-1 list-none items-center justify-center space-x-1", className)}
      {...props}
    />
  )
);
NavigationMenuList.displayName = "NavigationMenuList";

const NavigationMenuItem = ({ children, ...props }: React.LiHTMLAttributes<HTMLLIElement>) => {
  const id = React.useId();
  return (
    <NavItemContext.Provider value={{ id }}>
      <li className="relative" {...props}>
        {children}
      </li>
    </NavItemContext.Provider>
  );
};

const navigationMenuTriggerStyle = cva(
  "group inline-flex h-10 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50"
);

const NavigationMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, onClick, ...props }, ref) => {
  const { activeItem, setActiveItem } = React.useContext(NavMenuContext);
  const { id } = React.useContext(NavItemContext);
  const isOpen = activeItem === id;

  return (
    <button
      ref={ref}
      type="button"
      data-state={isOpen ? "open" : "closed"}
      onClick={(e) => {
        setActiveItem(isOpen ? null : id);
        onClick?.(e);
      }}
      className={cn(navigationMenuTriggerStyle(), "group", className)}
      {...props}
    >
      {children}{" "}
      <ChevronDown
        className={cn("relative top-[1px] ml-1 h-3 w-3 transition duration-200", isOpen && "rotate-180")}
        aria-hidden="true"
      />
    </button>
  );
});
NavigationMenuTrigger.displayName = "NavigationMenuTrigger";

const NavigationMenuContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { activeItem } = React.useContext(NavMenuContext);
    const { id } = React.useContext(NavItemContext);
    if (activeItem !== id) return null;

    return (
      <div
        ref={ref}
        className={cn(
          "left-0 top-full mt-1.5 w-full rounded-md border bg-popover text-popover-foreground shadow-lg md:absolute md:w-auto",
          className
        )}
        {...props}
      />
    );
  }
);
NavigationMenuContent.displayName = "NavigationMenuContent";

const NavigationMenuLink = React.forwardRef<
  HTMLAnchorElement,
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { asChild?: boolean }
>(({ asChild = false, ...props }, ref) => {
  if (asChild) {
    return <Slot ref={ref as React.Ref<HTMLElement>} {...props} />;
  }
  return <a ref={ref} {...props} />;
});
NavigationMenuLink.displayName = "NavigationMenuLink";

const NavigationMenuViewport = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("absolute left-0 top-full flex justify-center", className)} {...props} />
  )
);
NavigationMenuViewport.displayName = "NavigationMenuViewport";

const NavigationMenuIndicator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden", className)} {...props}>
      <div className="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm bg-border shadow-md" />
    </div>
  )
);
NavigationMenuIndicator.displayName = "NavigationMenuIndicator";

export {
  navigationMenuTriggerStyle,
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuContent,
  NavigationMenuTrigger,
  NavigationMenuLink,
  NavigationMenuIndicator,
  NavigationMenuViewport,
};
