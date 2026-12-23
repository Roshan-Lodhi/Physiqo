import React from "react";

interface ExerciseAnimationProps {
  exerciseName: string;
}

export const ExerciseAnimation: React.FC<ExerciseAnimationProps> = ({ exerciseName }) => {
  const name = exerciseName.toLowerCase();

  // Define SVG rendering based on exercise name
  const renderAnimation = () => {
    if (name.includes("push-up") || name.includes("pushup")) {
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes pushup-body {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(22px) rotate(-6deg); }
            }
            @keyframes pushup-arm-upper {
              0%, 100% { transform: rotate(-30deg); }
              50% { transform: rotate(25deg); }
            }
            @keyframes pushup-arm-lower {
              0%, 100% { transform: rotate(60deg); }
              50% { transform: rotate(110deg); }
            }
            .pu-floor { stroke: var(--border); stroke-width: 3; }
            .pu-body { transform-origin: 40px 90px; animation: pushup-body 3s ease-in-out infinite; }
            .pu-arm-u { transform-origin: 130px 60px; animation: pushup-arm-upper 3s ease-in-out infinite; }
            .pu-arm-l { transform-origin: 130px 85px; animation: pushup-arm-lower 3s ease-in-out infinite; }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="100" x2="190" y2="100" className="pu-floor" strokeLinecap="round" />
          
          {/* Main Body (grouped to rotate from toes at 40,90) */}
          <g className="pu-body">
            {/* Legs & Torso */}
            <line x1="40" y1="90" x2="130" y2="60" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
            {/* Head */}
            <circle cx="140" cy="50" r="10" fill="currentColor" className="text-foreground" />
            
            {/* Upper Arm */}
            <line x1="130" y1="60" x2="130" y2="85" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="pu-arm-u text-primary" />
            {/* Lower Arm */}
            <line x1="130" y1="85" x2="130" y2="100" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="pu-arm-l text-primary" />
          </g>
          {/* Static Hand Support Point on floor */}
          <circle cx="130" cy="100" r="3" fill="var(--primary)" />
        </svg>
      );
    }

    if (name.includes("squat")) {
      return (
        <svg viewBox="0 0 120 180" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes squat-torso {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(40px) rotate(15deg); }
            }
            @keyframes squat-thigh {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(-75deg); }
            }
            @keyframes squat-shin {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(45deg); }
            }
            .sq-floor { stroke: var(--border); stroke-width: 3; }
            .sq-torso { transform-origin: 60px 85px; animation: squat-torso 3s ease-in-out infinite; }
            .sq-thigh { transform-origin: 60px 120px; animation: squat-thigh 3s ease-in-out infinite; }
            .sq-shin { transform-origin: 60px 155px; animation: squat-shin 3s ease-in-out infinite; }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="160" x2="110" y2="160" className="sq-floor" />
          
          {/* Feet */}
          <line x1="55" y1="160" x2="70" y2="160" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
          
          {/* Shin */}
          <g className="sq-shin">
            <line x1="60" y1="155" x2="60" y2="120" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
            
            {/* Thigh */}
            <g className="sq-thigh">
              <line x1="60" y1="120" x2="60" y2="85" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
              
              {/* Torso & Head */}
              <g className="sq-torso">
                <line x1="60" y1="85" x2="60" y2="40" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
                <circle cx="60" cy="25" r="10" fill="currentColor" className="text-foreground" />
                {/* Arms pointing forward */}
                <line x1="60" y1="50" x2="85" y2="50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
              </g>
            </g>
          </g>
        </svg>
      );
    }

    if (name.includes("plank")) {
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes core-glow {
              0%, 100% { opacity: 0.2; r: 12px; }
              50% { opacity: 0.8; r: 24px; }
            }
            .pl-floor { stroke: var(--border); stroke-width: 3; }
            .pl-glow { fill: var(--primary); filter: blur(4px); animation: core-glow 2s ease-in-out infinite; }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="95" x2="190" y2="95" className="pl-floor" />
          
          {/* Glow at the core */}
          <circle cx="95" cy="65" r="16" className="pl-glow" />
          
          {/* Body */}
          <line x1="40" y1="90" x2="150" y2="65" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
          <circle cx="160" cy="55" r="10" fill="currentColor" className="text-foreground" />
          
          {/* Elbow support */}
          <line x1="140" y1="68" x2="140" y2="95" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-primary" />
          <line x1="140" y1="95" x2="155" y2="95" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
          
          {/* Toes support */}
          <circle cx="40" cy="90" r="3" fill="var(--primary)" />
        </svg>
      );
    }

    if (name.includes("bicep") || name.includes("curl")) {
      return (
        <svg viewBox="0 0 120 180" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes curl-forearm {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(-105deg); }
            }
            @keyframes weight-bounce {
              0%, 100% { transform: translate(0px, 0px); }
              50% { transform: translate(-30px, -45px); }
            }
            .bc-floor { stroke: var(--border); stroke-width: 3; }
            .bc-forearm { transform-origin: 45px 85px; animation: curl-forearm 2.5s ease-in-out infinite; }
            .bc-weight { transform-origin: 45px 125px; animation: weight-bounce 2.5s ease-in-out infinite; }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="160" x2="110" y2="160" className="bc-floor" />
          
          {/* Stand Torso */}
          <line x1="45" y1="160" x2="45" y2="50" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
          <circle cx="45" cy="35" r="10" fill="currentColor" className="text-foreground" />
          
          {/* Upper Arm */}
          <line x1="45" y1="60" x2="45" y2="85" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-muted-foreground" />
          
          {/* Forearm */}
          <g className="bc-forearm">
            <line x1="45" y1="85" x2="45" y2="125" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
            {/* Dumbbell */}
            <g className="bc-weight">
              <line x1="30" y1="125" x2="60" y2="125" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
              <circle cx="30" cy="125" r="8" fill="var(--primary)" />
              <circle cx="60" cy="125" r="8" fill="var(--primary)" />
            </g>
          </g>
        </svg>
      );
    }

    if (name.includes("pull-up") || name.includes("pullup")) {
      return (
        <svg viewBox="0 0 120 180" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes pull-up-body {
              0%, 100% { transform: translateY(35px); }
              50% { transform: translateY(0px); }
            }
            @keyframes pull-up-arms {
              0%, 100% { d: path("M30 25 L45 55 L60 90 M90 25 L75 55 L60 90"); }
              50% { d: path("M30 25 L40 15 L60 55 M90 25 L80 15 L60 55"); }
            }
          `}</style>
          {/* Bar */}
          <line x1="10" y1="25" x2="110" y2="25" stroke="currentColor" strokeWidth="4" className="text-muted-foreground" />
          <circle cx="30" cy="25" r="4" fill="currentColor" className="text-primary" />
          <circle cx="90" cy="25" r="4" fill="currentColor" className="text-primary" />

          {/* Animated Body */}
          <g className="pull-body" style={{ animation: "pull-up-body 3s ease-in-out infinite" }}>
            {/* Torso */}
            <line x1="60" y1="55" x2="60" y2="105" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
            {/* Head */}
            <circle cx="60" cy="40" r="10" fill="currentColor" className="text-foreground" />
            {/* Legs */}
            <line x1="60" y1="105" x2="50" y2="135" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-foreground" />
            <line x1="60" y1="105" x2="70" y2="135" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-foreground" />
          </g>

          {/* Arms (Path morphs to show bending) */}
          <path fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
            className="pull-arms" style={{ animation: "pull-up-arms 3s ease-in-out infinite" }} />
        </svg>
      );
    }

    if (name.includes("deadlift")) {
      return (
        <svg viewBox="0 0 160 160" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes deadlift-hinge {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(45deg); }
            }
            @keyframes deadlift-bar {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(35px); }
            }
            .dl-floor { stroke: var(--border); stroke-width: 3; }
            .dl-upper { transform-origin: 65px 105px; animation: deadlift-hinge 3s ease-in-out infinite; }
            .dl-bar { animation: deadlift-bar 3s ease-in-out infinite; }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="140" x2="150" y2="140" className="dl-floor" />
          
          {/* Legs (stiff/semi-bent) */}
          <line x1="65" y1="140" x2="65" y2="105" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />

          {/* Upper Body (Hinges at hip) */}
          <g className="dl-upper">
            <line x1="65" y1="105" x2="65" y2="55" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
            <circle cx="65" cy="40" r="10" fill="currentColor" className="text-foreground" />
            {/* Arms hanging down */}
            <line x1="65" y1="70" x2="65" y2="110" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
          </g>

          {/* Barbell */}
          <g className="dl-bar">
            <line x1="20" y1="110" x2="110" y2="110" stroke="#475569" strokeWidth="4" />
            <circle cx="20" cy="110" r="12" fill="var(--primary)" />
            <circle cx="110" cy="110" r="12" fill="var(--primary)" />
          </g>
        </svg>
      );
    }

    if (name.includes("bench") || name.includes("press")) {
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes press-bar {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(30px); }
            }
            @keyframes press-arms {
              0%, 100% { d: path("M70 65 L50 45 L90 20 M110 65 L130 45 L90 20"); }
              50% { d: path("M70 65 L60 65 L90 50 M110 65 L120 65 L90 50"); }
            }
            .bp-floor { stroke: var(--border); stroke-width: 2; }
          `}</style>
          {/* Ground & Bench */}
          <line x1="10" y1="100" x2="170" y2="100" className="bp-floor" />
          <line x1="40" y1="65" x2="140" y2="65" stroke="currentColor" strokeWidth="5" className="text-muted-foreground" />
          <line x1="50" y1="65" x2="50" y2="100" stroke="currentColor" strokeWidth="4" className="text-muted-foreground" />
          <line x1="130" y1="65" x2="130" y2="100" stroke="currentColor" strokeWidth="4" className="text-muted-foreground" />

          {/* Lying Torso */}
          <line x1="60" y1="60" x2="120" y2="60" stroke="currentColor" strokeWidth="7" strokeLinecap="round" className="text-foreground" />
          <circle cx="130" cy="60" r="9" fill="currentColor" className="text-foreground" />

          {/* Arms (path morphs) */}
          <path fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
            className="press-arms" style={{ animation: "press-arms 2.8s ease-in-out infinite" }} />

          {/* Barbell */}
          <g style={{ animation: "press-bar 2.8s ease-in-out infinite" }}>
            <line x1="30" y1="20" x2="150" y2="20" stroke="#475569" strokeWidth="4" />
            <circle cx="30" cy="20" r="10" fill="var(--primary)" />
            <circle cx="150" cy="20" r="10" fill="var(--primary)" />
          </g>
        </svg>
      );
    }

    if (name.includes("lunge")) {
      return (
        <svg viewBox="0 0 140 180" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes lunge-down {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(35px); }
            }
            @keyframes lunge-legs {
              0%, 100% { d: path("M70 110 L95 125 L95 160 M70 110 L50 125 L35 160"); }
              50% { d: path("M70 110 L105 110 L105 145 M70 110 L50 120 L25 125"); }
            }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="160" x2="130" y2="160" stroke="var(--border)" strokeWidth="3" />

          {/* Animated Torso */}
          <g style={{ animation: "lunge-down 3s ease-in-out infinite" }}>
            <line x1="70" y1="50" x2="70" y2="110" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
            <circle cx="70" cy="35" r="10" fill="currentColor" className="text-foreground" />
            
            {/* Hands on hips */}
            <path d="M70 65 L82 75 L70 85" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Legs (Path morphs to show lunging) */}
          <path fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
            className="text-foreground" style={{ animation: "lunge-legs 3s ease-in-out infinite" }} />
        </svg>
      );
    }

    if (name.includes("rope") || name.includes("jump")) {
      return (
        <svg viewBox="0 0 120 180" className="w-full h-full max-h-60 mx-auto">
          <style>{`
            @keyframes jump-up {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-25px); }
            }
            @keyframes rope-spin {
              0% { d: path("M25 90 Q60 -30 95 90"); opacity: 1; }
              49% { opacity: 1; }
              50% { d: path("M25 90 Q60 210 95 90"); opacity: 0.1; }
              99% { opacity: 0.1; }
              100% { d: path("M25 90 Q60 -30 95 90"); opacity: 1; }
            }
          `}</style>
          {/* Ground */}
          <line x1="10" y1="160" x2="110" y2="160" stroke="var(--border)" strokeWidth="3" />

          {/* Rope */}
          <path fill="none" stroke="var(--primary)" strokeWidth="2" strokeDasharray="3 3"
            style={{ animation: "rope-spin 1.2s linear infinite", transformOrigin: "60px 90px" }} />

          {/* Jumper */}
          <g style={{ animation: "jump-up 1.2s ease-in-out infinite" }}>
            <line x1="60" y1="70" x2="60" y2="130" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-foreground" />
            <circle cx="60" cy="55" r="10" fill="currentColor" className="text-foreground" />
            {/* Feet bent slightly */}
            <line x1="60" y1="130" x2="52" y2="152" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-foreground" />
            <line x1="60" y1="130" x2="68" y2="152" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-foreground" />
            {/* Arms holding handles */}
            <line x1="60" y1="85" x2="35" y2="95" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
            <line x1="60" y1="85" x2="85" y2="95" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
          </g>
        </svg>
      );
    }

    // Default static illustration
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 py-10">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl w-16 h-16 animate-pulse mx-auto"></div>
          <svg className="w-16 h-16 text-primary relative animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <span className="text-sm font-medium">Visualizing {exerciseName}...</span>
      </div>
    );
  };

  return (
    <div className="w-full aspect-square md:aspect-video flex items-center justify-center bg-muted/20 border border-border/50 rounded-xl overflow-hidden shadow-inner p-4 relative group">
      <div className="absolute top-2 right-2 bg-background/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-border text-[10px] font-semibold text-primary uppercase tracking-wider animate-pulse">
        Live Form Animation
      </div>
      {renderAnimation()}
    </div>
  );
};
