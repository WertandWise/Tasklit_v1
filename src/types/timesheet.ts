export type LocationCategory = "own" | "vendor" | "customer";

export type LocationSubtype = "office" | "warehouse" | "factory" | "vendor" | "customer";

export interface PredefinedLocation {
  id: string;
  name: string;
  category: LocationCategory;
  subtype?: LocationSubtype;
  address: string;
  latitude: number;
  longitude: number;
  radius: number; // in meters, default 50
  createdBy: string;
  createdAt: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  punchInTime: string;
  punchOutTime?: string;
  locationId?: string; // Reference to predefined location if used
  locationName: string;
  locationCategory: LocationCategory;
  punchInLocation: Location;
  punchOutLocation?: Location;
  punchInSelfie: string; // base64 image
  punchOutSelfie?: string; // base64 image
  fingerprintVerified: boolean;
  isAdHoc: boolean; // True if location wasn't pre-defined
  notes?: string;
  status: "active" | "completed";
}

export interface TimesheetEntry {
  id: string;
  userId: string;
  userName: string;
  date: string;
  category: "own" | "vendor" | "customer";
  workDescription: string;
  customerVendorName: string;
  customerId?: string; // Reference to vendor/customer master
  hoursSpent: number;
  locationId?: string;
  createdAt: string;
}

export interface VendorCustomer {
  id: string;
  name: string;
  type: "vendor" | "customer";
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  latitude: number;
  longitude: number;
  radius: number; // in meters, default 50
  createdAt: string;
  createdBy: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  username?: string;
  password?: string;
  role: "admin" | "user";
  companyId: string;
  departmentId?: string;
  createdAt: string;
  isActive: boolean;
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  companyId: string;
  createdAt: string;
  createdBy: string;
}

export interface DailyTask {
  id: string;
  userId: string;
  userName: string;
  date: string;
  taskTitle: string;
  taskDescription: string;
  category: "own" | "vendor" | "customer";
  customerVendorName?: string;
  customerId?: string;
  hoursSpent: number;
  status: "pending" | "in-progress" | "completed";
  priority: "low" | "medium" | "high";
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  adminEmail: string;
  subscriptionPlan: "monthly" | "yearly";
  subscriptionStatus: "active" | "expired" | "trial";
  userCount: number;
  maxUsers: number;
  subscriptionStartDate: string;
  subscriptionEndDate: string;
  totalAmount: number; // Including GST
  createdAt: string;
}

export interface InviteLink {
  id: string;
  companyId: string;
  companyName: string;
  token: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  isActive: boolean;
  usedBy?: string[];
}

export interface AuthSession {
  user: User;
  company: Company;
  token: string;
  expiresAt: string;
}

export interface GeofenceResult {
  isWithinRadius: boolean;
  distance: number; // in meters
  allowedRadius: number;
}