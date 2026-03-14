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
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`
    );
    const data = await res.json();
    const address = data.address || {};
    const municipality =
      address.city ||
      address.town ||
      address.village ||
      address.county ||
      address.state ||
      "Unknown";
    return {
      municipality,
      display: data.display_name || `${lat}, ${lon}`,
    };
  } catch {
    return { municipality: "Unknown", display: `${lat}, ${lon}` };
  }
}
