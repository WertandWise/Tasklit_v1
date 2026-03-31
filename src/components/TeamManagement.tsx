import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Users, 
  UserPlus,
  UserMinus,
  Trash2,
  Building,
  Link as LinkIcon,
  Copy,
  Mail,
  Plus,
  AlertCircle,
  Key,
  User as UserIcon
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { User, Company, Department, InviteLink } from "@/types/timesheet";

export function TeamManagement() {
  const { toast } = useToast();
  const [company, setCompany] = useState<Company | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [inviteLinks, setInviteLinks] = useState<InviteLink[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Email invitation form
  const [emailUserName, setEmailUserName] = useState("");
  const [emailUserEmail, setEmailUserEmail] = useState("");
  const [emailUserDepartment, setEmailUserDepartment] = useState("");

  // Manual link generation form
  const [manualUserName, setManualUserName] = useState("");
  const [manualUsername, setManualUsername] = useState("");
  const [manualPassword, setManualPassword] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualDepartment, setManualDepartment] = useState("");

  // New department dialog
  const [isAddDeptDialogOpen, setIsAddDeptDialogOpen] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptDescription, setNewDeptDescription] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const session = localStorage.getItem("session");
    if (session) {
      const { company: sessionCompany, user: sessionUser } = JSON.parse(session);
      setCompany(sessionCompany);
      setCurrentUser(sessionUser);

      // Load all users for this company
      const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
      const companyUsers = allUsers.filter(u => u.companyId === sessionCompany.id);
      setUsers(companyUsers);

      // Load departments for this company
      const allDepartments = JSON.parse(localStorage.getItem("departments") || "[]") as Department[];
      const companyDepartments = allDepartments.filter(d => d.companyId === sessionCompany.id);
      setDepartments(companyDepartments);

      // Load invite links for this company
      const allInvites = JSON.parse(localStorage.getItem("inviteLinks") || "[]") as InviteLink[];
      const companyInvites = allInvites.filter(i => i.companyId === sessionCompany.id);
      setInviteLinks(companyInvites);
    }
  };

  const generateGeneralInviteLink = () => {
    if (!company) return;

    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    const newInvite: InviteLink = {
      id: `invite_${Date.now()}`,
      companyId: company.id,
      companyName: company.name,
      token,
      createdBy: company.adminEmail,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      isActive: true,
      usedBy: [],
    };

    const allInvites = JSON.parse(localStorage.getItem("inviteLinks") || "[]") as InviteLink[];
    allInvites.push(newInvite);
    localStorage.setItem("inviteLinks", JSON.stringify(allInvites));

    loadData();

    const inviteUrl = `${window.location.origin}/login?invite=${token}`;
    navigator.clipboard.writeText(inviteUrl);

    toast({
      title: "Invite Link Generated",
      description: "Link copied to clipboard! Share it with your team members.",
      duration: 5000,
    });
  };

  const copyInviteLink = (token: string) => {
    const inviteUrl = `${window.location.origin}/login?invite=${token}`;
    navigator.clipboard.writeText(inviteUrl);
    toast({
      title: "Link Copied",
      description: "Invite link copied to clipboard",
    });
  };

  const deactivateInvite = (inviteId: string) => {
    const allInvites = JSON.parse(localStorage.getItem("inviteLinks") || "[]") as InviteLink[];
    const inviteIndex = allInvites.findIndex(i => i.id === inviteId);
    
    if (inviteIndex !== -1) {
      allInvites[inviteIndex].isActive = false;
      localStorage.setItem("inviteLinks", JSON.stringify(allInvites));
      loadData();

      toast({
        title: "Invite Deactivated",
        description: "This invite link is no longer active",
      });
    }
  };

  const handleEmailInvitation = async () => {
    if (!company) return;

    if (emailUserName.trim() === "" || emailUserEmail.trim() === "") {
      toast({
        title: "Invalid Input",
        description: "Please provide name and email",
        variant: "destructive",
      });
      return;
    }

    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    
    // Check if email already exists
    if (allUsers.find(u => u.email === emailUserEmail)) {
      toast({
        title: "Email already exists",
        description: "This email is already registered in the system",
        variant: "destructive",
      });
      return;
    }

    // Create email-locked invitation token
    const inviteToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const inviteUrl = `${window.location.origin}/login?invite=${inviteToken}`;

    // Store pending invitation with email lock
    const pendingInvite = {
      token: inviteToken,
      email: emailUserEmail,
      name: emailUserName,
      companyId: company.id,
      companyName: company.name,
      departmentId: emailUserDepartment && emailUserDepartment !== "none" ? emailUserDepartment : undefined,
      sentAt: new Date().toISOString(),
      status: "pending",
    };

    const pendingInvites = JSON.parse(localStorage.getItem("pendingUserInvites") || "[]");
    pendingInvites.push(pendingInvite);
    localStorage.setItem("pendingUserInvites", JSON.stringify(pendingInvites));

    // Get current user session for admin name
    const session = localStorage.getItem("session");
    const adminName = session ? JSON.parse(session).user.name : "Admin";

    // Try to send email via API
    try {
      const response = await fetch("/api/hello", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: emailUserEmail,
          name: emailUserName,
          companyName: company.name,
          inviteUrl: inviteUrl,
          adminName: adminName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Email sent successfully
        toast({
          title: "✅ Email Invitation Sent!",
          description: `Invitation email sent to ${emailUserEmail}. They will receive an email with the join link.`,
          duration: 5000,
        });
      } else {
        // Email service not configured or failed - copy link to clipboard
        navigator.clipboard.writeText(inviteUrl);
        
        toast({
          title: "📋 Invitation Link Copied",
          description: data.message || "Email service not configured. Link copied to clipboard - share it manually.",
          duration: 7000,
        });

        // Show the invitation link to admin
        alert(`Team Member Invitation\n\n⚠️ Email service not configured\n\nShare this link with ${emailUserName} (${emailUserEmail}):\n\n${inviteUrl}\n\n✓ Link has been copied to clipboard\n\n🔒 SECURITY: This link is locked to ${emailUserEmail} and cannot be used by anyone else.`);
      }
    } catch (error) {
      // API call failed - fallback to clipboard copy
      navigator.clipboard.writeText(inviteUrl);
      
      toast({
        title: "📋 Link Copied to Clipboard",
        description: "Unable to send email automatically. Share the copied link with the team member.",
        duration: 7000,
      });

      alert(`Team Member Invitation\n\n⚠️ Unable to send email automatically\n\nShare this link with ${emailUserName} (${emailUserEmail}):\n\n${inviteUrl}\n\n✓ Link has been copied to clipboard\n\n🔒 SECURITY: This link is locked to ${emailUserEmail} and cannot be used by anyone else.`);
    }

    setEmailUserName("");
    setEmailUserEmail("");
    setEmailUserDepartment("none");
    loadData();
  };

  const handleManualLinkGeneration = () => {
    if (!company) return;

    if (manualUserName.trim() === "" || manualUsername.trim() === "" || manualPassword.trim() === "") {
      toast({
        title: "Invalid Input",
        description: "Please provide name, username, and password",
        variant: "destructive",
      });
      return;
    }

    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    
    // Check if username already exists
    if (allUsers.find(u => u.username === manualUsername)) {
      toast({
        title: "Username already exists",
        description: "Please choose a different username",
        variant: "destructive",
      });
      return;
    }

    // Check if email exists (if provided)
    if (manualEmail && allUsers.find(u => u.email === manualEmail)) {
      toast({
        title: "Email already exists",
        description: "This email is already registered in the system",
        variant: "destructive",
      });
      return;
    }

    // Create user immediately with admin-provided credentials
    const newUser: User = {
      id: `user_${Date.now()}`,
      name: manualUserName,
      username: manualUsername,
      password: manualPassword, // In production, this should be hashed
      email: manualEmail || undefined,
      role: "user",
      companyId: company.id,
      departmentId: manualDepartment && manualDepartment !== "none" ? manualDepartment : undefined,
      createdAt: new Date().toISOString(),
      isActive: true,
    };

    allUsers.push(newUser);
    localStorage.setItem("users", JSON.stringify(allUsers));

    // Generate shareable link with credentials
    const credentialsInfo = `Username: ${manualUsername}\nPassword: ${manualPassword}`;
    navigator.clipboard.writeText(credentialsInfo);

    toast({
      title: "✅ User Created Successfully!",
      description: "Login credentials copied to clipboard. Share with the user.",
      duration: 5000,
    });

    // Show credentials to admin
    alert(`User Account Created\n\n👤 Share these credentials with ${manualUserName}:\n\n${credentialsInfo}\n\n✓ Credentials copied to clipboard\n\n📧 ${manualEmail ? `Email: ${manualEmail} (for future notifications)` : "No email provided"}`);

    setManualUserName("");
    setManualUsername("");
    setManualPassword("");
    setManualEmail("");
    setManualDepartment("none");
    loadData();
  };

  const handleToggleUserStatus = (userId: string) => {
    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const userIndex = allUsers.findIndex(u => u.id === userId);
    
    if (userIndex !== -1) {
      allUsers[userIndex].isActive = !allUsers[userIndex].isActive;
      localStorage.setItem("users", JSON.stringify(allUsers));
      loadData();

      toast({
        title: allUsers[userIndex].isActive ? "User Activated" : "User Deactivated",
        description: `${allUsers[userIndex].name} status updated`,
      });
    }
  };

  const handleUpdateUserDepartment = (userId: string, deptId: string) => {
    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const userIndex = allUsers.findIndex(u => u.id === userId);
    
    if (userIndex !== -1) {
      allUsers[userIndex].departmentId = deptId && deptId !== "none" ? deptId : undefined;
      localStorage.setItem("users", JSON.stringify(allUsers));
      loadData();

      toast({
        title: "Department Updated",
        description: "User department has been changed",
      });
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }

    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const filteredUsers = allUsers.filter(u => u.id !== userId);
    localStorage.setItem("users", JSON.stringify(filteredUsers));

    loadData();

    toast({
      title: "User Deleted",
      description: "User has been removed from your company",
    });
  };

  const handleToggleAdminRole = (userId: string) => {
    if (!currentUser || currentUser.role !== "admin") {
      toast({
        title: "Permission Denied",
        description: "Only admins can change user roles",
        variant: "destructive",
      });
      return;
    }

    const allUsers = JSON.parse(localStorage.getItem("users") || "[]") as User[];
    const userIndex = allUsers.findIndex(u => u.id === userId);
    
    if (userIndex !== -1) {
      const user = allUsers[userIndex];
      const newRole = user.role === "admin" ? "user" : "admin";
      
      // Prevent removing last admin
      const adminCount = allUsers.filter(u => u.companyId === company?.id && u.role === "admin" && u.isActive).length;
      if (user.role === "admin" && adminCount <= 1) {
        toast({
          title: "Cannot Demote",
          description: "At least one admin is required. Promote another user to admin first.",
          variant: "destructive",
        });
        return;
      }

      allUsers[userIndex].role = newRole;
      localStorage.setItem("users", JSON.stringify(allUsers));

      // Update session if current user's role changed
      if (userId === currentUser.id) {
        const session = JSON.parse(localStorage.getItem("session") || "{}");
        session.user.role = newRole;
        localStorage.setItem("session", JSON.stringify(session));
      }

      loadData();

      toast({
        title: newRole === "admin" ? "Admin Rights Granted" : "Admin Rights Removed",
        description: `${user.name} is now a ${newRole}`,
      });
    }
  };

  const handleQuickAddDepartment = () => {
    if (!company) return;

    if (newDeptName.trim() === "") {
      toast({
        title: "Invalid Input",
        description: "Please enter a department name",
        variant: "destructive",
      });
      return;
    }

    const newDept: Department = {
      id: `dept_${Date.now()}`,
      name: newDeptName,
      description: newDeptDescription,
      companyId: company.id,
      createdAt: new Date().toISOString(),
      createdBy: company.adminEmail,
    };

    const allDepartments = JSON.parse(localStorage.getItem("departments") || "[]") as Department[];
    allDepartments.push(newDept);
    localStorage.setItem("departments", JSON.stringify(allDepartments));

    setEmailUserDepartment(newDept.id);
    setManualDepartment(newDept.id);
    
    setNewDeptName("");
    setNewDeptDescription("");
    setIsAddDeptDialogOpen(false);
    loadData();

    toast({
      title: "Department Created",
      description: `${newDept.name} has been added`,
    });
  };

  const getDepartmentName = (deptId?: string) => {
    if (!deptId) return "No Department";
    const dept = departments.find(d => d.id === deptId);
    return dept?.name || "Unknown";
  };

  if (!company) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Team Overview */}
      <Card className="p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">Team Management</h2>
            <p className="text-muted-foreground">Add team members via email invitation or manual link generation</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Active Members</p>
            <p className="text-3xl font-bold text-primary">{users.filter(u => u.isActive).length}</p>
          </div>
        </div>
      </Card>

      {/* Add Team Members - Two Methods */}
      <Card className="p-6">
        <h3 className="text-xl font-bold mb-4">Add New Team Member</h3>
        
        <Tabs defaultValue="email" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="email" className="gap-2">
              <Mail className="w-4 h-4" />
              Send Email Invitation
            </TabsTrigger>
            <TabsTrigger value="manual" className="gap-2">
              <Key className="w-4 h-4" />
              Generate Link to Share
            </TabsTrigger>
          </TabsList>

          {/* Email Invitation Tab */}
          <TabsContent value="email" className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">🔒 Email-Locked Security</p>
                  <p>User receives invitation email, clicks link, and creates their own password. Link is locked to their email address.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Full Name*</Label>
                <Input
                  value={emailUserName}
                  onChange={(e) => setEmailUserName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Email Address*</Label>
                <Input
                  type="email"
                  value={emailUserEmail}
                  onChange={(e) => setEmailUserEmail(e.target.value)}
                  placeholder="john@company.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Department (Optional)</Label>
                <div className="flex gap-2">
                  <Select value={emailUserDepartment || "none"} onValueChange={setEmailUserDepartment}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Department</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Dialog open={isAddDeptDialogOpen} onOpenChange={setIsAddDeptDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="icon" type="button" title="Add new department">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Create New Department</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="quick-dept-name">Department Name*</Label>
                          <Input
                            id="quick-dept-name"
                            value={newDeptName}
                            onChange={(e) => setNewDeptName(e.target.value)}
                            placeholder="e.g., Sales, Engineering, HR"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="quick-dept-description">Description (Optional)</Label>
                          <Input
                            id="quick-dept-description"
                            value={newDeptDescription}
                            onChange={(e) => setNewDeptDescription(e.target.value)}
                            placeholder="Brief description"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleQuickAddDepartment} className="flex-1">
                            Create Department
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setNewDeptName("");
                              setNewDeptDescription("");
                              setIsAddDeptDialogOpen(false);
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </div>
            
            <Button onClick={handleEmailInvitation} className="w-full gap-2">
              <Mail className="w-4 h-4" />
              Send Email Invitation
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              User will receive an email with invitation link to create their account
            </p>
          </TabsContent>

          {/* Manual Link Generation Tab */}
          <TabsContent value="manual" className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <div className="flex items-start gap-2">
                <Key className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-green-800">
                  <p className="font-medium mb-1">🔑 Admin-Controlled Credentials</p>
                  <p>You create username and password for the user. Share the credentials via any communication method.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name*</Label>
                <Input
                  value={manualUserName}
                  onChange={(e) => setManualUserName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Username*</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={manualUsername}
                    onChange={(e) => setManualUsername(e.target.value)}
                    placeholder="johndoe"
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-muted-foreground">User will login with this username</p>
              </div>
              <div className="space-y-2">
                <Label>Password*</Label>
                <div className="relative">
                  <Key className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    value={manualPassword}
                    onChange={(e) => setManualPassword(e.target.value)}
                    placeholder="Create password"
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Set a secure password for the user</p>
              </div>
              <div className="space-y-2">
                <Label>Email (Optional)</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="email"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="john@company.com"
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-muted-foreground">For future email notifications</p>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Department (Optional)</Label>
                <Select value={manualDepartment || "none"} onValueChange={setManualDepartment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Department</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Button onClick={handleManualLinkGeneration} className="w-full gap-2">
              <Key className="w-4 h-4" />
              Create User & Generate Credentials
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              User credentials will be copied to clipboard for you to share
            </p>
          </TabsContent>
        </Tabs>
      </Card>

      {/* General Invite Links Section */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold mb-1">General Team Invitation Links</h3>
            <p className="text-sm text-muted-foreground">Generate shareable links for new team members to join (they create their own credentials)</p>
          </div>
          <Button onClick={generateGeneralInviteLink} className="gap-2">
            <LinkIcon className="w-4 h-4" />
            Generate Invite Link
          </Button>
        </div>

        {inviteLinks.filter(i => i.isActive).length > 0 ? (
          <div className="space-y-2 mt-4">
            <Label className="text-sm font-medium">Active Invite Links</Label>
            {inviteLinks
              .filter(i => i.isActive)
              .map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between p-4 bg-muted rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <LinkIcon className="w-4 h-4 text-primary" />
                      <p className="text-sm font-medium">
                        Expires: {new Date(invite.expiresAt).toLocaleDateString()}
                      </p>
                      <Badge variant="secondary">
                        {invite.usedBy?.length || 0} joined
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Created: {new Date(invite.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyInviteLink(invite.token)}
                      className="gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      Copy Link
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deactivateInvite(invite.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground bg-muted rounded-lg mt-4">
            <LinkIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No active invite links</p>
            <p className="text-sm mt-1">Generate a link to invite team members</p>
          </div>
        )}
      </Card>

      {/* Team Members List */}
      <Card className="p-6">
        <h3 className="text-xl font-bold mb-4">Team Members ({users.length})</h3>
        {users.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No team members yet</p>
            <p className="text-sm mt-1">Add your first team member above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 rounded-lg border hover:border-primary/50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <h4 className="font-medium text-lg">{user.name}</h4>
                    {user.username && (
                      <Badge variant="outline" className="gap-1">
                        <UserIcon className="w-3 h-3" />
                        {user.username}
                      </Badge>
                    )}
                    <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                      {user.role}
                    </Badge>
                    <Badge variant={user.isActive ? "default" : "secondary"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Building className="w-3 h-3" />
                      {getDepartmentName(user.departmentId)}
                    </Badge>
                  </div>
                  {user.email && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="w-3 h-3" />
                      {user.email}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 items-center">
                  <Select
                    value={user.departmentId || "none"}
                    onValueChange={(val) => handleUpdateUserDepartment(user.id, val)}
                  >
                    <SelectTrigger className="w-[140px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Department</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {currentUser?.role === "admin" && (
                    <Button
                      variant={user.role === "admin" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleToggleAdminRole(user.id)}
                      title={user.role === "admin" ? "Remove admin rights" : "Grant admin rights"}
                    >
                      {user.role === "admin" ? "Admin" : "Make Admin"}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleUserStatus(user.id)}
                  >
                    {user.isActive ? <UserMinus className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  </Button>
                  {user.role !== "admin" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteUser(user.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}