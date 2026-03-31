import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Users, Plus, Trash2, Edit, Building, MapPin, Loader2 } from "lucide-react";
import { VendorCustomer } from "@/types/timesheet";
import { useToast } from "@/hooks/use-toast";

export function VendorCustomerManagement() {
  const [vendorsCustomers, setVendorsCustomers] = useState<VendorCustomer[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VendorCustomer | null>(null);
  const [activeTab, setActiveTab] = useState<"vendor" | "customer">("vendor");
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const { toast } = useToast();

  // Form state
  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [latitude, setLatitude] = useState(0);
  const [longitude, setLongitude] = useState(0);
  const [radius, setRadius] = useState(50);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const stored = localStorage.getItem("vendorsCustomers");
    if (stored) {
      setVendorsCustomers(JSON.parse(stored));
    }
  };

  const searchLocation = async () => {
    if (!locationQuery.trim()) {
      toast({
        title: "Enter Location",
        description: "Please enter an address or place name to search",
        variant: "destructive",
      });
      return;
    }

    setIsLoadingMap(true);
    
    try {
      // Using OpenStreetMap Nominatim API (free, no API key required)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationQuery)}&limit=1`
      );
      
      const data = await response.json();
      
      if (data && data.length > 0) {
        const result = data[0];
        setLatitude(parseFloat(result.lat));
        setLongitude(parseFloat(result.lon));
        setAddress(result.display_name);
        
        toast({
          title: "Location Found!",
          description: `${result.display_name}`,
        });
      } else {
        toast({
          title: "Location Not Found",
          description: "Please try a different search term or be more specific",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Search Error",
        description: "Unable to search location. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingMap(false);
    }
  };

  const saveItem = () => {
    if (!name || !latitude || !longitude) {
      toast({
        title: "Missing Required Fields",
        description: "Please enter name and search for a location",
        variant: "destructive",
      });
      return;
    }

    if (radius < 10 || radius > 500) {
      toast({
        title: "Invalid Radius",
        description: "Radius must be between 10 and 500 meters",
        variant: "destructive",
      });
      return;
    }

    const item: VendorCustomer = {
      id: editingItem?.id || Date.now().toString(),
      name,
      type: activeTab,
      contactPerson: contactPerson || undefined,
      email: email || undefined,
      phone: phone || undefined,
      address: address || undefined,
      latitude,
      longitude,
      radius,
      createdBy: "admin",
      createdAt: editingItem?.createdAt || new Date().toISOString(),
    };

    let updated;
    if (editingItem) {
      updated = vendorsCustomers.map((vc) => (vc.id === editingItem.id ? item : vc));
    } else {
      updated = [...vendorsCustomers, item];
    }

    localStorage.setItem("vendorsCustomers", JSON.stringify(updated));
    setVendorsCustomers(updated);

    toast({
      title: editingItem ? "Updated" : "Added",
      description: `${name} has been ${editingItem ? "updated" : "added"} successfully with location`,
    });

    resetForm();
    setIsDialogOpen(false);
  };

  const deleteItem = (id: string) => {
    const updated = vendorsCustomers.filter((vc) => vc.id !== id);
    localStorage.setItem("vendorsCustomers", JSON.stringify(updated));
    setVendorsCustomers(updated);
    toast({
      title: "Deleted",
      description: "Item has been removed",
    });
  };

  const startEdit = (item: VendorCustomer) => {
    setEditingItem(item);
    setActiveTab(item.type);
    setName(item.name);
    setContactPerson(item.contactPerson || "");
    setEmail(item.email || "");
    setPhone(item.phone || "");
    setAddress(item.address || "");
    setLocationQuery(item.address || "");
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setRadius(item.radius);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingItem(null);
    setName("");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setAddress("");
    setLocationQuery("");
    setLatitude(0);
    setLongitude(0);
    setRadius(50);
  };

  const getFilteredList = (type: "vendor" | "customer") => {
    return vendorsCustomers.filter((vc) => vc.type === type);
  };

  const openInMaps = (lat: number, lon: number) => {
    window.open(`https://www.google.com/maps?q=${lat},${lon}`, "_blank");
  };

  const renderList = (type: "vendor" | "customer") => {
    const list = getFilteredList(type);

    if (list.length === 0) {
      return (
        <Card className="p-8 text-center">
          <Building className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">No {type}s Yet</h3>
          <p className="text-muted-foreground mb-4">
            Start by adding your first {type} with location
          </p>
          <Button onClick={() => {
            setActiveTab(type);
            resetForm();
            setIsDialogOpen(true);
          }} className="gap-2">
            <Plus className="w-4 h-4" />
            Add {type === "vendor" ? "Vendor" : "Customer"}
          </Button>
        </Card>
      );
    }

    return (
      <div className="grid gap-4">
        {list.map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-lg">{item.name}</h3>
                  <Badge className={item.type === "vendor" ? "bg-orange-500" : "bg-green-500"}>
                    {item.type}
                  </Badge>
                </div>
                <div className="text-sm space-y-1 text-muted-foreground">
                  {item.contactPerson && <p>Contact: {item.contactPerson}</p>}
                  {item.email && <p>Email: {item.email}</p>}
                  {item.phone && <p>Phone: {item.phone}</p>}
                  {item.address && <p className="font-medium text-foreground">📍 {item.address}</p>}
                  <div className="flex items-center gap-2 pt-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium text-foreground">
                        Location: {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
                      </p>
                      <p className="text-xs">Geofence radius: {item.radius}m</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openInMaps(item.latitude, item.longitude)}
                      className="gap-1"
                    >
                      <MapPin className="w-3 h-3" />
                      Open Map
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startEdit(item)}
                  className="gap-1"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deleteItem(item.id)}
                  className="gap-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Vendors & Customers</h2>
          <p className="text-muted-foreground">
            Manage vendor and customer locations with geo-tagging
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={resetForm}>
              <Plus className="w-4 h-4" />
              Add New
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingItem ? "Edit" : "Add New"} {activeTab === "vendor" ? "Vendor" : "Customer"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name*</Label>
                <Input
                  id="name"
                  placeholder="Enter name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactPerson">Contact Person</Label>
                <Input
                  id="contactPerson"
                  placeholder="Contact person name"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    placeholder="Phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="border-t pt-4 space-y-4">
                <Label className="text-base font-semibold">Location (Required)*</Label>
                
                <div className="space-y-2">
                  <Label htmlFor="locationSearch">Search Address or Place</Label>
                  <div className="flex gap-2">
                    <Input
                      id="locationSearch"
                      placeholder="e.g., Times Square New York, or full address"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && searchLocation()}
                    />
                    <Button
                      type="button"
                      onClick={searchLocation}
                      disabled={isLoadingMap}
                      className="gap-2 whitespace-nowrap"
                    >
                      {isLoadingMap ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Searching...
                        </>
                      ) : (
                        <>
                          <MapPin className="w-4 h-4" />
                          Search
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enter an address, landmark, or place name and click Search
                  </p>
                </div>

                {latitude !== 0 && longitude !== 0 && (
                  <div className="bg-success/10 border border-success/20 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2 text-success font-medium">
                      <MapPin className="w-5 h-5" />
                      <span>Location Found!</span>
                    </div>
                    {address && (
                      <p className="text-sm text-foreground font-medium">📍 {address}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      Coordinates: {latitude.toFixed(6)}, {longitude.toFixed(6)}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openInMaps(latitude, longitude)}
                      className="gap-2"
                    >
                      <MapPin className="w-4 h-4" />
                      Verify on Google Maps
                    </Button>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="radius">Geofence Radius (meters)*</Label>
                  <Input
                    id="radius"
                    type="number"
                    min="10"
                    max="500"
                    value={radius}
                    onChange={(e) => setRadius(parseInt(e.target.value) || 50)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Users must be within this radius to punch in at this location (10-500m)
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={saveItem} className="flex-1" disabled={latitude === 0 || longitude === 0}>
                  {editingItem ? "Update" : "Add"} {activeTab === "vendor" ? "Vendor" : "Customer"}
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

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "vendor" | "customer")}>
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="vendor">Vendors</TabsTrigger>
          <TabsTrigger value="customer">Customers</TabsTrigger>
        </TabsList>
        <TabsContent value="vendor" className="mt-6">
          {renderList("vendor")}
        </TabsContent>
        <TabsContent value="customer" className="mt-6">
          {renderList("customer")}
        </TabsContent>
      </Tabs>
    </div>
  );
}