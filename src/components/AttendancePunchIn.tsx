import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  LogIn,
  LogOut,
  Navigation,
  Camera,
  Fingerprint
} from "lucide-react";
import { 
  PredefinedLocation, 
  AttendanceRecord, 
  LocationCategory,
  VendorCustomer
} from "@/types/timesheet";
import { getCurrentLocation, checkGeofence } from "@/lib/geolocation";
import { captureSelfie, verifyFingerprint } from "@/lib/biometric";
import { useToast } from "@/hooks/use-toast";

export function AttendancePunchIn() {
  const [predefinedLocations, setPredefinedLocations] = useState<PredefinedLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [isAdHoc, setIsAdHoc] = useState(false);
  const [adHocName, setAdHocName] = useState("");
  const [adHocCategory, setAdHocCategory] = useState<LocationCategory>("customer");
  const [notes, setNotes] = useState("");
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [activeAttendance, setActiveAttendance] = useState<AttendanceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [capturedSelfie, setCapturedSelfie] = useState<string>("");
  const [isBiometricStep, setIsBiometricStep] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
    loadPredefinedLocations();
    loadActiveAttendance();
    fetchCurrentLocation();
  }, []);

  useEffect(() => {
    // Cleanup camera stream on unmount
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const loadPredefinedLocations = () => {
    // Load office/warehouse locations
    const storedLocations = localStorage.getItem("predefinedLocations");
    const officeLocations: PredefinedLocation[] = storedLocations ? JSON.parse(storedLocations) : [];

    // Load vendor/customer locations
    const vendorCustomerData = localStorage.getItem("vendorsCustomers");
    const vendorCustomerLocations: VendorCustomer[] = vendorCustomerData ? JSON.parse(vendorCustomerData) : [];

    // Convert vendor/customer to predefined locations format
    const convertedVendorCustomers: PredefinedLocation[] = vendorCustomerLocations.map((vc) => ({
      id: `vc_${vc.id}`,
      name: vc.name,
      category: vc.type === "vendor" ? "vendor" : "customer",
      address: vc.address || `${vc.name} Location`,
      latitude: vc.latitude,
      longitude: vc.longitude,
      radius: vc.radius,
      createdBy: vc.createdBy,
      createdAt: vc.createdAt,
    }));

    // Combine all locations
    const allLocations = [...officeLocations, ...convertedVendorCustomers];
    setPredefinedLocations(allLocations);

    // If no locations exist, create sample data
    if (allLocations.length === 0) {
      const sampleLocations: PredefinedLocation[] = [
        {
          id: "1",
          name: "Head Office",
          category: "own",
          subtype: "office",
          address: "123 Business St, City",
          latitude: 40.7128,
          longitude: -74.0060,
          radius: 50,
          createdBy: "admin",
          createdAt: new Date().toISOString(),
        },
        {
          id: "2",
          name: "Main Warehouse",
          category: "own",
          subtype: "warehouse",
          address: "456 Industrial Ave, City",
          latitude: 40.7580,
          longitude: -73.9855,
          radius: 50,
          createdBy: "admin",
          createdAt: new Date().toISOString(),
        },
      ];
      localStorage.setItem("predefinedLocations", JSON.stringify(sampleLocations));
      setPredefinedLocations(sampleLocations);
    }
  };

  const loadActiveAttendance = () => {
    const stored = localStorage.getItem("activeAttendance");
    if (stored) {
      setActiveAttendance(JSON.parse(stored));
    }
  };

  const fetchCurrentLocation = async () => {
    try {
      const location = await getCurrentLocation();
      setCurrentLocation({
        lat: location.latitude,
        lon: location.longitude,
      });
    } catch (error) {
      toast({
        title: "Location Error",
        description: "Unable to get your current location. Please enable location services.",
        variant: "destructive",
      });
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please grant camera permissions.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const handleCaptureSelfie = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const imageData = canvas.toDataURL("image/jpeg", 0.8);
      setCapturedSelfie(imageData);
      stopCamera();
      setShowCamera(false);
      setIsBiometricStep(true);
    }
  };

  const handleFingerprintVerification = async () => {
    try {
      setIsLoading(true);
      const verified = await verifyFingerprint();
      
      if (verified) {
        toast({
          title: "Biometric Verified",
          description: "Fingerprint authentication successful",
        });
        // Proceed with actual punch in/out
        await completePunchAction();
      } else {
        toast({
          title: "Verification Failed",
          description: "Fingerprint authentication failed. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Authentication Error",
        description: "Biometric authentication not available on this device. Proceeding without fingerprint.",
        variant: "default",
      });
      // Fallback: proceed without fingerprint
      await completePunchAction();
    } finally {
      setIsLoading(false);
      setIsBiometricStep(false);
      setCapturedSelfie("");
    }
  };

  const completePunchAction = async () => {
    if (activeAttendance) {
      await handlePunchOut();
    } else {
      await handlePunchIn();
    }
  };

  const initiatePunchIn = async () => {
    if (!currentLocation) {
      toast({
        title: "Location Required",
        description: "Please allow location access to punch in.",
        variant: "destructive",
      });
      return;
    }

    if (!isAdHoc && !selectedLocation) {
      toast({
        title: "Location Required",
        description: "Please select a location or choose ad-hoc option.",
        variant: "destructive",
      });
      return;
    }

    if (isAdHoc && !adHocName) {
      toast({
        title: "Name Required",
        description: "Please enter a name for the ad-hoc location.",
        variant: "destructive",
      });
      return;
    }

    // Start camera for selfie
    setShowCamera(true);
    await startCamera();
  };

  const handlePunchIn = async () => {
    if (!currentLocation || !capturedSelfie) return;

    try {
      let locationName = "";
      let locationCategory: LocationCategory = "customer";
      let locationId: string | undefined;

      if (isAdHoc) {
        locationName = adHocName;
        locationCategory = adHocCategory;
      } else {
        const location = predefinedLocations.find((loc) => loc.id === selectedLocation);
        if (!location) {
          throw new Error("Location not found");
        }

        // Check geofence
        const geofenceResult = checkGeofence(
          currentLocation.lat,
          currentLocation.lon,
          location.latitude,
          location.longitude,
          location.radius
        );

        if (!geofenceResult.isWithinRadius) {
          toast({
            title: "Out of Range",
            description: `You are ${geofenceResult.distance}m away. Must be within ${geofenceResult.allowedRadius}m to punch in.`,
            variant: "destructive",
          });
          return;
        }

        locationName = location.name;
        locationCategory = location.category;
        locationId = location.id;
      }

      const attendance: AttendanceRecord = {
        id: Date.now().toString(),
        userId: "user123",
        userName: "Current User",
        punchInTime: new Date().toISOString(),
        locationId,
        locationName,
        locationCategory,
        punchInLocation: {
          latitude: currentLocation.lat,
          longitude: currentLocation.lon,
        },
        punchInSelfie: capturedSelfie,
        fingerprintVerified: true,
        isAdHoc,
        notes,
        status: "active",
      };

      localStorage.setItem("activeAttendance", JSON.stringify(attendance));
      setActiveAttendance(attendance);

      toast({
        title: "Punched In",
        description: `Successfully punched in at ${locationName}`,
      });

      // Reset form
      setSelectedLocation("");
      setIsAdHoc(false);
      setAdHocName("");
      setNotes("");
    } catch (error) {
      toast({
        title: "Punch In Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    }
  };

  const initiatePunchOut = async () => {
    if (!activeAttendance || !currentLocation) return;

    // Start camera for selfie
    setShowCamera(true);
    await startCamera();
  };

  const handlePunchOut = async () => {
    if (!activeAttendance || !currentLocation || !capturedSelfie) return;

    try {
      const updatedAttendance: AttendanceRecord = {
        ...activeAttendance,
        punchOutTime: new Date().toISOString(),
        punchOutLocation: {
          latitude: currentLocation.lat,
          longitude: currentLocation.lon,
        },
        punchOutSelfie: capturedSelfie,
        status: "completed",
      };

      // Save to history
      const history = JSON.parse(localStorage.getItem("attendanceHistory") || "[]");
      history.unshift(updatedAttendance);
      localStorage.setItem("attendanceHistory", JSON.stringify(history));

      // Clear active
      localStorage.removeItem("activeAttendance");
      setActiveAttendance(null);

      toast({
        title: "Punched Out",
        description: "Successfully punched out",
      });
    } catch (error) {
      toast({
        title: "Punch Out Failed",
        description: "An error occurred",
        variant: "destructive",
      });
    }
  };

  const getCategoryBadgeColor = (category: LocationCategory) => {
    switch (category) {
      case "own":
        return "bg-blue-500";
      case "vendor":
        return "bg-orange-500";
      case "customer":
        return "bg-green-500";
    }
  };

  if (!mounted) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="p-6">
        <div className="space-y-6">
          {/* Current Status */}
          {activeAttendance ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <h3 className="font-semibold text-green-900">Currently Punched In</h3>
                  </div>
                  <div className="space-y-2 text-sm text-green-800">
                    <p className="font-medium text-base">{activeAttendance.locationName}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={getCategoryBadgeColor(activeAttendance.locationCategory)}>
                        {activeAttendance.locationCategory}
                      </Badge>
                      {activeAttendance.isAdHoc && (
                        <Badge variant="outline">Ad-hoc Location</Badge>
                      )}
                    </div>
                    <p className="flex items-center gap-1.5 text-green-700">
                      <Clock className="w-4 h-4 flex-shrink-0" />
                      <span>Since: {new Date(activeAttendance.punchInTime).toLocaleTimeString()}</span>
                    </p>
                    {activeAttendance.punchInSelfie && (
                      <div className="mt-2">
                        <img
                          src={activeAttendance.punchInSelfie}
                          alt="Punch-in selfie"
                          className="w-16 h-16 rounded-lg border-2 border-green-300 object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <Button
                  onClick={initiatePunchOut}
                  disabled={isLoading}
                  variant="destructive"
                  className="gap-2 w-full sm:w-auto"
                >
                  <LogOut className="w-4 h-4" />
                  Punch Out
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="text-lg font-semibold">Punch In</h3>
                {currentLocation && (
                  <Badge variant="outline" className="gap-1.5 w-fit">
                    <Navigation className="w-3 h-3" />
                    Location Active
                  </Badge>
                )}
              </div>

              {/* Location Type Selection */}
              <div className="space-y-3">
                <Label>Location Type</Label>
                <RadioGroup
                  value={isAdHoc ? "adhoc" : "predefined"}
                  onValueChange={(value) => setIsAdHoc(value === "adhoc")}
                  className="space-y-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="predefined" id="predefined" />
                    <Label htmlFor="predefined" className="font-normal cursor-pointer text-sm">
                      Pre-defined Location
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="adhoc" id="adhoc" />
                    <Label htmlFor="adhoc" className="font-normal cursor-pointer text-sm">
                      New Location (Meeting/New Customer/Vendor)
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Pre-defined Location Selection */}
              {!isAdHoc && (
                <div className="space-y-3">
                  <Label>Select Location</Label>
                  <div className="grid gap-2">
                    {predefinedLocations.length === 0 ? (
                      <div className="text-sm text-muted-foreground p-4 border rounded-lg text-center">
                        <AlertCircle className="w-5 h-5 mx-auto mb-2 text-muted-foreground" />
                        No locations available. Contact admin to add locations.
                      </div>
                    ) : (
                      predefinedLocations.map((location) => (
                        <div
                          key={location.id}
                          className={`p-3 border rounded-lg cursor-pointer transition-all ${
                            selectedLocation === location.id
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                          onClick={() => setSelectedLocation(location.id)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                                <span className="font-medium text-sm sm:text-base truncate">{location.name}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-muted-foreground mb-2 line-clamp-2">
                                {location.address}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  variant="secondary"
                                  className={`${getCategoryBadgeColor(location.category)} text-xs`}
                                >
                                  {location.category}
                                </Badge>
                                {location.subtype && (
                                  <Badge variant="outline" className="text-xs">{location.subtype}</Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Ad-hoc Location Input */}
              {isAdHoc && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="adhoc-name">Location Name</Label>
                    <Input
                      id="adhoc-name"
                      placeholder="e.g., Client Office, Meeting Venue"
                      value={adHocName}
                      onChange={(e) => setAdHocName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <RadioGroup
                      value={adHocCategory}
                      onValueChange={(value) => setAdHocCategory(value as LocationCategory)}
                      className="space-y-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="customer" id="cat-customer" />
                        <Label htmlFor="cat-customer" className="font-normal cursor-pointer text-sm">
                          Customer
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="vendor" id="cat-vendor" />
                        <Label htmlFor="cat-vendor" className="font-normal cursor-pointer text-sm">
                          Vendor
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="own" id="cat-own" />
                        <Label htmlFor="cat-own" className="font-normal cursor-pointer text-sm">
                          Own Location
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any additional notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>

              {/* Location Warning */}
              {!currentLocation && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-800">
                    <p className="font-medium mb-1">Location access required</p>
                    <p>Please enable location permissions to punch in.</p>
                  </div>
                </div>
              )}

              {/* Punch In Button */}
              <Button
                onClick={initiatePunchIn}
                disabled={isLoading || !currentLocation}
                className="w-full gap-2"
                size="lg"
              >
                <LogIn className="w-5 h-5" />
                Punch In
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Camera Modal */}
      <Dialog open={showCamera} onOpenChange={(open) => {
        if (!open) {
          stopCamera();
          setShowCamera(false);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Capture Selfie
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Position your face in the frame and click capture
            </p>
            <Button onClick={handleCaptureSelfie} className="w-full gap-2">
              <Camera className="w-4 h-4" />
              Capture Photo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Fingerprint Verification Modal */}
      <Dialog open={isBiometricStep} onOpenChange={(open) => {
        if (!open) {
          setIsBiometricStep(false);
          setCapturedSelfie("");
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Fingerprint className="w-5 h-5" />
              Fingerprint Verification
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {capturedSelfie && (
              <div className="flex justify-center">
                <img
                  src={capturedSelfie}
                  alt="Captured selfie"
                  className="w-32 h-32 rounded-lg border-2 border-primary object-cover"
                />
              </div>
            )}
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <Fingerprint className="w-8 h-8 text-primary" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Place your finger on the sensor to verify your identity
              </p>
            </div>
            <Button
              onClick={handleFingerprintVerification}
              disabled={isLoading}
              className="w-full gap-2"
            >
              <Fingerprint className="w-4 h-4" />
              {isLoading ? "Verifying..." : "Verify Fingerprint"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}