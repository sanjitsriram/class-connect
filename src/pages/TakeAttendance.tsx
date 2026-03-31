import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, CheckCircle, Save } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

type Student = Tables<"students">;

export default function TakeAttendance() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [date, setDate] = useState<Date>(new Date());
  const [classFilter, setClassFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchStudents = async () => {
      let query = supabase.from("students").select("*").eq("status", "active").order("name");
      if (classFilter !== "all") query = query.eq("class", classFilter);
      if (sectionFilter !== "all") query = query.eq("section", sectionFilter);
      const { data } = await query;
      const studentList = data || [];
      setStudents(studentList);

      // Load existing attendance for date
      const dateStr = format(date, "yyyy-MM-dd");
      const { data: existing } = await supabase
        .from("attendance")
        .select("student_id, status")
        .eq("date", dateStr);

      const map: Record<string, boolean> = {};
      studentList.forEach(s => {
        const found = existing?.find(a => a.student_id === s.id);
        map[s.id] = found ? found.status === "present" : true;
      });
      setAttendance(map);
    };
    fetchStudents();
  }, [user, classFilter, sectionFilter, date]);

  const classes = [...new Set(students.map(s => s.class))];
  const sections = [...new Set(students.map(s => s.section))];

  const markAllPresent = () => {
    const map: Record<string, boolean> = {};
    students.forEach(s => { map[s.id] = true; });
    setAttendance(map);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const dateStr = format(date, "yyyy-MM-dd");

    // Delete existing for this date, then insert
    await supabase.from("attendance").delete().eq("date", dateStr).eq("user_id", user.id);

    const records = students.map(s => ({
      user_id: user.id,
      student_id: s.id,
      date: dateStr,
      status: attendance[s.id] ? "present" : "absent",
    }));

    const { error } = await supabase.from("attendance").insert(records);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Attendance saved!" });
    }
  };

  const presentCount = Object.values(attendance).filter(Boolean).length;
  const absentCount = Object.values(attendance).filter(v => !v).length;

  return (
    <AppLayout title="Take Attendance">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-[200px] justify-start text-left font-normal")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(date, "PPP")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sectionFilter} onValueChange={setSectionFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Section" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sections</SelectItem>
              {sections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={markAllPresent}>
            <CheckCircle className="mr-2 h-4 w-4" />Mark All Present
          </Button>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-success font-medium">Present: {presentCount}</span>
          <span className="text-destructive font-medium">Absent: {absentCount}</span>
        </div>

        <div className="grid gap-2">
          {students.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground">No students found. Add students first.</CardContent></Card>
          ) : students.map(student => (
            <Card key={student.id} className={cn(
              "transition-colors",
              attendance[student.id] ? "border-success/30 bg-success/5" : "border-destructive/30 bg-destructive/5"
            )}>
              <CardContent className="flex items-center justify-between py-3 px-4">
                <div>
                  <p className="font-medium">{student.name}</p>
                  <p className="text-sm text-muted-foreground">Class {student.class} - Section {student.section}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("text-sm font-medium", attendance[student.id] ? "text-success" : "text-destructive")}>
                    {attendance[student.id] ? "Present" : "Absent"}
                  </span>
                  <Switch
                    checked={attendance[student.id] || false}
                    onCheckedChange={(checked) => setAttendance(prev => ({ ...prev, [student.id]: checked }))}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {students.length > 0 && (
          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto" size="lg">
            <Save className="mr-2 h-4 w-4" />{saving ? "Saving..." : "Save Attendance"}
          </Button>
        )}
      </div>
    </AppLayout>
  );
}
