import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, FileText, MapPin } from "lucide-react";
import { AttendanceRecord, TimesheetEntry } from "@/types/timesheet";

export function HistoryView() {
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([]);
  const [timesheetHistory, setTimesheetHistory] = useState<TimesheetEntry[]>([]);

  useEffect(() => {
    const attStored = localStorage.getItem("attendanceHistory");
    if (attStored) setAttendanceHistory(JSON.parse(attStored));

    const tsStored = localStorage.getItem("timesheetEntries");
    if (tsStored) setTimesheetHistory(JSON.parse(tsStored));
  }, []);

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case "own": return "bg-blue-500";
      case "vendor": return "bg-orange-500";
      case "customer": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="attendance" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2 mx-auto mb-6">
          <TabsTrigger value="attendance">Attendance Records</TabsTrigger>
          <TabsTrigger value="timesheets">Timesheet Entries</TabsTrigger>
        </TabsList>

        <TabsContent value="attendance" className="space-y-4">
          {attendanceHistory.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No attendance records found.</p>
            </Card>
          ) : (
            attendanceHistory.map((record) => (
              <Card key={record.id} className="p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4 text-primary" />
                      <span className="font-medium text-lg">{record.locationName}</span>
                      {record.isAdHoc && <Badge variant="outline">Ad-hoc</Badge>}
                      {record.fingerprintVerified && (
                        <Badge variant="secondary" className="gap-1">
                          <span className="text-xs">🔒</span>
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2 items-center text-sm text-muted-foreground mb-2">
                      <Badge className={getCategoryBadgeColor(record.locationCategory)}>
                        {record.locationCategory}
                      </Badge>
                    </div>
                    <div className="text-sm space-y-1">
                      <p><strong>In:</strong> {new Date(record.punchInTime).toLocaleString()}</p>
                      {record.punchOutTime && (
                        <p><strong>Out:</strong> {new Date(record.punchOutTime).toLocaleString()}</p>
                      )}
                      {record.notes && <p className="mt-2 text-muted-foreground italic">"{record.notes}"</p>}
                    </div>
                    
                    {/* Selfie Thumbnails */}
                    {(record.punchInSelfie || record.punchOutSelfie) && (
                      <div className="flex gap-2 mt-3">
                        {record.punchInSelfie && (
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Punch In</p>
                            <img
                              src={record.punchInSelfie}
                              alt="Punch-in selfie"
                              className="w-16 h-16 rounded border-2 border-primary/20 object-cover"
                            />
                          </div>
                        )}
                        {record.punchOutSelfie && (
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Punch Out</p>
                            <img
                              src={record.punchOutSelfie}
                              alt="Punch-out selfie"
                              className="w-16 h-16 rounded border-2 border-primary/20 object-cover"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <Badge variant={record.status === "completed" ? "secondary" : "default"}>
                    {record.status}
                  </Badge>
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="timesheets" className="space-y-4">
          {timesheetHistory.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No timesheet entries found.</p>
            </Card>
          ) : (
            timesheetHistory.map((entry) => (
              <Card key={entry.id} className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-lg">{entry.date}</span>
                      <Badge className={getCategoryBadgeColor(entry.category)}>
                        {entry.category}
                      </Badge>
                      <Badge variant="outline">{entry.hoursSpent} Hours</Badge>
                    </div>
                    {entry.category !== "own" && (
                      <p className="text-sm font-medium mb-2">{entry.customerVendorName}</p>
                    )}
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{entry.workDescription}</p>
                  </div>
                </div>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}