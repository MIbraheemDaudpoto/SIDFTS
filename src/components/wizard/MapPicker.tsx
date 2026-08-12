import React, { useState, useCallback, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Navigation } from 'lucide-react';

// Fix for default marker icon in Leaflet + React
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapPickerProps {
  initialCenter?: [number, number];
  onLocationSelect: (lat: number, lng: number) => void;
}

function LocationMarker({ position, setPosition }: { 
  position: [number, number], 
  setPosition: (pos: [number, number]) => void 
}) {
  const map = useMapEvents({
    click(e) {
      const newPos: [number, number] = [e.latlng.lat, e.latlng.lng];
      setPosition(newPos);
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return position === null ? null : (
    <Marker position={position}></Marker>
  );
}

export default function MapPicker({ initialCenter = [25.396, 68.357], onLocationSelect }: MapPickerProps) {
  const [position, setPosition] = useState<[number, number]>(initialCenter);

  const handlePositionChange = useCallback((newPos: [number, number]) => {
    setPosition(newPos);
    onLocationSelect(newPos[0], newPos[1]);
  }, [onLocationSelect]);

  const locateUser = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const newPos: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        handlePositionChange(newPos);
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
        <div className="flex items-center gap-2 px-2">
          <MapPin className="w-4 h-4 text-blue-600" />
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {position[0].toFixed(6)}, {position[1].toFixed(6)}
          </span>
        </div>
        <button 
          onClick={locateUser}
          className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-blue-600 hover:text-blue-700 bg-white px-2 py-1 rounded shadow-sm border border-slate-200 transition-all active:scale-95"
        >
          <Navigation className="w-3 h-3" />
          Live Location
        </button>
      </div>

      <div className="h-[300px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative z-0">
        <MapContainer 
          center={initialCenter} 
          zoom={13} 
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker position={position} setPosition={handlePositionChange} />
        </MapContainer>
        
        <div className="absolute bottom-2 right-2 z-[1000] bg-white/90 backdrop-blur-sm px-2 py-1 rounded border border-slate-200 text-[10px] font-bold text-slate-400">
          Click map to set incident point
        </div>
      </div>
    </div>
  );
}
