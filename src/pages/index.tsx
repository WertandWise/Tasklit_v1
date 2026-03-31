import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { SEO } from "@/components/SEO";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AttendancePunchIn } from "@/components/AttendancePunchIn";
import { LocationManagement } from "@/components/LocationManagement";
import { TimesheetCapture } from "@/components/TimesheetCapture";
import { HistoryView } from "@/components/HistoryView";
import { VendorCustomerManagement } from "@/components/VendorCustomerManagement";
import { AdminReports } from "@/components/AdminReports";
import { SubscriptionManagement } from "@/components/SubscriptionManagement";
import { TeamManagement } from "@/components/TeamManagement";
import { InstallPWA } from "@/components/InstallPWA";
import { 
  MapPin, 
  Clock, 
  History, 
  Settings, 
  Building2, 
  BarChart3,
  CreditCard,
  LogOut,
  User,
  Users
} from "lucide-react";
import type { AuthSession } from "@/types/timesheet";

export default function Home() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    const sessionData = localStorage.getItem("session");
    if (!sessionData) {
      router.push("/login");
      return;
    }

    try {
      const parsedSession = JSON.parse(sessionData) as AuthSession;
      
      // Check if session expired
      if (new Date(parsedSession.expiresAt) < new Date()) {
        localStorage.removeItem("session");
        router.push("/login");
        return;
      }

      // Check if subscription expired
      if (parsedSession.company.subscriptionStatus === "expired") {
        alert("Your subscription has expired. Please renew to continue using the app.");
      }

      setSession(parsedSession);
      setIsLoading(false);
    } catch (error) {
      localStorage.removeItem("session");
      router.push("/login");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("session");
    router.push("/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <MapPin className="w-12 h-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const isAdmin = session.user.role === "admin";

  return (
    <>
      <SEO 
        title="W&W Tracklit - Geo-tagging Attendance & Task Tracking"
        description="Track attendance with location verification, capture daily tasks, and manage workforce efficiently"
      />
      
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        {/* Header */}
        <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4 py-3 sm:py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-base sm:text-xl font-bold truncate">W&W Tracklit</h1>
                  <p className="text-xs text-muted-foreground truncate">{session.company.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                <div className="text-right hidden md:block">
                  <p className="text-sm font-medium truncate">{session.user.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{session.user.role}</p>
                </div>
                <Button variant="outline" size="icon" onClick={handleLogout} className="h-9 w-9 sm:h-10 sm:w-10">
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-6 sm:py-8">
          <Tabs defaultValue="attendance" className="w-full">
            <div className="mb-6 -mx-4 px-4 overflow-x-auto scrollbar-hide">
              <TabsList className="inline-flex w-auto min-w-full sm:grid sm:w-full sm:grid-cols-3 lg:grid-cols-8 h-auto p-1">
                <TabsTrigger value="attendance" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs sm:text-sm">Attendance</span>
                </TabsTrigger>
                <TabsTrigger value="timesheet" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                  <Clock className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs sm:text-sm">Timesheet</span>
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                  <History className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs sm:text-sm">History</span>
                </TabsTrigger>
                
                {isAdmin && (
                  <>
                    <TabsTrigger value="team" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                      <Users className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm">Team</span>
                    </TabsTrigger>
                    <TabsTrigger value="locations" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                      <Settings className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm">Locations</span>
                    </TabsTrigger>
                    <TabsTrigger value="vendors" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                      <Building2 className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm">Vendors</span>
                    </TabsTrigger>
                    <TabsTrigger value="reports" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                      <BarChart3 className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm">Reports</span>
                    </TabsTrigger>
                    <TabsTrigger value="subscription" className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 whitespace-nowrap">
                      <CreditCard className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs sm:text-sm">Subscription</span>
                    </TabsTrigger>
                  </>
                )}
              </TabsList>
            </div>

            <TabsContent value="attendance">
              <AttendancePunchIn />
            </TabsContent>

            <TabsContent value="timesheet">
              <TimesheetCapture />
            </TabsContent>

            <TabsContent value="history">
              <HistoryView />
            </TabsContent>

            {isAdmin && (
              <>
                <TabsContent value="team">
                  <TeamManagement />
                </TabsContent>

                <TabsContent value="locations">
                  <LocationManagement />
                </TabsContent>

                <TabsContent value="vendors">
                  <VendorCustomerManagement />
                </TabsContent>

                <TabsContent value="reports">
                  <AdminReports />
                </TabsContent>

                <TabsContent value="subscription">
                  <SubscriptionManagement />
                </TabsContent>
              </>
            )}
          </Tabs>
        </main>

        {/* Footer */}
        <footer className="border-t mt-12 py-6">
          <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
            <p>© {new Date().getFullYear()} W&W Tracklit. Secure attendance and task tracking.</p>
          </div>
        </footer>
        
        {/* PWA Install Prompt */}
        <InstallPWA />
      </div>
    </>
  );
}