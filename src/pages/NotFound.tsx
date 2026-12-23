import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";
import physiqoLogoLight from "@/assets/physiqo-logo-light.svg";
import physiqoLogoDark from "@/assets/physiqo-logo-dark.svg";

const NotFound = () => {
  const location = useLocation();
  const { theme } = useTheme();
  const logo = theme === "dark" ? physiqoLogoDark : physiqoLogoLight;

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground p-4">
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src={logo} alt="PHYSIQO" className="h-10 w-10 object-contain" />
          <span className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent">
            PHYSIQO
          </span>
        </div>
        <h1 className="text-5xl font-bold">404</h1>
        <p className="text-xl text-muted-foreground">Oops! Page not found</p>
        <Button asChild variant="hero">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
