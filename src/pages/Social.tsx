import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Share2, Heart, Trophy, UserPlus, UserMinus, Search, Users,
  MessageSquare, Loader2, Sparkles, Plus, Check, Dumbbell
} from "lucide-react";
import apiClient, { getApiErrorMessage } from "@/api/axiosConfig";
import { WorkoutRecord, workoutsApi } from "@/api/physiqoApi";
import { extractArray, getDocumentId, safeParseDate } from "@/lib/mongoUtils";

interface SharedWorkout {
  id: string;
  user_id: string;
  caption: string;
  likes_count: number;
  created_at: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
  workouts: {
    workout_name: string;
    workout_type: string;
    duration: number;
    calories_burned: number;
    difficulty: string;
  } | null;
  has_liked?: boolean;
}

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  current_weight: number | null;
  target_weight: number | null;
  is_following?: boolean;
}

interface LeaderboardEntry {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  total_workouts: number;
  total_calories: number;
}

export default function Social() {
  const [activeTab, setActiveTab] = useState("feed");
  const [feed, setFeed] = useState<SharedWorkout[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRecentWorkouts, setMyRecentWorkouts] = useState<WorkoutRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [sharingWorkoutId, setSharingWorkoutId] = useState<string>("");
  const [shareCaption, setShareCaption] = useState("");

  const { toast } = useToast();

  useEffect(() => {
    loadFeed();
    loadUsers();
    loadLeaderboard();
    loadMyWorkouts();
  }, []);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/social/feed");
      const items = extractArray<Record<string, unknown>>(data).map((raw) => ({
        id: getDocumentId(raw),
        user_id: String(raw.userId ?? raw.user_id ?? ""),
        caption: String(raw.caption ?? ""),
        likes_count: Number(raw.likesCount ?? raw.likes_count ?? 0),
        created_at: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
        profiles: (raw.profiles ?? raw.user ?? null) as SharedWorkout["profiles"],
        workouts: (raw.workouts ?? raw.workout ?? null) as SharedWorkout["workouts"],
        has_liked: Boolean(raw.hasLiked ?? raw.has_liked ?? false),
      }));
      setFeed(items);
    } catch {
      setFeed([]);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const { data } = await apiClient.get("/social/users");
      const items = extractArray<Record<string, unknown>>(data).map((raw) => ({
        id: getDocumentId(raw),
        first_name: (raw.firstName ?? raw.first_name ?? null) as string | null,
        last_name: (raw.lastName ?? raw.last_name ?? null) as string | null,
        avatar_url: (raw.avatarUrl ?? raw.profileImageUrl ?? raw.avatar_url ?? null) as string | null,
        current_weight: (raw.currentWeight ?? raw.current_weight ?? null) as number | null,
        target_weight: (raw.targetWeight ?? raw.target_weight ?? null) as number | null,
        is_following: Boolean(raw.isFollowing ?? raw.is_following ?? false),
      }));
      setUsersList(items);
    } catch {
      setUsersList([]);
    }
  };

  const loadLeaderboard = async () => {
    try {
      const { data } = await apiClient.get("/social/leaderboard");
      const items = extractArray<Record<string, unknown>>(data).map((raw) => ({
        user_id: String(raw.userId ?? raw.user_id ?? getDocumentId(raw)),
        first_name: (raw.firstName ?? raw.first_name ?? "Gym") as string | null,
        last_name: (raw.lastName ?? raw.last_name ?? "Partner") as string | null,
        avatar_url: (raw.avatarUrl ?? raw.avatar_url ?? null) as string | null,
        total_workouts: Number(raw.totalWorkouts ?? raw.total_workouts ?? 0),
        total_calories: Number(raw.totalCalories ?? raw.total_calories ?? 0),
      }));
      setLeaderboard(items);
    } catch {
      setLeaderboard([]);
    }
  };

  const loadMyWorkouts = async () => {
    try {
      const data = await workoutsApi.list();
      setMyRecentWorkouts(data.slice(0, 10));
    } catch {
      setMyRecentWorkouts([]);
    }
  };

  const handleLike = async (workout: SharedWorkout) => {
    if (!workout.id) return;
    try {
      await apiClient.post(`/social/like/${workout.id}`);
      const isLiked = !workout.has_liked;
      setFeed((prev) =>
        prev.map((f) =>
          f.id === workout.id
            ? {
                ...f,
                has_liked: isLiked,
                likes_count: isLiked ? f.likes_count + 1 : Math.max(0, f.likes_count - 1),
              }
            : f
        )
      );
    } catch (e) {
      toast({ title: "Error", description: getApiErrorMessage(e), variant: "destructive" });
    }
  };

  const handleFollow = async (user: UserProfile) => {
    if (!user.id) return;
    const isFollowing = user.is_following;
    try {
      if (isFollowing) {
        await apiClient.delete(`/social/follow/${user.id}`);
        setUsersList((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_following: false } : u)));
        toast({ title: "Unfollowed", description: `You unfollowed ${user.first_name || "user"}` });
      } else {
        await apiClient.post(`/social/follow/${user.id}`);
        setUsersList((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_following: true } : u)));
        toast({ title: "Following", description: `You are now following ${user.first_name || "user"}` });
      }
      loadLeaderboard();
    } catch (e) {
      toast({ title: "Error", description: getApiErrorMessage(e), variant: "destructive" });
    }
  };

  const handleShareWorkout = async () => {
    if (!sharingWorkoutId) {
      toast({ title: "Select Workout", description: "Please select a workout to share", variant: "destructive" });
      return;
    }

    try {
      await apiClient.post("/social/share", {
        workoutId: sharingWorkoutId,
        workout_id: sharingWorkoutId,
        caption: shareCaption,
      });

      toast({ title: "Workout Shared", description: "Your workout has been posted to the feed!" });
      setShareCaption("");
      setSharingWorkoutId("");
      loadFeed();
      setActiveTab("feed");
    } catch (e) {
      toast({ title: "Error sharing", description: getApiErrorMessage(e), variant: "destructive" });
    }
  };

  const filteredUsers = usersList.filter((u) =>
    `${u.first_name || ""} ${u.last_name || ""}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 text-foreground animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-2">
              <Users className="h-9 w-9 text-primary" />
              PHYSIQO Club
            </h1>
            <p className="text-muted-foreground">Share workouts, challenge friends, and track the leaderboard.</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-muted/20 border border-border/40 p-1">
            <TabsTrigger value="feed" className="font-bold">Social Feed</TabsTrigger>
            <TabsTrigger value="share" className="font-bold">Share Workout</TabsTrigger>
            <TabsTrigger value="leaderboard" className="font-bold">Leaderboards</TabsTrigger>
            <TabsTrigger value="friends" className="font-bold">Find Friends</TabsTrigger>
          </TabsList>

          {/* SOCIAL FEED */}
          <TabsContent value="feed" className="space-y-4 pt-2">
            {loading && (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            )}

            {!loading && feed.length === 0 && (
              <Card className="p-12 text-center border-border/50 bg-card/40">
                <Share2 className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <h3 className="font-bold text-lg">No shared workouts yet</h3>
                <p className="text-muted-foreground max-w-sm mx-auto mt-1">
                  Be the first one to share a workout in the community!
                </p>
                <Button onClick={() => setActiveTab("share")} className="mt-4" size="sm">
                  <Plus className="h-4 w-4 mr-2" /> Share a Workout
                </Button>
              </Card>
            )}

            {!loading &&
              feed.map((item, idx) => {
                const parsedDate = safeParseDate(item.created_at);
                return (
                  <Card key={item.id || `feed-${idx}`} className="border-border/50 bg-card/60 backdrop-blur-sm overflow-hidden">
                    <CardHeader className="flex flex-row items-center gap-4 pb-3">
                      <Avatar className="h-10 w-10 border-2 border-primary/20">
                        <AvatarImage src={item.profiles?.avatar_url || undefined} />
                        <AvatarFallback className="bg-gradient-hero text-primary-foreground font-semibold">
                          {item.profiles?.first_name?.[0] || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm block">
                            {item.profiles?.first_name && item.profiles?.last_name
                              ? `${item.profiles.first_name} ${item.profiles.last_name}`
                              : "Fitness Enthusiast"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {parsedDate
                              ? parsedDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })
                              : ""}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground block">PHYSIQO Athlete</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm leading-relaxed text-foreground/90 font-medium italic">
                        "{item.caption || "Crushing goals today!"}"
                      </p>

                      {item.workouts && (
                        <div className="p-4 rounded-xl bg-muted/20 border border-border/40 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="font-extrabold text-primary flex items-center gap-1.5">
                              <Dumbbell className="h-4 w-4" />
                              {item.workouts.workout_name}
                            </span>
                            <Badge variant="outline" className="capitalize text-[10px]">
                              {item.workouts.workout_type}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/20 text-xs">
                            <div>
                              <span className="text-muted-foreground block">Duration</span>
                              <span className="font-bold text-foreground">{item.workouts.duration} Mins</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground block">Burned</span>
                              <span className="font-bold text-foreground">{item.workouts.calories_burned} Kcal</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground block">Level</span>
                              <span className="font-bold text-foreground capitalize">{item.workouts.difficulty}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-border/20">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleLike(item)}
                          className={`gap-2 hover:bg-transparent ${
                            item.has_liked ? "text-red-500 hover:text-red-600" : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Heart className={`h-5 w-5 transition-transform active:scale-125 ${item.has_liked ? "fill-current" : ""}`} />
                          <span className="font-bold">{item.likes_count} Likes</span>
                        </Button>

                        <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:bg-transparent">
                          <MessageSquare className="h-5 w-5" />
                          <span className="font-bold">Comment</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </TabsContent>

          {/* SHARE WORKOUT */}
          <TabsContent value="share" className="pt-2">
            <Card className="border-border/50 bg-card/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                  Post to Community Feed
                </CardTitle>
                <CardDescription>
                  Select one of your logged workouts and share your progress with other athletes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-muted-foreground block">Select Recent Workout</label>
                  {myRecentWorkouts.length === 0 ? (
                    <div className="p-4 border border-dashed border-border/50 text-center rounded-lg text-sm text-muted-foreground">
                      No workouts logged yet. Please log a workout first on the Workouts tab!
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      {myRecentWorkouts.map((w, idx) => (
                        <div
                          key={w.id || `w-${idx}`}
                          onClick={() => setSharingWorkoutId(w.id)}
                          className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                            sharingWorkoutId === w.id
                              ? "bg-primary/10 border-primary"
                              : "bg-muted/10 border-border/40 hover:border-primary/20"
                          }`}
                        >
                          <div>
                            <span className="font-bold block text-sm">{w.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {w.workout_type} • {w.duration} min • {w.calories_burned} kcal
                            </span>
                          </div>
                          {sharingWorkoutId === w.id ? (
                            <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="h-5 w-5 rounded-full border border-border/50" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-muted-foreground block">Add Caption (How did it feel?)</label>
                  <Textarea
                    placeholder="E.g., Felt incredibly strong today, hit a new PR on Bench Press!"
                    value={shareCaption}
                    onChange={(e) => setShareCaption(e.target.value)}
                    rows={4}
                    className="bg-muted/10 border-border/40"
                  />
                </div>

                <Button
                  onClick={handleShareWorkout}
                  disabled={!sharingWorkoutId}
                  className="w-full font-extrabold"
                  variant="hero"
                >
                  <Share2 className="h-4 w-4 mr-2" /> Share with PHYSIQO Community
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* LEADERBOARD */}
          <TabsContent value="leaderboard" className="pt-2 space-y-4">
            <Card className="border-border/50 bg-card/60">
              <CardHeader className="pb-3 border-b border-border/20">
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  Top Performers Leaderboard
                </CardTitle>
                <CardDescription>
                  Ranked based on total calorie burn from workouts logged in the system.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 px-0">
                {leaderboard.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    Leaderboard rankings will appear here once workouts are logged.
                  </div>
                ) : (
                  <div className="divide-y divide-border/20">
                    {leaderboard.map((item, idx) => (
                      <div
                        key={item.user_id || `lb-${idx}`}
                        className="flex items-center justify-between p-4 hover:bg-muted/10 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <span
                            className={`w-6 text-center font-black text-lg ${
                              idx === 0
                                ? "text-amber-500 text-xl"
                                : idx === 1
                                ? "text-slate-400"
                                : idx === 2
                                ? "text-amber-700"
                                : "text-muted-foreground"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <Avatar className="h-10 w-10 border-2 border-primary/20">
                            <AvatarImage src={item.avatar_url || undefined} />
                            <AvatarFallback className="bg-gradient-hero text-primary-foreground font-bold">
                              {item.first_name?.[0] || "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="font-bold block text-sm">
                              {item.first_name} {item.last_name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {item.total_workouts} workouts logged
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-primary block">{item.total_calories}</span>
                          <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">
                            Total Kcal
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* FIND FRIENDS */}
          <TabsContent value="friends" className="pt-2 space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search athletes by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-muted/20 border-border/50"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {filteredUsers.length === 0 ? (
                <div className="col-span-2 text-center text-muted-foreground py-10">
                  No other members found in the community.
                </div>
              ) : (
                filteredUsers.map((user, idx) => (
                  <Card key={user.id || `user-${idx}`} className="border-border/50 bg-card/60 hover:bg-card transition-all">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-11 w-11 border-2 border-primary/20">
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback className="bg-gradient-hero text-primary-foreground font-bold">
                            {user.first_name?.[0] || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <span className="font-bold text-sm block">
                            {user.first_name} {user.last_name}
                          </span>
                          {user.current_weight && (
                            <span className="text-xs text-muted-foreground block">
                              Goal: Weight Loss ({user.current_weight}kg → {user.target_weight || "?"}kg)
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant={user.is_following ? "outline" : "default"}
                        size="sm"
                        onClick={() => handleFollow(user)}
                        className="font-bold text-xs"
                      >
                        {user.is_following ? (
                          <>
                            <UserMinus className="h-3.5 w-3.5 mr-1" /> Unfollow
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5 mr-1" /> Follow
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
