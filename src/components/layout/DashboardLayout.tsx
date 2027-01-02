import { ReactNode, useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import apiClient, {
  AUTH_CHANGE_EVENT,
  AuthUser,
  clearAuthSession,
  getAuthToken,
  getStoredUser,
} from "@/api/axiosConfig";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  Apple,
  Dumbbell,
  BarChart3,
  User,
  LogOut,
  Brain,
  Watch,
  Droplets,
  Moon,
  Calculator,
  BookOpen,
  FileText,
  Camera,
  Bell,
  Menu,
  X,
  Sun,
  MoonStar,
  Users,
  Ruler,
  Trophy,
  Plus,
  Download,
  Flame,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/ThemeProvider";
import physiqoLogoLight from "@/assets/physiqo-logo-light.svg";
import physiqoLogoDark from "@/assets/physiqo-logo-dark.svg";

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  streakDays?: number;
  onQuickAddMeal?: () => void;
  onQuickAddWorkout?: () => void;
  onExportData?: () => void;
  exporting?: boolean;
}

const ROUTE_TITLES: Record<string, string> = {
  "/meals": "Meals",
  "/workouts": "Workouts",
  "/prs": "Personal Records",
  "/water": "Hydration",
  "/sleep": "Sleep",
  "/macros": "Macro & TDEE",
  "/measurements": "Measurements",
  "/exercises": "Exercises",
  "/templates": "Templates",
  "/photos": "Progress Photos",
  "/social": "Community",
  "/analytics": "Analytics",
  "/ai-recommendations": "AI Plans",
  "/wearables": "Wearables",
  "/reminders": "Reminders",
  "/profile": "Profile",
};

const DashboardLayout = ({
  children,
  title,
  subtitle,
  streakDays,
  onQuickAddMeal,
  onQuickAddWorkout,
  onExportData,
  exporting = false,
}: DashboardLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [token, setToken] = useState<string | null>(() => getAuthToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [profile, setProfile] = useState<{
    first_name: string | null;
    last_name: string | null;
    avatar_url?: string | null;
  } | null>(null);

  useEffect(() => {
    const syncAuth = () => {
      const currentToken = getAuthToken();
      setToken(currentToken);
      setUser(getStoredUser());
      if (!currentToken) {
        navigate("/auth", { replace: true });
      }
    };

    syncAuth();
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
  }, [navigate]);

  useEffect(() => {
    if (!token) return;
    let active = true;

    apiClient
      .get("/profile")
      .then(({ data }) => {
        if (!active || !data) return;
        const p = data.data || data;
        setProfile({
          first_name: p.firstName ?? p.first_name ?? user?.firstName ?? null,
          last_name: p.lastName ?? p.last_name ?? user?.lastName ?? null,
          avatar_url:
            p.profileImageUrl ?? p.profile_image_url ?? p.avatarUrl ?? p.avatar_url ?? user?.avatarUrl ?? null,
        });
      })
      .catch(() => {
        if (!active) return;
        if (user) {
          setProfile({
            first_name: user.firstName ?? null,
            last_name: user.lastName ?? null,
            avatar_url: user.avatarUrl ?? null,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSignOut = () => {
    clearAuthSession();
    toast({
      title: "Signed out",
      description: "You've been successfully signed out.",
    });
    navigate("/", { replace: true });
  };

  const getInitials = () => {
    const first = profile?.first_name ?? user?.firstName;
    const last = profile?.last_name ?? user?.lastName;
    if (first || last) {
      return `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase();
    }
    return user?.email?.[0]?.toUpperCase() || "U";
  };

  const navItems = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/meals", icon: Apple, label: "Meals" },
    { to: "/workouts", icon: Dumbbell, label: "Workouts" },
    { to: "/prs", icon: Trophy, label: "Personal Records" },
    { to: "/water", icon: Droplets, label: "Water" },
    { to: "/sleep", icon: Moon, label: "Sleep" },
    { to: "/macros", icon: Calculator, label: "Macros" },
    { to: "/measurements", icon: Ruler, label: "Measurements" },
    { to: "/exercises", icon: BookOpen, label: "Exercises" },
    { to: "/templates", icon: FileText, label: "Templates" },
    { to: "/photos", icon: Camera, label: "Photos" },
    { to: "/social", icon: Users, label: "Community" },
    { to: "/analytics", icon: BarChart3, label: "Analytics" },
    { to: "/ai-recommendations", icon: Brain, label: "AI Plans" },
    { to: "/wearables", icon: Watch, label: "Wearables" },
    { to: "/reminders", icon: Bell, label: "Reminders" },
  ];

  if (!token) {
    return null;
  }

  const displayName =
    (profile?.first_name || user?.firstName) && (profile?.last_name || user?.lastName)
      ? `${profile?.first_name || user?.firstName} ${profile?.last_name || user?.lastName}`
      : profile?.first_name || user?.firstName || "User";

  const firstLabel = profile?.first_name || user?.firstName || "Athlete";
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const activeTitle =
    title ||
    (location.pathname === "/dashboard"
      ? `${timeGreeting}, ${firstLabel}`
      : ROUTE_TITLES[location.pathname] || "PHYSIQO");
  const formattedToday =
    subtitle ||
    new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-clip">
      {/* Sticky Command-Center Top Bar */}
      <nav className="border-b border-border bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4">
          <div className="flex items-center justify-between h-16 gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden shrink-0"
                aria-label="Toggle navigation"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
              <Link to="/dashboard" className="flex items-center gap-2 font-bold text-lg shrink-0">
                <img
                  src={theme === "dark" ? physiqoLogoDark : physiqoLogoLight}
                  alt="PHYSIQO"
                  className="h-7 w-7 object-contain"
                />
                <span className="tracking-tight text-foreground hidden sm:inline">PHYSIQO</span>
              </Link>
              <span className="hidden md:inline-block h-5 w-px bg-border mx-1" aria-hidden="true" />
              <div className="hidden md:flex flex-col min-w-0">
                <span className="text-sm font-semibold leading-tight truncate">{activeTitle}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums leading-tight truncate">
                  {formattedToday}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {streakDays !== undefined && (
                <div
                  className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium tabular-nums"
                  title="Active streak"
                >
                  <Flame className="h-3.5 w-3.5 text-foreground/80" />
                  <span>{streakDays}d</span>
                </div>
              )}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => (onQuickAddMeal ? onQuickAddMeal() : navigate("/meals"))}
                className="h-8 px-2 sm:px-2.5 text-xs border-border bg-card hover:bg-secondary gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Log </span>
                <span>Meal</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => (onQuickAddWorkout ? onQuickAddWorkout() : navigate("/workouts"))}
                className="h-8 px-2 sm:px-2.5 text-xs border-border bg-card hover:bg-secondary gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Log </span>
                <span>Workout</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={exporting}
                onClick={() => (onExportData ? onExportData() : navigate("/analytics"))}
                className="h-8 px-2 sm:px-2.5 text-xs border-border bg-card hover:bg-secondary gap-1 hidden sm:inline-flex"
              >
                {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                <span>Export</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Toggle theme"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="h-8 w-8 text-foreground hover:text-foreground/80"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0">
                    <Avatar className="h-8 w-8 border border-border">
                      <AvatarImage src={profile?.avatar_url || user?.avatarUrl || undefined} alt="Profile" />
                      <AvatarFallback className="bg-secondary text-foreground text-xs font-semibold">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{displayName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email || ""}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="cursor-pointer"
                  >
                    {theme === "dark" ? (
                      <>
                        <Sun className="mr-2 h-4 w-4" />
                        Light Mode
                      </>
                    ) : (
                      <>
                        <MoonStar className="mr-2 h-4 w-4" />
                        Dark Mode
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleSignOut}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-3 sm:px-4 py-5">
        <div className="flex gap-6">
          {/* Side Navigation */}
          <aside
            className={cn(
              "fixed top-16 bottom-0 left-0 z-40 w-64 py-4 px-3 overflow-y-auto bg-background/95 backdrop-blur-md border-r border-border transform transition-transform duration-200 ease-in-out lg:relative lg:top-auto lg:bottom-auto lg:inset-auto lg:w-52 lg:py-0 lg:px-0 lg:overflow-visible lg:bg-transparent lg:backdrop-blur-none lg:border-0 lg:transform-none lg:block shrink-0",
              sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}
          >
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <Link key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full justify-start gap-2.5 h-9 text-sm transition-colors",
                        isActive
                          ? "bg-card text-foreground border border-border font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-card/60"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Button>
                  </Link>
                );
              })}
            </div>
          </aside>

          {/* Overlay for mobile */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Main Content */}
          <main className="flex-1 min-w-0 min-h-[600px]">{children}</main>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
