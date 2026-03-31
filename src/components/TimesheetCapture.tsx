import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DailyTask, VendorCustomer } from "@/types/timesheet";
import { useToast } from "@/hooks/use-toast";
import { FileText, Save, Clock, ListTodo, Plus, Trash2, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function TimesheetCapture() {
  const { toast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [vendorsCustomers, setVendorsCustomers] = useState<VendorCustomer[]>([]);

  // Current task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [category, setCategory] = useState<"own" | "vendor" | "customer">("own");
  const [customerVendorId, setCustomerVendorId] = useState("");
  const [hoursSpent, setHoursSpent] = useState("");

  useEffect(() => {
    loadVendorsCustomers();
    loadTodaysTasks();
  }, [date]);

  const loadVendorsCustomers = () => {
    const stored = localStorage.getItem("vendorsCustomers");
    if (stored) {
      setVendorsCustomers(JSON.parse(stored));
    }
  };

  const loadTodaysTasks = () => {
    const stored = localStorage.getItem("dailyTasks");
    if (stored) {
      const allTasks = JSON.parse(stored) as DailyTask[];
      const todaysTasks = allTasks.filter(t => t.date === date);
      setTasks(todaysTasks);
    }
  };

  const getFilteredList = () => {
    if (category === "own") return [];
    return vendorsCustomers.filter((vc) => vc.type === category);
  };

  const handleAddTask = () => {
    if (!taskTitle.trim() || !taskDescription.trim() || !hoursSpent) {
      toast({
        title: "Missing Fields",
        description: "Please fill in task title, description, and hours",
        variant: "destructive",
      });
      return;
    }

    const hours = parseFloat(hoursSpent);
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      toast({
        title: "Invalid Hours",
        description: "Please enter valid hours (0-24)",
        variant: "destructive",
      });
      return;
    }

    if (category !== "own" && !customerVendorId) {
      toast({
        title: "Missing Selection",
        description: "Please select vendor/customer",
        variant: "destructive",
      });
      return;
    }

    const selectedVendorCustomer = vendorsCustomers.find((vc) => vc.id === customerVendorId);

    const newTask: DailyTask = {
      id: `task_${Date.now()}`,
      userId: "user123",
      userName: "Current User",
      date,
      taskTitle,
      taskDescription,
      category,
      customerVendorName: category === "own" ? undefined : selectedVendorCustomer?.name,
      customerId: category === "own" ? undefined : customerVendorId,
      hoursSpent: hours,
      status: "completed",
      priority: "medium",
      createdAt: new Date().toISOString(),
    };

    const allTasks = JSON.parse(localStorage.getItem("dailyTasks") || "[]") as DailyTask[];
    allTasks.push(newTask);
    localStorage.setItem("dailyTasks", JSON.stringify(allTasks));

    toast({
      title: "Task Added",
      description: "Your daily task has been recorded",
    });

    // Reset form
    setTaskTitle("");
    setTaskDescription("");
    setCategory("own");
    setCustomerVendorId("");
    setHoursSpent("");
    loadTodaysTasks();
  };

  const handleDeleteTask = (taskId: string) => {
    const allTasks = JSON.parse(localStorage.getItem("dailyTasks") || "[]") as DailyTask[];
    const filtered = allTasks.filter(t => t.id !== taskId);
    localStorage.setItem("dailyTasks", JSON.stringify(filtered));
    loadTodaysTasks();
    toast({
      title: "Task Deleted",
      description: "Task has been removed",
    });
  };

  const getTotalHours = () => {
    return tasks.reduce((sum, task) => sum + task.hoursSpent, 0);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-destructive text-destructive-foreground";
      case "medium": return "bg-primary text-primary-foreground";
      case "low": return "bg-secondary text-secondary-foreground";
      default: return "bg-secondary";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-success text-success-foreground";
      case "in-progress": return "bg-primary text-primary-foreground";
      case "pending": return "bg-muted text-muted-foreground";
      default: return "bg-secondary";
    }
  };

  return (
    <div className="space-y-6">
      {/* Add New Task */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <FileText className="w-6 h-6 text-primary" />
          <h2 className="text-xl font-bold">Daily Task Capture</h2>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date*</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hours">Hours Spent*</Label>
              <Input
                id="hours"
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                placeholder="e.g. 4.5"
                value={hoursSpent}
                onChange={(e) => setHoursSpent(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="taskTitle">Task Title*</Label>
            <Input
              id="taskTitle"
              placeholder="e.g., Client meeting, Code review, Report preparation"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="taskDescription">Task Description*</Label>
            <Textarea
              id="taskDescription"
              placeholder="Describe what you worked on in detail..."
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Category*</Label>
            <Select value={category} onValueChange={(v: "own" | "vendor" | "customer") => {
              setCategory(v);
              setCustomerVendorId("");
            }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="own">Internal Work</SelectItem>
                <SelectItem value="vendor">Vendor</SelectItem>
                <SelectItem value="customer">Customer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {category !== "own" && (
            <div className="space-y-2">
              <Label htmlFor="customerVendor">
                {category === "vendor" ? "Vendor" : "Customer"} Name*
              </Label>
              {getFilteredList().length > 0 ? (
                <Select value={customerVendorId} onValueChange={setCustomerVendorId}>
                  <SelectTrigger>
                    <SelectValue placeholder={`Select ${category}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {getFilteredList().map((vc) => (
                      <SelectItem key={vc.id} value={vc.id}>
                        {vc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                  No {category}s added yet. Ask admin to add {category}s.
                </div>
              )}
            </div>
          )}

          <Button onClick={handleAddTask} className="w-full gap-2 mt-2">
            <Plus className="w-4 h-4" />
            Add Task to Today
          </Button>
        </div>
      </Card>

      {/* Today's Tasks Summary */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ListTodo className="w-6 h-6 text-primary" />
            <h3 className="text-xl font-bold">Today's Tasks</h3>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            <span className="text-lg font-bold">{getTotalHours().toFixed(1)} hrs</span>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <ListTodo className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No tasks recorded for {new Date(date).toLocaleDateString()}</p>
            <p className="text-sm mt-1">Add your first task above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="border rounded-lg p-4 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <h4 className="font-medium text-lg">{task.taskTitle}</h4>
                      <Badge variant="outline">
                        {task.category === "own" ? "Internal" : task.customerVendorName}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{task.taskDescription}</p>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {task.hoursSpent} hrs
                      </span>
                      <span className="text-muted-foreground">
                        {new Date(task.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteTask(task.id)}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}