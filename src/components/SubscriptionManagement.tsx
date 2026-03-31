import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  CreditCard, 
  Calendar, 
  IndianRupee, 
  TrendingUp, 
  CheckCircle2,
  AlertCircle,
  Trash2,
  FolderTree,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Company, Department, User } from "@/types/timesheet";

export function SubscriptionManagement() {
  const { toast } = useToast();
  const [company, setCompany] = useState<Company | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">("monthly");

  // New department form
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptDescription, setNewDeptDescription] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const session = localStorage.getItem("session");
    if (session) {
      const { company: sessionCompany } = JSON.parse(session);
      setCompany(sessionCompany);
      setSelectedPlan(sessionCompany.subscriptionPlan);

      // Load users for stats
      const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
      const companyUsers = allUsers.filter(u => u.companyId === sessionCompany.id);
      setUsers(companyUsers);

      // Load departments for this company
      const allDepartments = JSON.parse(localStorage.getItem("departments") || "[]") as Department[];
      const companyDepartments = allDepartments.filter(d => d.companyId === sessionCompany.id);
      setDepartments(companyDepartments);
    }
  };

  const calculatePrice = (plan: "monthly" | "yearly", users: number) => {
    const basePrice = 199;
    const gstRate = 0.18;
    
    let subtotal = basePrice * users;
    
    if (plan === "yearly") {
      subtotal = subtotal * 12 * 0.9; // 10% discount
    }
    
    const gst = subtotal * gstRate;
    const total = subtotal + gst;
    
    return {
      basePrice: subtotal,
      gst,
      total,
      perUserPerMonth: plan === "yearly" ? (total / 12 / users) : (total / users),
    };
  };

  const pricing = calculatePrice(selectedPlan, users.length);

  const handleSubscribe = () => {
    if (!company) return;

    const updatedCompany: Company = {
      ...company,
      subscriptionPlan: selectedPlan,
      subscriptionStatus: "active",
      subscriptionStartDate: new Date().toISOString(),
      subscriptionEndDate: new Date(
        Date.now() + (selectedPlan === "yearly" ? 365 : 30) * 24 * 60 * 60 * 1000
      ).toISOString(),
      totalAmount: pricing.total,
    };

    // Update company in storage
    const companies = JSON.parse(localStorage.getItem("companies") || "[]") as Company[];
    const index = companies.findIndex(c => c.id === company.id);
    if (index !== -1) {
      companies[index] = updatedCompany;
      localStorage.setItem("companies", JSON.stringify(companies));
    }

    // Update session
    const session = JSON.parse(localStorage.getItem("session") || "{}");
    session.company = updatedCompany;
    localStorage.setItem("session", JSON.stringify(session));

    setCompany(updatedCompany);

    toast({
      title: "Subscription Updated!",
      description: `Successfully subscribed to ${selectedPlan} plan for ${users.length} user(s)`,
    });
  };

  const handleAddDepartment = () => {
    if (!company) return;

    if (newDeptName.trim() === "") {
      toast({
        title: "Department name required",
        description: "Please enter a department name",
        variant: "destructive",
      });
      return;
    }

    const allDepartments = JSON.parse(localStorage.getItem("departments") || "[]") as Department[];
    
    const newDepartment: Department = {
      id: `dept_${Date.now()}`,
      name: newDeptName,
      description: newDeptDescription,
      companyId: company.id,
      createdAt: new Date().toISOString(),
      createdBy: "admin",
    };

    allDepartments.push(newDepartment);
    localStorage.setItem("departments", JSON.stringify(allDepartments));

    setNewDeptName("");
    setNewDeptDescription("");
    loadData();

    toast({
      title: "Department Created",
      description: `${newDepartment.name} has been added`,
    });
  };

  const handleDeleteDepartment = (deptId: string) => {
    if (!confirm("Are you sure? Users in this department will be unassigned.")) {
      return;
    }

    const allDepartments = JSON.parse(localStorage.getItem("departments") || "[]") as Department[];
    const filtered = allDepartments.filter(d => d.id !== deptId);
    localStorage.setItem("departments", JSON.stringify(filtered));

    // Unassign users from this department
    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    allUsers.forEach(u => {
      if (u.departmentId === deptId) {
        u.departmentId = undefined;
      }
    });
    localStorage.setItem("users", JSON.stringify(allUsers));

    loadData();
    toast({
      title: "Department Deleted",
      description: "Department has been removed",
    });
  };

  if (!company) {
    return <div>Loading...</div>;
  }

  const daysRemaining = Math.ceil(
    (new Date(company.subscriptionEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="space-y-6">
      {/* Subscription Status */}
      <Card className="p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">Subscription Status</h2>
            <p className="text-muted-foreground">Manage your billing and departments</p>
          </div>
          <Badge 
            variant={company.subscriptionStatus === "active" ? "default" : "secondary"}
            className="text-sm"
          >
            {company.subscriptionStatus === "active" ? (
              <CheckCircle2 className="w-3 h-3 mr-1" />
            ) : (
              <AlertCircle className="w-3 h-3 mr-1" />
            )}
            {company.subscriptionStatus.toUpperCase()}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-primary/5 rounded-lg p-4">
            <div className="flex items-center gap-2 text-primary mb-2">
              <Users className="w-5 h-5" />
              <span className="text-sm font-medium">Active Users</span>
            </div>
            <p className="text-2xl font-bold">{users.filter(u => u.isActive).length}</p>
          </div>

          <div className="bg-success/5 rounded-lg p-4">
            <div className="flex items-center gap-2 text-success mb-2">
              <Calendar className="w-5 h-5" />
              <span className="text-sm font-medium">Days Remaining</span>
            </div>
            <p className="text-2xl font-bold">{daysRemaining} days</p>
          </div>

          <div className="bg-secondary/5 rounded-lg p-4">
            <div className="flex items-center gap-2 text-secondary-foreground mb-2">
              <FolderTree className="w-5 h-5" />
              <span className="text-sm font-medium">Departments</span>
            </div>
            <p className="text-2xl font-bold">{departments.length}</p>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="pricing" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pricing">Pricing & Plans</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
        </TabsList>

        <TabsContent value="pricing" className="space-y-4">
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4">Choose Your Plan</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => setSelectedPlan("monthly")}
                className={`p-6 rounded-lg border-2 transition-all ${
                  selectedPlan === "monthly"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="text-left">
                  <h4 className="text-lg font-bold mb-2">Monthly</h4>
                  <p className="text-3xl font-bold mb-2">
                    <IndianRupee className="w-6 h-6 inline" />
                    199
                    <span className="text-sm font-normal text-muted-foreground">/user/month</span>
                  </p>
                  <p className="text-sm text-muted-foreground">+ 18% GST</p>
                  <p className="text-sm text-muted-foreground mt-2">Bill monthly, cancel anytime</p>
                </div>
              </button>

              <button
                onClick={() => setSelectedPlan("yearly")}
                className={`p-6 rounded-lg border-2 transition-all relative ${
                  selectedPlan === "yearly"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <Badge className="absolute top-3 right-3 bg-success">Save 10%</Badge>
                <div className="text-left">
                  <h4 className="text-lg font-bold mb-2">Yearly</h4>
                  <p className="text-3xl font-bold mb-2">
                    <IndianRupee className="w-6 h-6 inline" />
                    2,154
                    <span className="text-sm font-normal text-muted-foreground">/user/year</span>
                  </p>
                  <p className="text-sm text-muted-foreground">+ 18% GST</p>
                  <p className="text-sm text-success mt-2 font-medium">
                    <IndianRupee className="w-4 h-4 inline" />
                    179.50/month per user
                  </p>
                </div>
              </button>
            </div>

            <div className="space-y-3 mb-6">
              <Label>Number of Users</Label>
              <Input
                type="number"
                min="1"
                max="1000"
                value={users.length}
                onChange={(e) => {
                  const newCount = Math.max(1, parseInt(e.target.value) || 1);
                  const updatedCompany: Company = {
                    ...company,
                    maxUsers: newCount,
                  };
                  setCompany(updatedCompany);
                }}
                className="text-lg"
              />
            </div>

            <div className="bg-muted rounded-lg p-4 space-y-2 mb-6">
              <div className="flex justify-between text-sm">
                <span>Subtotal ({users.length} user{users.length > 1 ? "s" : ""} × {selectedPlan === "yearly" ? "12 months" : "1 month"})</span>
                <span className="font-medium">
                  <IndianRupee className="w-4 h-4 inline" />
                  {pricing.basePrice.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>GST (18%)</span>
                <span className="font-medium">
                  <IndianRupee className="w-4 h-4 inline" />
                  {pricing.gst.toFixed(2)}
                </span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold">
                <span>Total Amount</span>
                <span className="text-primary text-lg">
                  <IndianRupee className="w-5 h-5 inline" />
                  {pricing.total.toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground pt-2">
                Effective rate: ₹{pricing.perUserPerMonth.toFixed(2)}/user/month
              </p>
            </div>

            <Button 
              onClick={handleSubscribe} 
              className="w-full"
              size="lg"
            >
              <CreditCard className="w-5 h-5 mr-2" />
              {company.subscriptionStatus === "trial" ? "Activate Subscription" : "Update Subscription"}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="departments" className="space-y-4">
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4">Create Department</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Department Name</Label>
                <Input
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g., Sales, Marketing, IT"
                />
              </div>
              <div className="space-y-2">
                <Label>Description (Optional)</Label>
                <Textarea
                  value={newDeptDescription}
                  onChange={(e) => setNewDeptDescription(e.target.value)}
                  placeholder="Brief description of this department..."
                  rows={2}
                />
              </div>
              <Button onClick={handleAddDepartment} className="w-full">
                <FolderTree className="w-4 h-4 mr-2" />
                Create Department
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4">Departments ({departments.length})</h3>
            {departments.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No departments created yet</p>
            ) : (
              <div className="space-y-3">
                {departments.map((dept) => {
                  const deptUsers = users.filter(u => u.departmentId === dept.id);
                  return (
                    <div
                      key={dept.id}
                      className="flex items-start justify-between p-4 rounded-lg border"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <FolderTree className="w-5 h-5 text-primary" />
                          <h4 className="font-medium text-lg">{dept.name}</h4>
                          <Badge variant="secondary">{deptUsers.length} members</Badge>
                        </div>
                        {dept.description && (
                          <p className="text-sm text-muted-foreground mt-1">{dept.description}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                          Created: {new Date(dept.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteDepartment(dept.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}