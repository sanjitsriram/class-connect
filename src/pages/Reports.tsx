import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download } from "lucide-react";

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
        const { data: att } = await supabase
          .from("attendance")
          .select("status")
          .eq("student_id", s.id);

        const total = att?.length || 0;
        const present = att?.filter(a => a.status === "present").length || 0;
        const pct = total > 0 ? Math.round((present / total) * 100) : 0;

        studentReports.push({
          id: s.id,
          name: s.name,
          class: s.class,
          section: s.section,
          totalDays: total,
          presentDays: present,
          percentage: pct,
        });
      }

      setReports(studentReports);

      // Class-level aggregation
      const classMap: Record<string, { total: number; present: number }> = {};
      for (const r of studentReports) {
        const key = `Class ${r.class}`;
        if (!classMap[key]) classMap[key] = { total: 0, present: 0 };
        classMap[key].total += r.totalDays;
        classMap[key].present += r.presentDays;
      }
      setClassData(Object.entries(classMap).map(([name, v]) => ({
        name,
        percentage: v.total > 0 ? Math.round((v.present / v.total) * 100) : 0,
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
    a.href = url;
    a.download = "attendance_report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout title="Reports">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Student Attendance Report</h2>
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />Export CSV
          </Button>
        </div>

        <div className="bg-card rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Total Days</TableHead>
                <TableHead>Present</TableHead>
                <TableHead>Attendance %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No data available</TableCell></TableRow>
              ) : reports.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>{r.class}</TableCell>
                  <TableCell>{r.section}</TableCell>
                  <TableCell>{r.totalDays}</TableCell>
                  <TableCell>{r.presentDays}</TableCell>
                  <TableCell>
                    <Badge variant={r.percentage < 75 ? "destructive" : "default"}>
                      {r.percentage}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {classData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Class-Level Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={classData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} unit="%" />
                  <Tooltip />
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
