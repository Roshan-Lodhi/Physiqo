import { ReactNode, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AUTH_CHANGE_EVENT, getAuthToken } from "@/api/axiosConfig";

interface ProtectedRouteProps {
  children: ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getAuthToken()));
  const location = useLocation();

  useEffect(() => {
    const syncAuth = () => {
      setHasToken(Boolean(getAuthToken()));
    };
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  if (!hasToken) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
