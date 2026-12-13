
import { useState } from 'react';

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet';

import 'leaflet/dist/leaflet.css';
import '../App.css';


function LocationMarker({ position, setPosition }) {
  const map = useMap();

  // Listen for clicks on the map
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  // Move the map whenever the selected position changes
  if (position) {
    map.flyTo(position, map.getZoom());
  }

  return position === null ? null : (
    <Marker position={position}>
      <Popup>Selected location</Popup>
    </Marker>
  );
}


function App() {
  const [position, setPosition] = useState(null);

  function setCurrentLocation() {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (location) => {
        const currentPosition = {
          lat: location.coords.latitude,
          lng: location.coords.longitude,
        };

        setPosition(currentPosition);
      },

      (error) => {
        alert('Unable to get your location. Please allow location access.');
        console.error(error);
      }
    );
  }

  
return (
  <div className="map-wrapper">

    <MapContainer
      center={[27.7172, 85.3240]}
      zoom={13}
      className="map"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <LocationMarker
        position={position}
        setPosition={setPosition}
      />

    </MapContainer>

    <div className="map-controls">
        <button className="map-controls" onClick={setCurrentLocation}>
            Set current location
        </button>
    </div>

  </div>
);

}

export default App;
