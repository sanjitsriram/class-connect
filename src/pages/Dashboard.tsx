import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { StatCard } from "@/components/StatCard";
import { Users, CheckCircle, XCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Area, AreaChart } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format, subDays } from "date-fns";

export default function Dashboard() {
  const { user } = useAuth();
  const [totalStudents, setTotalStudents] = useState(0);
  const [todayPresent, setTodayPresent] = useState(0);
  const [todayAbsent, setTodayAbsent] = useState(0);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const { count } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");
      setTotalStudents(count || 0);

      const today = format(new Date(), "yyyy-MM-dd");
      const { data: todayAttendance } = await supabase
        .from("attendance")
        .select("status")
        .eq("date", today);

      setTodayPresent(todayAttendance?.filter(a => a.status === "present").length || 0);
      setTodayAbsent(todayAttendance?.filter(a => a.status === "absent").length || 0);

      const weekData = [];
      for (let i = 6; i >= 0; i--) {
        const date = format(subDays(new Date(), i), "yyyy-MM-dd");
        const { data } = await supabase.from("attendance").select("status").eq("date", date);
        weekData.push({
          day: format(subDays(new Date(), i), "EEE"),
          present: data?.filter(a => a.status === "present").length || 0,
          absent: data?.filter(a => a.status === "absent").length || 0,
        });
      }
      setWeeklyData(weekData);

      const monthData = [];
      for (let i = 29; i >= 0; i -= 3) {
        const date = format(subDays(new Date(), i), "yyyy-MM-dd");
        const { data } = await supabase.from("attendance").select("status").eq("date", date);
        const total = data?.length || 0;
        const p = data?.filter(a => a.status === "present").length || 0;
        monthData.push({
          date: format(subDays(new Date(), i), "MMM dd"),
          percentage: total > 0 ? Math.round((p / total) * 100) : 0,
        });
      }
      setMonthlyData(monthData);
    };

    fetchData();
  }, [user]);

  const totalToday = todayPresent + todayAbsent;
  const attendancePercent = totalToday > 0 ? Math.round((todayPresent / totalToday) * 100) : 0;

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
          <p className="text-muted-foreground text-sm mt-1">Track your school's attendance at a glance</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard title="Total Students" value={totalStudents} icon={<Users className="h-5 w-5" />} className="animate-float-in" />
          <StatCard title="Today's Attendance" value={`${attendancePercent}%`} icon={<TrendingUp className="h-5 w-5" />} variant="default" className="animate-float-in-delay-1" />
          <StatCard title="Present Today" value={todayPresent} icon={<CheckCircle className="h-5 w-5" />} variant="success" className="animate-float-in-delay-2" />
          <StatCard title="Absent Today" value={todayAbsent} icon={<XCircle className="h-5 w-5" />} variant="destructive" className="animate-float-in-delay-3" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="animate-float-in-delay-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Weekly Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weeklyData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "12px",
                      boxShadow: "var(--shadow-float)",
                      fontSize: "13px",
                    }}
                  />
                  <Bar dataKey="present" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} name="Present" />
                  <Bar dataKey="absent" fill="hsl(var(--destructive))" radius={[6, 6, 0, 0]} name="Absent" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="animate-float-in-delay-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Monthly Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorPct" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} unit="%" tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "12px",
                      boxShadow: "var(--shadow-float)",
                      fontSize: "13px",
                    }}
                  />
                  <Area type="monotone" dataKey="percentage" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#colorPct)" name="Attendance %" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
