import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceRecord, DailyTask, VendorCustomer, User } from "@/types/timesheet";
import { BarChart3, Download, Users, Clock, MapPin, FileText, User as UserIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminReports() {
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);
  const [vendorsCustomers, setVendorsCustomers] = useState<VendorCustomer[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    loadData();
    setDefaultDates();
  }, []);

  const setDefaultDates = () => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    setStartDate(firstDay.toISOString().split("T")[0]);
    setEndDate(today.toISOString().split("T")[0]);
  };

  const loadData = () => {
    const attendance = JSON.parse(localStorage.getItem("attendanceRecords") || "[]");
    const tasks = JSON.parse(localStorage.getItem("dailyTasks") || "[]");
    const vendors = JSON.parse(localStorage.getItem("vendorsCustomers") || "[]");
    const userList = JSON.parse(localStorage.getItem("users") || "[]");
    
    setAttendanceRecords(attendance);
    setDailyTasks(tasks);
    setVendorsCustomers(vendors);
    setUsers(userList);
  };

  const filterByDateRange = <T extends { date?: string; punchInTime?: string; createdAt?: string }>(
    items: T[]
  ): T[] => {
    if (!startDate || !endDate) return items;
    
    return items.filter((item) => {
      const itemDate = item.date || item.punchInTime || item.createdAt || "";
      const date = itemDate.split("T")[0];
      return date >= startDate && date <= endDate;
    });
  };

  const getAttendanceSummary = () => {
    const filtered = filterByDateRange(attendanceRecords);
    const total = filtered.length;
    const completed = filtered.filter((r) => r.status === "completed").length;
    const active = filtered.filter((r) => r.status === "active").length;
    
    const byCategory = {
      own: filtered.filter((r) => r.locationCategory === "own").length,
      vendor: filtered.filter((r) => r.locationCategory === "vendor").length,
      customer: filtered.filter((r) => r.locationCategory === "customer").length,
    };

    const adHoc = filtered.filter((r) => r.isAdHoc).length;
    const predefined = total - adHoc;

    return { total, completed, active, byCategory, adHoc, predefined };
  };

  const getTaskSummary = () => {
    const filtered = filterByDateRange(dailyTasks);
    const totalHours = filtered.reduce((sum, task) => sum + task.hoursSpent, 0);
    const totalTasks = filtered.length;

    const byCategory = {
      own: filtered.filter((t) => t.category === "own").reduce((sum, t) => sum + t.hoursSpent, 0),
      vendor: filtered.filter((t) => t.category === "vendor").reduce((sum, t) => sum + t.hoursSpent, 0),
      customer: filtered.filter((t) => t.category === "customer").reduce((sum, t) => sum + t.hoursSpent, 0),
    };

    return { totalHours, totalTasks, byCategory };
  };

  const getResourceWiseReport = () => {
    const filteredAttendance = filterByDateRange(attendanceRecords);
    const filteredTasks = filterByDateRange(dailyTasks);

    return users.map((user) => {
      const userAttendance = filteredAttendance.filter((a) => a.userId === user.id);
      const userTasks = filteredTasks.filter((t) => t.userId === user.id);
      
      const totalHours = userTasks.reduce((sum, task) => sum + task.hoursSpent, 0);
      const attendanceDays = userAttendance.filter((a) => a.status === "completed").length;

      return {
        user,
        attendanceCount: userAttendance.length,
        completedDays: attendanceDays,
        taskCount: userTasks.length,
        totalHours: totalHours,
        byCategory: {
          own: userTasks.filter((t) => t.category === "own").reduce((sum, t) => sum + t.hoursSpent, 0),
          vendor: userTasks.filter((t) => t.category === "vendor").reduce((sum, t) => sum + t.hoursSpent, 0),
          customer: userTasks.filter((t) => t.category === "customer").reduce((sum, t) => sum + t.hoursSpent, 0),
        },
      };
    });
  };

  const exportAttendanceCSV = () => {
    const filtered = filterByDateRange(attendanceRecords);
    const headers = [
      "User",
      "Punch In Time",
      "Punch Out Time",
      "Location",
      "Category",
      "Type",
      "Status",
      "Verified",
    ];
    
    const rows = filtered.map((record) => [
      record.userName,
      new Date(record.punchInTime).toLocaleString(),
      record.punchOutTime ? new Date(record.punchOutTime).toLocaleString() : "N/A",
      record.locationName,
      record.locationCategory,
      record.isAdHoc ? "Ad-hoc" : "Pre-defined",
      record.status,
      record.fingerprintVerified ? "Yes" : "No",
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    downloadCSV(csv, "attendance-report.csv");
  };

  const exportTasksCSV = () => {
    const filtered = filterByDateRange(dailyTasks);
    const headers = ["User", "Date", "Task Title", "Category", "Customer/Vendor", "Hours", "Description"];
    
    const rows = filtered.map((task) => [
      task.userName,
      task.date,
      `"${task.taskTitle.replace(/"/g, '""')}"`,
      task.category,
      task.customerVendorName || "Internal",
      task.hoursSpent.toString(),
      `"${task.taskDescription.replace(/"/g, '""')}"`,
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    downloadCSV(csv, "tasks-report.csv");
  };

  const exportResourceWiseCSV = () => {
    const resourceData = getResourceWiseReport();
    const headers = [
      "User Name",
      "Email",
      "Attendance Count",
      "Completed Days",
      "Total Tasks",
      "Total Hours",
      "Own Hours",
      "Vendor Hours",
      "Customer Hours",
    ];
    
    const rows = resourceData.map((item) => [
      item.user.name,
      item.user.email,
      item.attendanceCount.toString(),
      item.completedDays.toString(),
      item.taskCount.toString(),
      item.totalHours.toFixed(1),
      item.byCategory.own.toFixed(1),
      item.byCategory.vendor.toFixed(1),
      item.byCategory.customer.toFixed(1),
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    downloadCSV(csv, "resource-wise-report.csv");
  };

  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const attendanceSummary = getAttendanceSummary();
  const taskSummary = getTaskSummary();
  const resourceWiseData = getResourceWiseReport();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Admin Reports</h2>
          <p className="text-muted-foreground">
            Comprehensive analytics and reporting
          </p>
        </div>
      </div>

      {/* Date Range Filter */}
      <Card className="p-4">
        <div className="flex items-end gap-4">
          <div className="flex-1 space-y-2">
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex-1 space-y-2">
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <Button variant="outline" onClick={loadData}>
            Refresh Data
          </Button>
        </div>
      </Card>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="resource">Resource-wise</TabsTrigger>
          <TabsTrigger value="attendance">Attendance Details</TabsTrigger>
          <TabsTrigger value="tasks">Task Details</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Attendance Summary */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Attendance Summary
              </h3>
              <Button variant="outline" size="sm" onClick={exportAttendanceCSV} className="gap-2">
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-primary">{attendanceSummary.total}</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Total Records</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-green-600">{attendanceSummary.completed}</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Completed</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-orange-600">{attendanceSummary.active}</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Active</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-blue-600">{attendanceSummary.predefined}</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Pre-defined</div>
              </Card>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-4">
              <Card className="p-3 sm:p-4">
                <Badge className="bg-blue-500 mb-2 text-xs">Own</Badge>
                <div className="text-xl sm:text-2xl font-bold">{attendanceSummary.byCategory.own}</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <Badge className="bg-orange-500 mb-2 text-xs">Vendor</Badge>
                <div className="text-xl sm:text-2xl font-bold">{attendanceSummary.byCategory.vendor}</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <Badge className="bg-green-500 mb-2 text-xs">Customer</Badge>
                <div className="text-xl sm:text-2xl font-bold">{attendanceSummary.byCategory.customer}</div>
              </Card>
            </div>
          </div>

          {/* Task Summary */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 mb-4">
              <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                Daily Tasks Summary
              </h3>
              <Button variant="outline" size="sm" onClick={exportTasksCSV} className="gap-2 w-fit">
                <Download className="w-4 h-4" />
                <span className="text-xs sm:text-sm">Export CSV</span>
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-primary">{taskSummary.totalHours.toFixed(1)}</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Total Hours</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold">{taskSummary.totalTasks}</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Total Tasks</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-blue-600">{taskSummary.byCategory.own.toFixed(1)}h</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Internal Work</div>
              </Card>
              <Card className="p-3 sm:p-4">
                <div className="text-xl sm:text-2xl font-bold text-orange-600">{taskSummary.byCategory.vendor.toFixed(1)}h</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Vendor Work</div>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="resource" className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <UserIcon className="w-5 h-5" />
              Resource-wise Performance
            </h3>
            <Button variant="outline" size="sm" onClick={exportResourceWiseCSV} className="gap-2">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>

          {resourceWiseData.length === 0 ? (
            <Card className="p-8 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No User Data</h3>
              <p className="text-muted-foreground">No users found in the system</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {resourceWiseData.map((item) => (
                <Card key={item.user.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <UserIcon className="w-5 h-5 text-primary" />
                        {item.user.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">{item.user.email}</p>
                      <Badge variant={item.user.isActive ? "default" : "secondary"} className="mt-2">
                        {item.user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-primary">{item.totalHours.toFixed(1)}h</div>
                      <div className="text-sm text-muted-foreground">Total Hours</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xl font-bold">{item.attendanceCount}</div>
                      <div className="text-xs text-muted-foreground">Attendance Records</div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xl font-bold">{item.completedDays}</div>
                      <div className="text-xs text-muted-foreground">Completed Days</div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xl font-bold">{item.taskCount}</div>
                      <div className="text-xs text-muted-foreground">Tasks Submitted</div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                      <div className="text-xl font-bold">{item.totalHours.toFixed(1)}h</div>
                      <div className="text-xs text-muted-foreground">Work Hours</div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t">
                    <h4 className="text-sm font-medium mb-3">Hours by Category</h4>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-blue-500">Own</Badge>
                        <span className="text-sm font-medium">{item.byCategory.own.toFixed(1)}h</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-orange-500">Vendor</Badge>
                        <span className="text-sm font-medium">{item.byCategory.vendor.toFixed(1)}h</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-500">Customer</Badge>
                        <span className="text-sm font-medium">{item.byCategory.customer.toFixed(1)}h</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          {filterByDateRange(attendanceRecords).length === 0 ? (
            <Card className="p-8 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Records Found</h3>
              <p className="text-muted-foreground">No attendance records in selected date range</p>
            </Card>
          ) : (
            filterByDateRange(attendanceRecords).map((record) => (
              <Card key={record.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="w-5 h-5 text-primary" />
                      <h3 className="font-semibold">{record.userName}</h3>
                      <Badge className={record.locationCategory === "own" ? "bg-blue-500" : record.locationCategory === "vendor" ? "bg-orange-500" : "bg-green-500"}>
                        {record.locationCategory}
                      </Badge>
                      <Badge variant={record.status === "completed" ? "default" : "secondary"}>
                        {record.status}
                      </Badge>
                      {record.fingerprintVerified && <Badge variant="outline">🔒 Verified</Badge>}
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p><strong>Location:</strong> {record.locationName} {record.isAdHoc && "(Ad-hoc)"}</p>
                      <p><strong>Punch In:</strong> {new Date(record.punchInTime).toLocaleString()}</p>
                      {record.punchOutTime && (
                        <p><strong>Punch Out:</strong> {new Date(record.punchOutTime).toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          {filterByDateRange(dailyTasks).length === 0 ? (
            <Card className="p-8 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Tasks Found</h3>
              <p className="text-muted-foreground">No tasks recorded in selected date range</p>
            </Card>
          ) : (
            filterByDateRange(dailyTasks).map((task) => (
              <Card key={task.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="w-5 h-5 text-primary" />
                      <h3 className="font-semibold">{task.userName}</h3>
                      <Badge className={task.category === "own" ? "bg-blue-500" : task.category === "vendor" ? "bg-orange-500" : "bg-green-500"}>
                        {task.category}
                      </Badge>
                      <Badge variant="secondary">{task.hoursSpent}h</Badge>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p><strong>Task:</strong> {task.taskTitle}</p>
                      <p><strong>Date:</strong> {task.date}</p>
                      <p><strong>{task.category === "own" ? "Internal" : task.category}:</strong> {task.customerVendorName || "Internal Work"}</p>
                      <p className="text-muted-foreground"><strong>Description:</strong> {task.taskDescription}</p>
                    </div>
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