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
    borderRadius: "8px",
    fontSize: "12px",
    color: "hsl(var(--foreground))",
  };

  return (
    <AppLayout title="Reports">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Reports</h2>
            <p className="text-muted-foreground text-sm mt-0.5">Analyze attendance patterns and trends</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-1.5 h-3.5 w-3.5" />Export CSV
          </Button>
        </div>

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs font-medium">Name</TableHead>
                <TableHead className="text-xs font-medium">Class</TableHead>
                <TableHead className="text-xs font-medium">Section</TableHead>
                <TableHead className="text-xs font-medium text-center">Total</TableHead>
                <TableHead className="text-xs font-medium text-center">Present</TableHead>
                <TableHead className="text-xs font-medium text-center">Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-16">
                  <FileBarChart className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                  <p className="text-sm">No data available yet</p>
                </TableCell></TableRow>
              ) : reports.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium text-sm">{r.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.class}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.section}</TableCell>
                  <TableCell className="text-center text-sm">{r.totalDays}</TableCell>
                  <TableCell className="text-center text-sm">{r.presentDays}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={r.percentage < 75 ? "destructive" : r.percentage < 90 ? "warning" : "success"} className="text-[11px]">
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
              <CardTitle className="text-sm font-medium text-muted-foreground">Class-Level Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={classData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} unit="%" tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Attendance %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
