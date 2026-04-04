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
import { CalendarIcon, CheckCircle, Save, ClipboardCheck, Users, UserX, UserCheck } from "lucide-react";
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
      toast({ title: "Attendance saved!", description: `${presentCount} present, ${absentCount} absent for ${format(date, "PPP")}` });
    }
  };

  const presentCount = Object.values(attendance).filter(Boolean).length;
  const absentCount = Object.values(attendance).filter(v => !v).length;
  const totalPercent = students.length > 0 ? Math.round((presentCount / students.length) * 100) : 0;

  return (
    <AppLayout title="Take Attendance">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Mark Attendance</h2>
          <p className="text-muted-foreground mt-1">Toggle each student's status for the selected date</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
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
              {allClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sectionFilter} onValueChange={setSectionFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Section" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sections</SelectItem>
              {allSections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={markAllPresent}>
            <CheckCircle className="mr-2 h-4 w-4" />Mark All Present
          </Button>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="py-4 px-5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-info-soft"><Users className="h-4 w-4 text-info" /></div>
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Total</p>
                <p className="text-lg font-bold">{students.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4 px-5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-success-soft"><UserCheck className="h-4 w-4 text-success" /></div>
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Present</p>
                <p className="text-lg font-bold text-success">{presentCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4 px-5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-destructive-soft"><UserX className="h-4 w-4 text-destructive" /></div>
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Absent</p>
                <p className="text-lg font-bold text-destructive">{absentCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-2">
          {students.length === 0 ? (
            <Card>
              <CardContent className="py-20 text-center text-muted-foreground">
                <ClipboardCheck className="h-10 w-10 mx-auto mb-3 text-muted-foreground/20" />
                <p className="font-medium">No students found</p>
                <p className="text-xs mt-1">Add students first to take attendance</p>
              </CardContent>
            </Card>
          ) : students.map((student) => (
            <div
              key={student.id}
              className={cn(
                "flex items-center justify-between py-3.5 px-5 rounded-xl border transition-all duration-200",
                attendance[student.id] ? "attendance-present" : "attendance-absent"
              )}
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  "h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold transition-colors",
                  attendance[student.id] ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
                )}>
                  {student.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-sm">{student.name}</p>
                  <p className="text-xs text-muted-foreground">Class {student.class} · Section {student.section}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={cn(
                  "text-[11px] font-bold uppercase tracking-wider",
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
          <div className="sticky bottom-5">
            <Card className="border-primary/20 shadow-lg shadow-primary/5">
              <CardContent className="py-4 px-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm font-medium">
                    <span className="text-primary font-bold text-lg">{totalPercent}%</span>
                    <span className="text-muted-foreground ml-2">attendance rate</span>
                  </div>
                </div>
                <Button onClick={handleSave} disabled={saving} className="shadow-md shadow-primary/20">
                  <Save className="mr-2 h-4 w-4" />{saving ? "Saving..." : "Save Attendance"}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
