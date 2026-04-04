import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download, FileBarChart } from "lucide-react";

interface StudentReport {
  id: string;
  name: string;
  class: string;
  section: string;
  totalDays: number;
  presentDays: number;
  percentage: number;
}

export default function Reports() {
  const { user } = useAuth();
  const [reports, setReports] = useState<StudentReport[]>([]);
  const [classData, setClassData] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchReports = async () => {
      const { data: students } = await supabase.from("students").select("*").eq("status", "active");
      if (!students) return;
      const studentReports: StudentReport[] = [];
      for (const s of students) {
        const { data: att } = await supabase.from("attendance").select("status").eq("student_id", s.id);
        const total = att?.length || 0;
        const present = att?.filter(a => a.status === "present").length || 0;
        studentReports.push({
          id: s.id, name: s.name, class: s.class, section: s.section,
          totalDays: total, presentDays: present,
          percentage: total > 0 ? Math.round((present / total) * 100) : 0,
        });
      }
      setReports(studentReports);

      const classMap: Record<string, { total: number; present: number }> = {};
      for (const r of studentReports) {
        const key = `Class ${r.class}`;
        if (!classMap[key]) classMap[key] = { total: 0, present: 0 };
        classMap[key].total += r.totalDays;
        classMap[key].present += r.presentDays;
      }
      setClassData(Object.entries(classMap).map(([name, v]) => ({
        name, percentage: v.total > 0 ? Math.round((v.present / v.total) * 100) : 0,
      })));
    };
    fetchReports();
  }, [user]);

  const handleExport = () => {
    const csv = [
      ["Name", "Class", "Section", "Total Days", "Present Days", "Percentage"].join(","),
      ...reports.map(r => [r.name, r.class, r.section, r.totalDays, r.presentDays, `${r.percentage}%`].join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "attendance_report.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const tooltipStyle = {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "12px",
    fontSize: "12px",
    color: "hsl(var(--foreground))",
    boxShadow: "0 8px 32px -8px rgba(0,0,0,0.12)",
    padding: "8px 12px",
  };

  return (
    <AppLayout title="Reports">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Reports</h2>
            <p className="text-muted-foreground mt-1">Analyze attendance patterns and export data</p>
          </div>
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />Export CSV
          </Button>
        </div>

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Student</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Class</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Section</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground text-center">Days</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground text-center">Present</TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground text-center">Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-20">
                  <FileBarChart className="h-10 w-10 mx-auto mb-3 text-muted-foreground/20" />
                  <p className="font-medium">No data available</p>
                  <p className="text-xs mt-1">Take attendance to generate reports</p>
                </TableCell></TableRow>
              ) : reports.map(r => (
                <TableRow key={r.id} className="group">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-primary/8 flex items-center justify-center text-[11px] font-bold text-primary">
                        {r.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-sm">{r.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.class}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.section}</TableCell>
                  <TableCell className="text-center text-sm font-medium">{r.totalDays}</TableCell>
                  <TableCell className="text-center text-sm font-medium">{r.presentDays}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={r.percentage < 75 ? "destructive" : r.percentage < 90 ? "warning" : "success"}>
                      {r.percentage}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        {classData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">Class-Level Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={classData} barSize={36}>
                  <defs>
                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.6} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} unit="%" tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "hsl(var(--muted) / 0.3)" }} />
                  <Bar dataKey="percentage" fill="url(#barGrad)" radius={[8, 8, 0, 0]} name="Attendance %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
