import { Location, GeofenceResult } from "@/types/timesheet";

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Check if current location is within allowed radius of target location
 */
export function checkGeofence(
  currentLat: number,
  currentLon: number,
  targetLat: number,
  targetLon: number,
  allowedRadius: number = 50
): GeofenceResult {
  const distance = calculateDistance(currentLat, currentLon, targetLat, targetLon);
  
  return {
    isWithinRadius: distance <= allowedRadius,
    distance: Math.round(distance),
    allowedRadius,
  };
}

/**
 * Get current location from browser
 */
export function getCurrentLocation(): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

/**
 * Reverse geocode coordinates to address (mock implementation)
 * In production, use a geocoding service like Google Maps API
 */
export async function reverseGeocode(lat: number, lon: number): Promise<string> {
  // Mock implementation - replace with actual geocoding service
  return `Location: ${lat.toFixed(6)}, ${lon.toFixed(6)}`;
}