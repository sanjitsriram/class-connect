import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { StatCard } from "@/components/StatCard";
import { Users, CheckCircle, XCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format, subDays, startOfDay } from "date-fns";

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
      // Total students
      const { count } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");
      setTotalStudents(count || 0);

      const today = format(new Date(), "yyyy-MM-dd");

      // Today's attendance
      const { data: todayAttendance } = await supabase
        .from("attendance")
        .select("status")
        .eq("date", today);

      const present = todayAttendance?.filter(a => a.status === "present").length || 0;
      const absent = todayAttendance?.filter(a => a.status === "absent").length || 0;
      setTodayPresent(present);
      setTodayAbsent(absent);

      // Weekly data
      const weekData = [];
      for (let i = 6; i >= 0; i--) {
        const date = format(subDays(new Date(), i), "yyyy-MM-dd");
        const { data } = await supabase
          .from("attendance")
          .select("status")
          .eq("date", date);
        weekData.push({
          day: format(subDays(new Date(), i), "EEE"),
          present: data?.filter(a => a.status === "present").length || 0,
          absent: data?.filter(a => a.status === "absent").length || 0,
        });
      }
      setWeeklyData(weekData);

      // Monthly data
      const monthData = [];
      for (let i = 29; i >= 0; i -= 3) {
        const date = format(subDays(new Date(), i), "yyyy-MM-dd");
        const { data } = await supabase
          .from("attendance")
          .select("status")
          .eq("date", date);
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
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Students" value={totalStudents} icon={<Users className="h-5 w-5" />} />
          <StatCard title="Today's Attendance" value={`${attendancePercent}%`} icon={<TrendingUp className="h-5 w-5" />} variant="default" />
          <StatCard title="Present Today" value={todayPresent} icon={<CheckCircle className="h-5 w-5" />} variant="success" />
          <StatCard title="Absent Today" value={todayAbsent} icon={<XCircle className="h-5 w-5" />} variant="destructive" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Weekly Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="present" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} name="Present" />
                  <Bar dataKey="absent" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Absent" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Monthly Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} unit="%" />
                  <Tooltip />
                  <Line type="monotone" dataKey="percentage" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} name="Attendance %" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
