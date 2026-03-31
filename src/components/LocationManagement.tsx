import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Plus, Trash2, Edit, Building2, Navigation, ExternalLink, Loader2 } from "lucide-react";
import { PredefinedLocation, LocationCategory, LocationSubtype } from "@/types/timesheet";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

// Major Indian cities with precise coordinates
const INDIAN_CITIES = [
  { name: "Mumbai, Maharashtra", lat: 19.0760, lon: 72.8777 },
  { name: "Delhi NCR", lat: 28.6139, lon: 77.2090 },
  { name: "Bangalore, Karnataka", lat: 12.9716, lon: 77.5946 },
  { name: "Hyderabad, Telangana", lat: 17.3850, lon: 78.4867 },
  { name: "Chennai, Tamil Nadu", lat: 13.0827, lon: 80.2707 },
  { name: "Kolkata, West Bengal", lat: 22.5726, lon: 88.3639 },
  { name: "Pune, Maharashtra", lat: 18.5204, lon: 73.8567 },
  { name: "Ahmedabad, Gujarat", lat: 23.0225, lon: 72.5714 },
  { name: "Jaipur, Rajasthan", lat: 26.9124, lon: 75.7873 },
  { name: "Surat, Gujarat", lat: 21.1702, lon: 72.8311 },
  { name: "Lucknow, Uttar Pradesh", lat: 26.8467, lon: 80.9462 },
  { name: "Kanpur, Uttar Pradesh", lat: 26.4499, lon: 80.3319 },
  { name: "Nagpur, Maharashtra", lat: 21.1458, lon: 79.0882 },
  { name: "Indore, Madhya Pradesh", lat: 22.7196, lon: 75.8577 },
  { name: "Thane, Maharashtra", lat: 19.2183, lon: 72.9781 },
  { name: "Bhopal, Madhya Pradesh", lat: 23.2599, lon: 77.4126 },
  { name: "Visakhapatnam, Andhra Pradesh", lat: 17.6869, lon: 83.2185 },
  { name: "Patna, Bihar", lat: 25.5941, lon: 85.1376 },
  { name: "Vadodara, Gujarat", lat: 22.3072, lon: 73.1812 },
  { name: "Ghaziabad, Uttar Pradesh", lat: 28.6692, lon: 77.4538 },
  { name: "Ludhiana, Punjab", lat: 30.9010, lon: 75.8573 },
  { name: "Agra, Uttar Pradesh", lat: 27.1767, lon: 78.0081 },
  { name: "Nashik, Maharashtra", lat: 19.9975, lon: 73.7898 },
  { name: "Faridabad, Haryana", lat: 28.4089, lon: 77.3178 },
  { name: "Meerut, Uttar Pradesh", lat: 28.9845, lon: 77.7064 },
  { name: "Rajkot, Gujarat", lat: 22.3039, lon: 70.8022 },
  { name: "Varanasi, Uttar Pradesh", lat: 25.3176, lon: 82.9739 },
  { name: "Amritsar, Punjab", lat: 31.6340, lon: 74.8723 },
  { name: "Allahabad, Uttar Pradesh", lat: 25.4358, lon: 81.8463 },
  { name: "Ranchi, Jharkhand", lat: 23.3441, lon: 85.3096 },
];

export function LocationManagement() {
  const [locations, setLocations] = useState<PredefinedLocation[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<PredefinedLocation | null>(null);
  const { toast } = useToast();

  // Form state
  const [name, setName] = useState("");
  const [category, setCategory] = useState<LocationCategory>("own");
  const [subtype, setSubtype] = useState<LocationSubtype>("office");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState("50");
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = () => {
    const stored = localStorage.getItem("predefinedLocations");
    if (stored) {
      setLocations(JSON.parse(stored));
    }
  };

  const captureCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "GPS Not Supported",
        description: "Your browser doesn't support location services",
        variant: "destructive",
      });
      return;
    }

    setIsCapturingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        setLatitude(lat.toFixed(6));
        setLongitude(lon.toFixed(6));
        
        if (!address) {
          setAddress(`Location at ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`);
        }

        toast({
          title: "✓ Current Location Captured",
          description: "GPS coordinates set successfully",
        });
        
        setIsCapturingLocation(false);
      },
      (error) => {
        setIsCapturingLocation(false);
        let errorMessage = "Please allow location access in your browser";
        
        if (error.code === 1) {
          errorMessage = "Location access denied. Please enable in browser settings.";
        } else if (error.code === 2) {
          errorMessage = "Location unavailable. Please try again.";
        } else if (error.code === 3) {
          errorMessage = "Location request timeout. Please try again.";
        }
        
        toast({
          title: "Location Access Failed",
          description: errorMessage,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const selectCity = (city: typeof INDIAN_CITIES[0]) => {
    setLatitude(city.lat.toFixed(6));
    setLongitude(city.lon.toFixed(6));
    setAddress(city.name);
    toast({
      title: "✓ City Selected",
      description: `${city.name} coordinates set`,
    });
  };

  const saveLocation = () => {
    // Validation
    if (!name.trim()) {
      toast({
        title: "Missing Name",
        description: "Please enter a location name",
        variant: "destructive",
      });
      return;
    }

    if (!latitude || !longitude) {
      toast({
        title: "Missing Coordinates",
        description: "Please set location coordinates using one of the methods",
        variant: "destructive",
      });
      return;
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const rad = parseInt(radius);

    if (isNaN(lat) || lat < -90 || lat > 90) {
      toast({
        title: "Invalid Latitude",
        description: "Latitude must be between -90 and 90",
        variant: "destructive",
      });
      return;
    }

    if (isNaN(lon) || lon < -180 || lon > 180) {
      toast({
        title: "Invalid Longitude",
        description: "Longitude must be between -180 and 180",
        variant: "destructive",
      });
      return;
    }

    if (isNaN(rad) || rad < 10 || rad > 500) {
      toast({
        title: "Invalid Radius",
        description: "Radius must be between 10 and 500 meters",
        variant: "destructive",
      });
      return;
    }

    try {
      const location: PredefinedLocation = {
        id: editingLocation?.id || `loc_${Date.now()}`,
        name: name.trim(),
        category,
        subtype,
        address: address.trim() || `${lat.toFixed(6)}, ${lon.toFixed(6)}`,
        latitude: lat,
        longitude: lon,
        radius: rad,
        createdBy: "admin",
        createdAt: editingLocation?.createdAt || new Date().toISOString(),
      };

      let updatedLocations;
      if (editingLocation) {
        updatedLocations = locations.map((loc) =>
          loc.id === editingLocation.id ? location : loc
        );
      } else {
        updatedLocations = [...locations, location];
      }

      localStorage.setItem("predefinedLocations", JSON.stringify(updatedLocations));
      setLocations(updatedLocations);

      toast({
        title: editingLocation ? "✓ Location Updated" : "✓ Location Added",
        description: `${name} saved successfully`,
      });

      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Save location error:', error);
      toast({
        title: "Save Failed",
        description: "Unable to save location. Please try again.",
        variant: "destructive",
      });
    }
  };

  const deleteLocation = (id: string) => {
    const updatedLocations = locations.filter((loc) => loc.id !== id);
    localStorage.setItem("predefinedLocations", JSON.stringify(updatedLocations));
    setLocations(updatedLocations);
    toast({
      title: "Location Deleted",
      description: "Location has been removed",
    });
  };

  const startEdit = (location: PredefinedLocation) => {
    setEditingLocation(location);
    setName(location.name);
    setCategory(location.category);
    setSubtype(location.subtype || "office");
    setAddress(location.address);
    setLatitude(location.latitude.toString());
    setLongitude(location.longitude.toString());
    setRadius(location.radius.toString());
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingLocation(null);
    setName("");
    setCategory("own");
    setSubtype("office");
    setAddress("");
    setLatitude("");
    setLongitude("");
    setRadius("50");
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

  const getSubtypeOptions = (category: LocationCategory): LocationSubtype[] => {
    if (category === "own") {
      return ["office", "warehouse", "factory"];
    }
    return [category as LocationSubtype];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Location Management</h2>
          <p className="text-muted-foreground">
            Manage pre-defined locations for attendance tracking
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={resetForm}>
              <Plus className="w-4 h-4" />
              Add Location
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingLocation ? "Edit Location" : "Add New Location"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Basic Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Location Name*</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Head Office, Main Warehouse"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category*</Label>
                  <Select
                    value={category}
                    onValueChange={(value) => {
                      setCategory(value as LocationCategory);
                      setSubtype(getSubtypeOptions(value as LocationCategory)[0]);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="own">Own Location</SelectItem>
                      <SelectItem value="vendor">Vendor</SelectItem>
                      <SelectItem value="customer">Customer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {category === "own" && (
                <div className="space-y-2">
                  <Label htmlFor="subtype">Type*</Label>
                  <Select
                    value={subtype}
                    onValueChange={(value) => setSubtype(value as LocationSubtype)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="office">Office</SelectItem>
                      <SelectItem value="warehouse">Warehouse</SelectItem>
                      <SelectItem value="factory">Factory</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Location Input Methods */}
              <Tabs defaultValue="current" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="current">Current GPS</TabsTrigger>
                  <TabsTrigger value="manual">Google Maps</TabsTrigger>
                  <TabsTrigger value="cities">City Presets</TabsTrigger>
                </TabsList>

                <TabsContent value="current" className="space-y-3">
                  <div className="p-4 bg-muted rounded-lg space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Use your device's current GPS location (most accurate when at the site)
                    </p>
                    <Button
                      type="button"
                      onClick={captureCurrentLocation}
                      disabled={isCapturingLocation}
                      className="w-full gap-2"
                    >
                      {isCapturingLocation ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Capturing GPS Location...
                        </>
                      ) : (
                        <>
                          <Navigation className="w-4 h-4" />
                          Use My Current Location
                        </>
                      )}
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="manual" className="space-y-3">
                  <div className="p-4 bg-muted rounded-lg space-y-3">
                    <div className="space-y-2">
                      <Label className="font-semibold">How to Get Coordinates from Google Maps:</Label>
                      <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                        <li>Open Google Maps in a new tab</li>
                        <li>Search for your location or right-click on the map</li>
                        <li>Click on the coordinates (e.g., 19.0760, 72.8777)</li>
                        <li>Coordinates are copied - paste below</li>
                      </ol>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full gap-2 mt-2"
                        onClick={() => window.open("https://www.google.com/maps", "_blank")}
                      >
                        <ExternalLink className="w-4 h-4" />
                        Open Google Maps
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="latitude">Latitude*</Label>
                        <Input
                          id="latitude"
                          placeholder="e.g., 19.0760"
                          value={latitude}
                          onChange={(e) => setLatitude(e.target.value)}
                          type="number"
                          step="0.000001"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="longitude">Longitude*</Label>
                        <Input
                          id="longitude"
                          placeholder="e.g., 72.8777"
                          value={longitude}
                          onChange={(e) => setLongitude(e.target.value)}
                          type="number"
                          step="0.000001"
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="cities" className="space-y-3">
                  <div className="p-4 bg-muted rounded-lg">
                    <Label className="mb-3 block font-semibold">Select Major Indian City (30 Cities)</Label>
                    <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
                      {INDIAN_CITIES.map((city) => (
                        <Button
                          key={city.name}
                          type="button"
                          variant="outline"
                          className="justify-start gap-2 text-sm"
                          onClick={() => selectCity(city)}
                        >
                          <MapPin className="w-4 h-4" />
                          {city.name}
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-3">
                      Select a city to set coordinates, then refine address below
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Address and Preview */}
              <div className="space-y-2">
                <Label htmlFor="address">Address / Description</Label>
                <Textarea
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter full address or description (optional)"
                  rows={2}
                />
              </div>

              {/* Location Preview */}
              {latitude && longitude && (
                <div className="p-4 border rounded-lg space-y-3 bg-green-50 dark:bg-green-950">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                    <MapPin className="w-5 h-5" />
                    <span className="font-medium">✓ Location Coordinates Set</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Latitude</Label>
                      <div className="text-sm font-mono bg-background p-2 rounded border">
                        {parseFloat(latitude).toFixed(6)}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Longitude</Label>
                      <div className="text-sm font-mono bg-background p-2 rounded border">
                        {parseFloat(longitude).toFixed(6)}
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => {
                      const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
                      window.open(url, "_blank");
                    }}
                  >
                    <ExternalLink className="w-4 h-4" />
                    Verify Location on Google Maps
                  </Button>
                </div>
              )}

              {/* Radius */}
              <div className="space-y-2">
                <Label htmlFor="radius">Geofence Radius (meters)*</Label>
                <Input
                  id="radius"
                  type="number"
                  min="10"
                  max="500"
                  placeholder="50"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Users must be within this radius to punch in (10-500 meters, recommended: 50m)
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button 
                  onClick={saveLocation} 
                  className="flex-1" 
                  disabled={!latitude || !longitude || !name.trim()}
                >
                  {editingLocation ? "Update Location" : "Add Location"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setIsDialogOpen(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Locations List */}
      <div className="grid gap-4">
        {locations.length === 0 ? (
          <Card className="p-8 text-center">
            <Building2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No Locations Yet</h3>
            <p className="text-muted-foreground mb-4">
              Start by adding your first location for attendance tracking
            </p>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Location
            </Button>
          </Card>
        ) : (
          locations.map((location) => (
            <Card key={location.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold text-lg">{location.name}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{location.address}</p>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <Badge className={getCategoryBadgeColor(location.category)}>
                      {location.category}
                    </Badge>
                    {location.subtype && (
                      <Badge variant="outline">{location.subtype}</Badge>
                    )}
                    <Badge variant="secondary">Radius: {location.radius}m</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() => {
                        const url = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
                        window.open(url, "_blank");
                      }}
                    >
                      <ExternalLink className="w-3 h-3" />
                      View on Map
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(location)}
                    className="gap-1"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteLocation(location.id)}
                    className="gap-1 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}