import { TrendingUp, Apple, Dumbbell, Brain, BarChart3, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { useTheme } from "@/components/ThemeProvider";
import physiqoLogoLight from "@/assets/physiqo-logo-light.svg";
import physiqoLogoDark from "@/assets/physiqo-logo-dark.svg";

const Index = () => {
  const { theme } = useTheme();
  const logo = theme === 'dark' ? physiqoLogoDark : physiqoLogoLight;
  
  const features = [
    {
      icon: Apple,
      title: "Meal Tracking",
      description: "Track your daily nutrition with detailed macro breakdowns and personalized meal plans.",
    },
    {
      icon: Dumbbell,
      title: "Workout Logger",
      description: "Log exercises, sets, reps, and track your strength progress over time.",
    },
    {
      icon: Brain,
      title: "AI Recommendations",
      description: "Get personalized workout and nutrition suggestions powered by AI.",
    },
    {
      icon: BarChart3,
      title: "Progress Analytics",
      description: "Visualize your fitness journey with comprehensive charts and insights.",
    },
  ];


  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2 font-bold text-xl">
              <img src={logo} alt="PHYSIQO" className="h-8 w-8 object-contain" />
              <span className="bg-gradient-hero bg-clip-text text-transparent">PHYSIQO</span>
            </div>
            <div className="flex gap-3">
              <Link to="/auth">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button variant="hero">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-10" />
        <div className="container mx-auto px-4 py-20 md:py-32 relative">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-hero bg-clip-text text-transparent">
              Your Personalized Fitness Journey Starts Here
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Track meals, log workouts, and achieve your health goals with AI-powered personalized recommendations.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button variant="hero" size="lg" className="text-lg px-8 py-6">
                  Start Free Trial
                  <TrendingUp className="h-5 w-5" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="lg" className="text-lg px-8 py-6">
                  Learn More
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Everything You Need to Succeed</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Powerful tools designed to help you reach your fitness goals faster
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card 
                  key={index}
                  className="p-6 shadow-card hover:shadow-glow transition-all duration-300 hover:scale-105 animate-fade-in border-2"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="bg-gradient-hero p-3 rounded-lg w-fit mb-4">
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-5" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Transform Your Health?
            </h2>
            <p className="text-xl text-muted-foreground mb-8">
              Craft Your Ultimate Self
            </p>
            <Link to="/auth">
              <Button variant="hero" size="lg" className="text-lg px-12 py-6">
                Get Started Now
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 bg-card">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-bold text-lg">
              <img src={logo} alt="PHYSIQO" className="h-6 w-6 object-contain" />
              <span className="bg-gradient-hero bg-clip-text text-transparent">PHYSIQO</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2025 PHYSIQO. Craft Your Ultimate Self.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
