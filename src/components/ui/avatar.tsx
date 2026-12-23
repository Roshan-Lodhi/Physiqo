import * as React from "react";

import { cn } from "@/lib/utils";

type ImageLoadStatus = "idle" | "loading" | "loaded" | "error";

const AvatarContext = React.createContext<{
  status: ImageLoadStatus;
  setStatus: (s: ImageLoadStatus) => void;
}>({ status: "idle", setStatus: () => {} });

const Avatar = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => {
    const [status, setStatus] = React.useState<ImageLoadStatus>("idle");
    return (
      <AvatarContext.Provider value={{ status, setStatus }}>
        <span
          ref={ref}
          className={cn("relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full", className)}
          {...props}
        />
      </AvatarContext.Provider>
    );
  }
);
Avatar.displayName = "Avatar";

const AvatarImage = React.forwardRef<HTMLImageElement, React.ImgHTMLAttributes<HTMLImageElement>>(
  ({ className, src, onLoad, onError, ...props }, ref) => {
    const { setStatus } = React.useContext(AvatarContext);

    React.useEffect(() => {
      if (!src) {
        setStatus("error");
      } else {
        setStatus("loading");
      }
    }, [src, setStatus]);

    if (!src) return null;

    return (
      <img
        ref={ref}
        src={src}
        onLoad={(e) => {
          setStatus("loaded");
          onLoad?.(e);
        }}
        onError={(e) => {
          setStatus("error");
          onError?.(e);
        }}
        className={cn("aspect-square h-full w-full object-cover", className)}
        {...props}
      />
    );
  }
);
AvatarImage.displayName = "AvatarImage";

const AvatarFallback = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => {
    const { status } = React.useContext(AvatarContext);
    if (status === "loaded") return null;

    return (
      <span
        ref={ref}
        className={cn("flex h-full w-full items-center justify-center rounded-full bg-muted", className)}
        {...props}
      />
    );
  }
);
AvatarFallback.displayName = "AvatarFallback";

export { Avatar, AvatarImage, AvatarFallback };
