import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";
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
    if (classFilter !== "all") {
      filtered = filtered.filter(r => r.students?.class === classFilter);
    }
    setRecords(filtered);
  };

  useEffect(() => { fetchRecords(); }, [user, startDate, endDate, classFilter]);

  const classes = [...new Set(records.map(r => r.students?.class).filter(Boolean))];

  const handleEditStatus = async (newStatus: string) => {
    if (!editRecord) return;
    const { error } = await supabase
      .from("attendance")
      .update({ status: newStatus })
      .eq("id", editRecord.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Record updated!" });
      setEditRecord(null);
      fetchRecords();
    }
  };

  return (
    <AppLayout title="Attendance History">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[180px] justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(startDate, "MMM dd, yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={startDate} onSelect={d => d && setStartDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[180px] justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(endDate, "MMM dd, yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={endDate} onSelect={d => d && setEndDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map(c => <SelectItem key={c as string} value={c as string}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="bg-card rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Student Name</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[80px]">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No records found</TableCell></TableRow>
              ) : records.map((r, i) => (
                <TableRow key={r.id} className={i % 2 === 0 ? "bg-card" : "bg-muted/30"}>
                  <TableCell>{format(new Date(r.date), "MMM dd, yyyy")}</TableCell>
                  <TableCell className="font-medium">{r.students?.name || "Unknown"}</TableCell>
                  <TableCell>{r.students?.class} - {r.students?.section}</TableCell>
                  <TableCell>
                    <Badge variant={r.status === "present" ? "default" : "destructive"}>
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => setEditRecord(r)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <Dialog open={!!editRecord} onOpenChange={() => setEditRecord(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit Attendance</DialogTitle></DialogHeader>
            {editRecord && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {editRecord.students?.name} — {format(new Date(editRecord.date), "MMM dd, yyyy")}
                </p>
                <p className="text-sm">Current: <Badge variant={editRecord.status === "present" ? "default" : "destructive"}>{editRecord.status}</Badge></p>
                <div className="flex gap-2">
                  <Button onClick={() => handleEditStatus("present")} variant={editRecord.status === "present" ? "default" : "outline"} className="flex-1">
                    Mark Present
                  </Button>
                  <Button onClick={() => handleEditStatus("absent")} variant={editRecord.status === "absent" ? "destructive" : "outline"} className="flex-1">
                    Mark Absent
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
