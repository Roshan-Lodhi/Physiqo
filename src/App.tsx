import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Meals from "./pages/Meals";
import Workouts from "./pages/Workouts";
import Analytics from "./pages/Analytics";
import Profile from "./pages/Profile";
import AIRecommendations from "./pages/AIRecommendations";
import Wearables from "./pages/Wearables";
import WaterTracking from "./pages/WaterTracking";
import SleepTracking from "./pages/SleepTracking";
import MacroCalculator from "./pages/MacroCalculator";
import ExerciseLibrary from "./pages/ExerciseLibrary";
import WorkoutTemplates from "./pages/WorkoutTemplates";
import PhotoProgress from "./pages/PhotoProgress";
import Reminders from "./pages/Reminders";
import Social from "./pages/Social";
import Measurements from "./pages/Measurements";
import PersonalRecords from "./pages/PersonalRecords";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/meals" element={<ProtectedRoute><Meals /></ProtectedRoute>} />
            <Route path="/workouts" element={<ProtectedRoute><Workouts /></ProtectedRoute>} />
            <Route path="/prs" element={<ProtectedRoute><PersonalRecords /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/ai-recommendations" element={<ProtectedRoute><AIRecommendations /></ProtectedRoute>} />
            <Route path="/wearables" element={<ProtectedRoute><Wearables /></ProtectedRoute>} />
            <Route path="/water" element={<ProtectedRoute><WaterTracking /></ProtectedRoute>} />
            <Route path="/sleep" element={<ProtectedRoute><SleepTracking /></ProtectedRoute>} />
            <Route path="/macros" element={<ProtectedRoute><MacroCalculator /></ProtectedRoute>} />
            <Route path="/measurements" element={<ProtectedRoute><Measurements /></ProtectedRoute>} />
            <Route path="/exercises" element={<ProtectedRoute><ExerciseLibrary /></ProtectedRoute>} />
            <Route path="/templates" element={<ProtectedRoute><WorkoutTemplates /></ProtectedRoute>} />
            <Route path="/photos" element={<ProtectedRoute><PhotoProgress /></ProtectedRoute>} />
            <Route path="/social" element={<ProtectedRoute><Social /></ProtectedRoute>} />
            <Route path="/reminders" element={<ProtectedRoute><Reminders /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
