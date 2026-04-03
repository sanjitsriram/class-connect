import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, CheckCircle, Save, ClipboardCheck, Users } from "lucide-react";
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

  const allClasses = [...new Set(students.map(s => s.class))];
  const allSections = [...new Set(students.map(s => s.section))];

  const markAllPresent = () => {
    const map: Record<string, boolean> = {};
    students.forEach(s => { map[s.id] = true; });
    setAttendance(map);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const dateStr = format(date, "yyyy-MM-dd");
    await supabase.from("attendance").delete().eq("date", dateStr).eq("user_id", user.id);
    const records = students.map(s => ({
      user_id: user.id, student_id: s.id, date: dateStr,
      status: attendance[s.id] ? "present" : "absent",
    }));
    const { error } = await supabase.from("attendance").insert(records);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Attendance saved successfully!" });
    }
  };

  const presentCount = Object.values(attendance).filter(Boolean).length;
  const absentCount = Object.values(attendance).filter(v => !v).length;

  return (
    <AppLayout title="Take Attendance">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Mark Attendance</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Toggle each student's status and save</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[180px] justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                {format(date, "PPP")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {allClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sectionFilter} onValueChange={setSectionFilter}>
            <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Section" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sections</SelectItem>
              {allSections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={markAllPresent}>
            <CheckCircle className="mr-1.5 h-3.5 w-3.5" />Mark All Present
          </Button>
        </div>

        <div className="flex items-center gap-5 px-4 py-2.5 rounded-lg bg-muted/50 border text-sm">
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-medium">{students.length} Students</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-success" />
            <span className="font-medium text-success">{presentCount} Present</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-destructive" />
            <span className="font-medium text-destructive">{absentCount} Absent</span>
          </div>
        </div>

        <div className="space-y-2">
          {students.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <ClipboardCheck className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                <p className="text-sm font-medium">No students found</p>
                <p className="text-xs mt-1">Add students first to take attendance</p>
              </CardContent>
            </Card>
          ) : students.map((student) => (
            <div
              key={student.id}
              className={cn(
                "flex items-center justify-between py-3 px-4 rounded-lg border transition-colors",
                attendance[student.id] ? "attendance-present" : "attendance-absent"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold",
                  attendance[student.id] ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                )}>
                  {student.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-sm">{student.name}</p>
                  <p className="text-xs text-muted-foreground">Class {student.class} · Section {student.section}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn(
                  "text-[11px] font-semibold uppercase tracking-wider",
                  attendance[student.id] ? "text-success" : "text-destructive"
                )}>
                  {attendance[student.id] ? "Present" : "Absent"}
                </span>
                <Switch
                  checked={attendance[student.id] || false}
                  onCheckedChange={(checked) => setAttendance(prev => ({ ...prev, [student.id]: checked }))}
                />
              </div>
            </div>
          ))}
        </div>

        {students.length > 0 && (
          <div className="sticky bottom-4">
            <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
              <Save className="mr-1.5 h-4 w-4" />{saving ? "Saving..." : "Save Attendance"}
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
