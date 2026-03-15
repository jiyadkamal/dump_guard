export async function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  });
}

export async function reverseGeocode(
  lat: number,
  lon: number
): Promise<{ municipality: string; display: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&accept-language=en`
    );
    const data = await res.json();
    const address = data.address || {};
    // Extract the most specific location info for the "Area" tag
    const municipality =
      address.road ||
      address.suburb ||
      address.neighbourhood ||
      address.city_district ||
      address.city ||
      address.town ||
      address.village ||
      "Unknown";
    return {
      municipality,
      display: data.display_name || `${lat}, ${lon}`,
    };
  } catch {
    return { municipality: "Unknown", display: `${lat}, ${lon}` };
  }
}
