export function businessDirections(point?: { lat: number; lng: number }, address?: string) {
  const destination = point ? point.lat + "," + point.lng : address?.trim();
  if (!destination) return undefined;
  // With no origin parameter, Google Maps uses the current location if available.
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination)
    + "&travelmode=driving&dir_action=navigate";
}
