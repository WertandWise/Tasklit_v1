import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { SEO } from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Lock, Mail, User, Building2, CheckCircle2, ArrowLeft, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { User as UserType, Company, AuthSession } from "@/types/timesheet";

interface PendingInvite {
  token: string;
  email: string;
  name: string;
  companyId: string;
  companyName: string;
  departmentId?: string;
  sentAt: string;
  status: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Login State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup State (Invitation-based only)
  const [inviteToken, setInviteToken] = useState("");
  const [inviteData, setInviteData] = useState<PendingInvite | null>(null);
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");

  // Admin Signup State
  const [isAdminSignup, setIsAdminSignup] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminCompany, setAdminCompany] = useState("");

  // Forgot Password State
  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    // Check for invite token in URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("invite");
    
    if (token) {
      handleInviteLink(token);
    }
  }, []);

  const handleInviteLink = (token: string) => {
    const pendingInvites = JSON.parse(localStorage.getItem("pendingUserInvites") || "[]") as PendingInvite[];
    const invite = pendingInvites.find(i => i.token === token && i.status === "pending");

    if (!invite) {
      toast({
        title: "Invalid Invitation",
        description: "This invitation link is invalid or has already been used",
        variant: "destructive",
      });
      return;
    }

    // Check if user already exists
    const users = JSON.parse(localStorage.getItem("users") || "[]") as UserType[];
    if (users.find(u => u.email === invite.email)) {
      toast({
        title: "Account Exists",
        description: "An account with this email already exists. Please login instead.",
        variant: "destructive",
      });
      return;
    }

    setInviteToken(token);
    setInviteData(invite);
    
    toast({
      title: "Invitation Accepted",
      description: `You've been invited to join ${invite.companyName}. Please create your password to continue.`,
    });
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      const users = JSON.parse(localStorage.getItem("users") || "[]") as UserType[];
      const companies = JSON.parse(localStorage.getItem("companies") || "[]") as Company[];

      console.log("=== LOGIN DEBUG START ===");
      console.log("Total users in system:", users.length);
      console.log("All users:", users);
      console.log("Login attempt:");
      console.log("  Input email/username:", loginEmail);
      console.log("  Input password:", loginPassword);

      // Try to find user by email OR username
      let foundUser = null;
      for (const u of users) {
        const emailMatch = u.email && u.email.toLowerCase() === loginEmail.toLowerCase();
        const usernameMatch = u.username && u.username.toLowerCase() === loginEmail.toLowerCase();
        
        console.log(`Checking user: ${u.name}`);
        console.log("  - Email:", u.email, "Match:", emailMatch);
        console.log("  - Username:", u.username, "Match:", usernameMatch);
        console.log("  - Password stored:", u.password);
        console.log("  - Role:", u.role);
        console.log("  - Active:", u.isActive);
        
        if ((emailMatch || usernameMatch) && u.isActive) {
          foundUser = u;
          console.log("✅ USER FOUND:", u.name);
          break;
        }
      }

      if (!foundUser) {
        console.log("❌ NO USER FOUND");
        toast({
          title: "Login Failed",
          description: "Invalid email/username or password",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      console.log("Password check:");
      console.log("  - Stored password:", foundUser.password);
      console.log("  - Entered password:", loginPassword);
      console.log("  - Match:", foundUser.password === loginPassword);

      // Check password - MUST have password field
      if (!foundUser.password) {
        console.log("❌ NO PASSWORD FIELD");
        toast({
          title: "Login Failed",
          description: "Account setup incomplete. Please contact admin.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Validate password
      if (foundUser.password !== loginPassword) {
        console.log("❌ PASSWORD MISMATCH");
        toast({
          title: "Login Failed",
          description: "Invalid password",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const company = companies.find(c => c.id === foundUser.companyId);

      if (!company) {
        console.log("❌ COMPANY NOT FOUND");
        toast({
          title: "Error",
          description: "Company not found",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      console.log("Company found:", company.name);

      // Check subscription status
      if (company.subscriptionStatus === "expired") {
        console.log("❌ SUBSCRIPTION EXPIRED");
        toast({
          title: "Subscription Expired",
          description: "Please contact your admin to renew subscription",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Create session
      const session: AuthSession = {
        user: foundUser,
        company,
        token: `token_${Date.now()}`,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };

      localStorage.setItem("session", JSON.stringify(session));

      console.log("✅ LOGIN SUCCESSFUL");
      console.log("=== LOGIN DEBUG END ===");

      toast({
        title: "Welcome back!",
        description: `Logged in as ${foundUser.name}`,
      });

      router.push("/");
      setIsLoading(false);
    }, 1000);
  };

  const handleInvitationSignup = (e: React.FormEvent) => {
    e.preventDefault();

    if (!inviteData) {
      toast({
        title: "Invalid Invitation",
        description: "No valid invitation found",
        variant: "destructive",
      });
      return;
    }

    if (signupPassword !== signupConfirmPassword) {
      toast({
        title: "Passwords Don't Match",
        description: "Please ensure both passwords are identical",
        variant: "destructive",
      });
      return;
    }

    if (signupPassword.length < 6) {
      toast({
        title: "Password Too Short",
        description: "Password must be at least 6 characters",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const users = JSON.parse(localStorage.getItem("users") || "[]") as UserType[];
      const companies = JSON.parse(localStorage.getItem("companies") || "[]") as Company[];

      // Double-check email doesn't exist
      if (users.find(u => u.email === inviteData.email)) {
        toast({
          title: "Account Already Exists",
          description: "An account with this email already exists",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Find company
      const company = companies.find(c => c.id === inviteData.companyId);
      if (!company) {
        toast({
          title: "Error",
          description: "Company not found",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Create user with password
      const newUser: UserType = {
        id: `user_${Date.now()}`,
        name: inviteData.name,
        email: inviteData.email,
        password: signupPassword, // Store password for login
        role: "user",
        companyId: inviteData.companyId,
        departmentId: inviteData.departmentId,
        createdAt: new Date().toISOString(),
        isActive: true,
      };

      users.push(newUser);
      localStorage.setItem("users", JSON.stringify(users));

      // Mark invitation as used
      const pendingInvites = JSON.parse(localStorage.getItem("pendingUserInvites") || "[]") as PendingInvite[];
      const inviteIndex = pendingInvites.findIndex(i => i.token === inviteToken);
      if (inviteIndex !== -1) {
        pendingInvites[inviteIndex].status = "accepted";
        localStorage.setItem("pendingUserInvites", JSON.stringify(pendingInvites));
      }

      // Auto-login
      const session: AuthSession = {
        user: newUser,
        company,
        token: `token_${Date.now()}`,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };

      localStorage.setItem("session", JSON.stringify(session));

      toast({
        title: "Account Created!",
        description: `Welcome to ${company.name}!`,
      });

      router.push("/");
      setIsLoading(false);
    }, 1000);
  };

  const handleAdminSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      const users = JSON.parse(localStorage.getItem("users") || "[]") as UserType[];
      const companies = JSON.parse(localStorage.getItem("companies") || "[]") as Company[];

      console.log("=== ADMIN SIGNUP DEBUG START ===");
      console.log("Form values:");
      console.log("  Name:", adminName);
      console.log("  Email:", adminEmail);
      console.log("  Password:", adminPassword);
      console.log("  Password length:", adminPassword.length);
      console.log("  Company:", adminCompany);

      // Check if email already exists
      if (users.find(u => u.email === adminEmail)) {
        console.log("❌ EMAIL ALREADY EXISTS");
        toast({
          title: "Email Already Exists",
          description: "Please use a different email address",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (!adminCompany.trim()) {
        console.log("❌ COMPANY NAME REQUIRED");
        toast({
          title: "Company Name Required",
          description: "Please enter your company name",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (adminPassword.length < 6) {
        console.log("❌ PASSWORD TOO SHORT");
        toast({
          title: "Password Too Short",
          description: "Password must be at least 6 characters",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      console.log("✅ Validation passed, creating company...");

      // Create company
      const newCompany: Company = {
        id: `company_${Date.now()}`,
        name: adminCompany,
        adminEmail: adminEmail,
        subscriptionPlan: "monthly",
        subscriptionStatus: "trial",
        userCount: 1,
        maxUsers: 1,
        subscriptionStartDate: new Date().toISOString(),
        subscriptionEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        totalAmount: 0,
        createdAt: new Date().toISOString(),
      };
      companies.push(newCompany);
      localStorage.setItem("companies", JSON.stringify(companies));
      console.log("✅ Company created:", newCompany);

      // Create admin user WITH PASSWORD
      const newUser: UserType = {
        id: `user_${Date.now()}`,
        name: adminName,
        email: adminEmail,
        password: adminPassword, // CRITICAL: Store password for login
        role: "admin",
        companyId: newCompany.id,
        createdAt: new Date().toISOString(),
        isActive: true,
      };

      console.log("Creating admin user:", newUser);
      console.log("Password being saved:", newUser.password);

      users.push(newUser);
      localStorage.setItem("users", JSON.stringify(users));

      // Verify it was saved
      const savedUsers = JSON.parse(localStorage.getItem("users") || "[]");
      const savedUser = savedUsers.find((u: UserType) => u.id === newUser.id);
      console.log("✅ User saved to localStorage");
      console.log("Saved user data:", savedUser);
      console.log("Saved password:", savedUser?.password);

      // Auto-login
      const session: AuthSession = {
        user: newUser,
        company: newCompany,
        token: `token_${Date.now()}`,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };

      localStorage.setItem("session", JSON.stringify(session));
      console.log("✅ Session created");
      console.log("=== ADMIN SIGNUP DEBUG END ===");

      toast({
        title: "Company Created!",
        description: "Welcome! You have 14 days free trial",
      });

      router.push("/");
      setIsLoading(false);
    }, 1000);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords Don't Match",
        description: "Please ensure both passwords are identical",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Password Too Short",
        description: "Password must be at least 6 characters",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const users = JSON.parse(localStorage.getItem("users") || "[]") as UserType[];
      const userIndex = users.findIndex(u => u.email === forgotEmail);

      if (userIndex === -1) {
        toast({
          title: "Email Not Found",
          description: "No account found with this email address",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Update password
      users[userIndex].password = newPassword;
      localStorage.setItem("users", JSON.stringify(users));

      toast({
        title: "Password Reset Successful",
        description: "Your password has been updated. Please login with your new password.",
      });

      // Reset form and go back to login
      setShowForgotPassword(false);
      setForgotEmail("");
      setNewPassword("");
      setConfirmPassword("");
      setIsLoading(false);
    }, 1000);
  };

  if (showForgotPassword) {
    return (
      <>
        <SEO 
          title="Forgot Password - W&W Tracklit"
          description="Reset your password"
        />
        
        <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <Card className="p-6">
              <Button
                variant="ghost"
                className="mb-4"
                onClick={() => {
                  setShowForgotPassword(false);
                  setForgotEmail("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Login
              </Button>

              <h2 className="text-2xl font-bold mb-2">Reset Password</h2>
              <p className="text-sm text-muted-foreground mb-6">
                Enter your email and new password to reset
              </p>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="forgot-email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="forgot-email"
                      type="email"
                      placeholder="your@email.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="new-password"
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Minimum 6 characters</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Resetting Password..." : "Reset Password"}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO 
        title="Login - W&W Tracklit"
        description="Login to your geo-tagging attendance and task tracking system"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
              <MapPin className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">W&W Tracklit</h1>
            <p className="text-muted-foreground">Attendance & Task Tracking System</p>
          </div>

          {inviteData && (
            <Card className="mb-4 p-4 bg-primary/5 border-primary/20">
              <div className="flex items-center gap-2 text-primary mb-1">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-medium">Invitation Accepted</span>
              </div>
              <p className="text-sm text-muted-foreground">
                You've been invited to join <strong>{inviteData.companyName}</strong> as <strong>{inviteData.name}</strong>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Email: {inviteData.email}
              </p>
            </Card>
          )}

          <Card className="p-6">
            {inviteData ? (
              // Invitation-based signup form
              <div>
                <h2 className="text-2xl font-bold mb-2">Complete Your Registration</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Create your password to join {inviteData.companyName}
                </p>

                <form onSubmit={handleInvitationSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invite-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="invite-password"
                        type="password"
                        placeholder="••••••••"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Minimum 6 characters</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="invite-confirm-password">Confirm Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="invite-confirm-password"
                        type="password"
                        placeholder="••••••••"
                        value={signupConfirmPassword}
                        onChange={(e) => setSignupConfirmPassword(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Creating Account..." : "Create Account & Join Team"}
                  </Button>
                </form>
              </div>
            ) : (
              // Normal login/admin signup
              <Tabs defaultValue={isAdminSignup ? "admin" : "login"} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login" onClick={() => setIsAdminSignup(false)}>Login</TabsTrigger>
                  <TabsTrigger value="admin" onClick={() => setIsAdminSignup(true)}>Create Company</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email or Username</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="login-email"
                          type="text"
                          placeholder="your@email.com or username"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="login-password">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="login-password"
                          type="password"
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="text-right">
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-sm text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Logging in..." : "Login"}
                    </Button>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-blue-800">
                          <p className="font-medium mb-1">Join a Team?</p>
                          <p>Ask your admin to send you an invitation link via email.</p>
                        </div>
                      </div>
                    </div>
                  </form>
                </TabsContent>

                <TabsContent value="admin">
                  <form onSubmit={handleAdminSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="admin-name">Your Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="admin-name"
                          type="text"
                          placeholder="John Doe"
                          value={adminName}
                          onChange={(e) => setAdminName(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="admin-email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="admin-email"
                          type="email"
                          placeholder="your@company.com"
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="admin-password">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="admin-password"
                          type="password"
                          placeholder="••••••••"
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="admin-company">Company Name</Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="admin-company"
                          type="text"
                          placeholder="Your Company"
                          value={adminCompany}
                          onChange={(e) => setAdminCompany(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="bg-success/10 border border-success/20 rounded-lg p-3 space-y-2">
                      <div className="flex items-center gap-2 text-success font-medium">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-sm">14 Days Free Trial</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Start with a free trial. No credit card required.
                      </p>
                    </div>

                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Creating Company..." : "Create Company Account"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-4">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </>
  );
}