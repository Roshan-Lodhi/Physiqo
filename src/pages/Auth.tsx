import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import apiClient, {
  extractAuthToken,
  extractAuthUser,
  getApiErrorMessage,
  getAuthToken,
  saveAuthSession,
} from "@/api/axiosConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/ThemeProvider";
import physiqoLogoLight from "@/assets/physiqo-logo-light.svg";
import physiqoLogoDark from "@/assets/physiqo-logo-dark.svg";

type AuthMode = "login" | "signup" | "forgot";

const Auth = () => {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme } = useTheme();
  const logo = theme === "dark" ? physiqoLogoDark : physiqoLogoLight;

  useEffect(() => {
    if (getAuthToken()) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }
    if (mode !== "forgot" && password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setErrorMessage(null);

    try {
      if (mode === "login") {
        const { data } = await apiClient.post("/auth/login", {
          email: trimmedEmail,
          password,
        });

        const token = extractAuthToken(data);
        if (!token) {
          throw new Error("Login succeeded, but the server did not return a JWT token.");
        }

        const user = extractAuthUser(data, token, trimmedEmail);
        saveAuthSession(token, user);

        toast({
          title: "Welcome back!",
          description: "You've successfully signed in.",
        });
        navigate("/dashboard", { replace: true });
      } else if (mode === "signup") {
        const { data } = await apiClient.post("/auth/register", {
          email: trimmedEmail,
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        });

        let token = extractAuthToken(data);
        let authData = data;

        // If /auth/register didn't return a JWT directly, follow up with /auth/login
        if (!token) {
          try {
            const loginRes = await apiClient.post("/auth/login", {
              email: trimmedEmail,
              password,
            });
            token = extractAuthToken(loginRes.data);
            authData = loginRes.data;
          } catch {
            toast({
              title: "Account created!",
              description: "Please sign in with your new credentials.",
            });
            switchMode("login");
            return;
          }
        }

        if (token) {
          const user = extractAuthUser(authData, token, trimmedEmail) || {
            id: "",
            email: trimmedEmail,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
          };
          saveAuthSession(token, user);
          toast({
            title: "Account created!",
            description: "Welcome to PHYSIQO. Craft Your Ultimate Self!",
          });
          navigate("/dashboard", { replace: true });
        }
      } else if (mode === "forgot") {
        await apiClient.post("/auth/forgot-password", { email: trimmedEmail });
        toast({
          title: "Reset link sent!",
          description: "Please check your email for password recovery instructions.",
        });
        switchMode("login");
      }
    } catch (error: unknown) {
      const msg = getApiErrorMessage(error);
      setErrorMessage(msg);
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const getCardTitles = () => {
    switch (mode) {
      case "signup":
        return {
          title: "Create Account",
          desc: "Start your fitness journey today",
          button: "Sign Up",
        };
      case "forgot":
        return {
          title: "Forgot Password",
          desc: "Enter your email to receive a recovery link",
          button: "Send Reset Link",
        };
      default:
        return {
          title: "Welcome Back",
          desc: "Sign in to continue your fitness journey",
          button: "Sign In",
        };
    }
  };

  const info = getCardTitles();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-hero/5 p-4 text-foreground">
      <Card className="w-full max-w-md shadow-glow border-border/50 bg-card/60 backdrop-blur-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <img src={logo} alt="PHYSIQO" className="h-10 w-10 object-contain" />
            <span className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent">
              PHYSIQO
            </span>
          </div>
          <CardTitle className="text-2xl">{info.title}</CardTitle>
          <CardDescription>{info.desc}</CardDescription>
        </CardHeader>
        <CardContent>
          {errorMessage && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="grid grid-cols-2 gap-4 animate-fade-in">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    required
                    disabled={loading}
                    className="bg-muted/10 border-border/40"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    required
                    disabled={loading}
                    className="bg-muted/10 border-border/40"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                disabled={loading}
                placeholder="e.g., alex@example.com"
                className="bg-muted/10 border-border/40"
              />
            </div>

            {mode !== "forgot" && (
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="password">Password</Label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      disabled={loading}
                      className="text-xs text-primary hover:underline font-bold"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    required
                    minLength={6}
                    disabled={loading}
                    placeholder="••••••••"
                    className="bg-muted/10 border-border/40 pr-10"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <Button
              type="submit"
              variant="hero"
              className="w-full font-bold mt-2"
              disabled={loading}
            >
              {loading ? "Please wait..." : info.button}
            </Button>
          </form>

          <div className="mt-5 text-center text-sm border-t border-border/20 pt-4 flex flex-col gap-2">
            {mode === "login" && (
              <button
                type="button"
                onClick={() => switchMode("signup")}
                disabled={loading}
                className="text-primary hover:underline font-bold"
              >
                Don't have an account? Sign up
              </button>
            )}

            {mode === "signup" && (
              <button
                type="button"
                onClick={() => switchMode("login")}
                disabled={loading}
                className="text-primary hover:underline font-bold"
              >
                Already have an account? Sign in
              </button>
            )}

            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => {
                  switchMode("login");
                  setPassword("");
                }}
                disabled={loading}
                className="text-primary hover:underline font-bold"
              >
                Back to Sign In
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
