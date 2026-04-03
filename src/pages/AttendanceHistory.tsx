import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Pencil, History } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format, subDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  student_id: string;
  students: { name: string; class: string; section: string } | null;
}

export default function AttendanceHistory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [classFilter, setClassFilter] = useState("all");
  const [editRecord, setEditRecord] = useState<AttendanceRecord | null>(null);

  const fetchRecords = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("attendance")
      .select("id, date, status, student_id, students(name, class, section)")
      .gte("date", format(startDate, "yyyy-MM-dd"))
      .lte("date", format(endDate, "yyyy-MM-dd"))
      .order("date", { ascending: false });
    let filtered = (data as unknown as AttendanceRecord[]) || [];
    if (classFilter !== "all") filtered = filtered.filter(r => r.students?.class === classFilter);
    setRecords(filtered);
  };

  useEffect(() => { fetchRecords(); }, [user, startDate, endDate, classFilter]);

  const classes = [...new Set(records.map(r => r.students?.class).filter(Boolean))];

  const handleEditStatus = async (newStatus: string) => {
    if (!editRecord) return;
    const { error } = await supabase.from("attendance").update({ status: newStatus }).eq("id", editRecord.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Record updated!" });
      setEditRecord(null);
      fetchRecords();
    }
  };

  return (
    <AppLayout title="History">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Attendance History</h2>
          <p className="text-muted-foreground text-sm mt-0.5">View and edit past attendance records</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[170px] justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                {format(startDate, "MMM dd, yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={startDate} onSelect={d => d && setStartDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground text-xs font-medium">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[170px] justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                {format(endDate, "MMM dd, yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={endDate} onSelect={d => d && setEndDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map(c => <SelectItem key={c as string} value={c as string}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs font-medium">Date</TableHead>
                <TableHead className="text-xs font-medium">Student</TableHead>
                <TableHead className="text-xs font-medium">Class</TableHead>
                <TableHead className="text-xs font-medium">Status</TableHead>
                <TableHead className="w-[60px] text-xs font-medium">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-16">
                  <History className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                  <p className="text-sm">No records found</p>
                </TableCell></TableRow>
              ) : records.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">{format(new Date(r.date), "MMM dd, yyyy")}</TableCell>
                  <TableCell className="font-medium text-sm">{r.students?.name || "Unknown"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.students?.class} · {r.students?.section}</TableCell>
                  <TableCell>
                    <Badge variant={r.status === "present" ? "success" : "destructive"} className="text-[11px]">
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => setEditRecord(r)} className="h-7 w-7">
                      <Pencil className="h-3 w-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Dialog open={!!editRecord} onOpenChange={() => setEditRecord(null)}>
          <DialogContent className="sm:max-w-xs">
            <DialogHeader><DialogTitle className="text-base">Edit Attendance</DialogTitle></DialogHeader>
            {editRecord && (
              <div className="space-y-4 pt-1">
                <div className="text-center">
                  <p className="font-medium text-sm">{editRecord.students?.name}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(editRecord.date), "MMMM dd, yyyy")}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={() => handleEditStatus("present")}
                    variant={editRecord.status === "present" ? "default" : "outline"}
                    size="sm"
                  >
                    ✓ Present
                  </Button>
                  <Button
                    onClick={() => handleEditStatus("absent")}
                    variant={editRecord.status === "absent" ? "destructive" : "outline"}
                    size="sm"
                  >
                    ✗ Absent
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
