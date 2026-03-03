import { useCallback, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Habit, HabitLog, UserGamification } from "../components/habit-tracker/types";

const todayKey = () => new Date().toISOString().slice(0, 10);
const levelFromXp = (xp: number) => Math.max(1, Math.floor(Math.sqrt(xp / 100)));

export function useHabitTracker() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [gamification, setGamification] = useState<UserGamification | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) { setLoading(false); return; }

    const [hRes, lRes, gRes] = await Promise.all([
      supabase.from("habits").select("*").eq("user_id", user.id).eq("is_archived", false).order("created_at", { ascending: true }),
      supabase.from("habit_logs").select("*").order("date", { ascending: false }),
      supabase.from("user_gamification").select("*").eq("user_id", user.id).maybeSingle(),
    ]);

    if (hRes.data) setHabits(hRes.data as Habit[]);
    if (lRes.data) setLogs(lRes.data as HabitLog[]);
    if (gRes.data) setGamification(gRes.data as UserGamification);

    setLoading(false);
  }, []);

  const logsByHabit = useMemo(() => {
    const map: Record<string, HabitLog[]> = {};
    for (const l of logs) {
      if (!map[l.habit_id]) map[l.habit_id] = [];
      map[l.habit_id].push(l);
    }
    return map;
  }, [logs]);

  const completeHabit = useCallback(async (habit: Habit) => {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return;

    const d = todayKey();

    // optimistic
    setLogs((prev) => {
      const rest = prev.filter((x) => !(x.habit_id === habit.id && x.date === d));
      return [{ id: `tmp-${habit.id}-${d}`, habit_id: habit.id, date: d, status: "completed", notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, ...rest];
    });

    await supabase.from("habit_logs").upsert(
      { habit_id: habit.id, date: d, status: "completed", notes: null },
      { onConflict: "habit_id,date" }
    );

    const doneToday = new Set(logs.filter((x) => x.date === d && x.status === "completed").map((x) => x.habit_id));
    doneToday.add(habit.id);

    let gained = 10;
    if (habits.length > 0 && doneToday.size === habits.length) gained += 50;

    const oldXp = gamification?.total_xp ?? 0;
    const newXp = oldXp + gained;
    const newLevel = levelFromXp(newXp);

    const newGame: UserGamification = {
      user_id: user.id,
      total_xp: newXp,
      current_level: newLevel,
      current_streak: gamification?.current_streak ?? 0,
      best_streak: gamification?.best_streak ?? 0,
      streak_freeze_inventory: gamification?.streak_freeze_inventory ?? 0,
      updated_at: new Date().toISOString(),
    };
    setGamification(newGame);

    await supabase.from("user_gamification").upsert(newGame);
    await load();
  }, [gamification, habits.length, logs, load]);

  return { habits, logsByHabit, gamification, loading, load, completeHabit };
}
