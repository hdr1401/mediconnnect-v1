const Emergency = {
  getLocation(onSuccess, onError) {
    if (!navigator.geolocation) {
      onError?.('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        onSuccess?.({ lat, lng, mapsUrl: `https://maps.google.com/?q=${lat},${lng}` });
      },
      (err) => onError?.(err.message || 'Location permission denied.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }
};
