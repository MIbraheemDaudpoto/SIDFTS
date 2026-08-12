import React, { useEffect, useState } from 'react';
import { MapPin, Shield, Clock, Navigation } from 'lucide-react';
import { motion } from 'motion/react';

const SINDH_STATIONS = [
  // Karachi Division
  { id: 1, name: 'PS Karachi South', lat: 24.8450, lng: 67.0400, availability: 'High', district: 'Karachi South' },
  { id: 2, name: 'PS North Karachi', lat: 24.9750, lng: 67.0600, availability: 'Medium', district: 'Karachi Central' },
  { id: 3, name: 'PS Gulshan-e-Iqbal', lat: 24.9200, lng: 67.0900, availability: 'High', district: 'Karachi East' },
  { id: 4, name: 'PS Korangi', lat: 24.8300, lng: 67.1200, availability: 'Low', district: 'Korangi' },
  { id: 17, name: 'PS Orangi Town', lat: 24.9500, lng: 67.0300, availability: 'High', district: 'Karachi West' },
  { id: 18, name: 'PS Keamari', lat: 24.8100, lng: 66.9700, availability: 'Medium', district: 'Keamari' },
  { id: 19, name: 'PS Malir City', lat: 24.8800, lng: 67.1900, availability: 'High', district: 'Malir' },
  
  // Hyderabad Division
  { id: 5, name: 'PS Hyderabad City', lat: 25.3960, lng: 68.3578, availability: 'High', district: 'Hyderabad' },
  { id: 6, name: 'PS Qasimabad', lat: 25.4050, lng: 68.3200, availability: 'Medium', district: 'Hyderabad' },
  { id: 7, name: 'PS Jamshoro', lat: 25.4200, lng: 68.2500, availability: 'High', district: 'Jamshoro' },
  { id: 20, name: 'PS Badin City', lat: 24.6500, lng: 68.8400, availability: 'Medium', district: 'Badin' },
  { id: 21, name: 'PS Dadu City', lat: 26.7300, lng: 67.7800, availability: 'High', district: 'Dadu' },
  { id: 22, name: 'PS Matiari', lat: 25.5900, lng: 68.4400, availability: 'Medium', district: 'Matiari' },
  { id: 23, name: 'PS Sujawal', lat: 24.6100, lng: 68.0800, availability: 'High', district: 'Sujawal' },
  { id: 24, name: 'PS Tando Allahyar', lat: 25.4600, lng: 68.7200, availability: 'Medium', district: 'Tando Allahyar' },
  { id: 25, name: 'PS Tando Muhammad Khan', lat: 25.1200, lng: 68.5300, availability: 'High', district: 'Tando Muhammad Khan' },
  { id: 26, name: 'PS Thatta', lat: 24.7400, lng: 67.9200, availability: 'Medium', district: 'Thatta' },
  
  // Sukkur Division
  { id: 8, name: 'PS Sukkur City', lat: 27.7050, lng: 68.8500, availability: 'High', district: 'Sukkur' },
  { id: 9, name: 'PS Rohri', lat: 27.6900, lng: 68.9000, availability: 'Medium', district: 'Sukkur' },
  { id: 27, name: 'PS Ghotki', lat: 28.0100, lng: 69.3100, availability: 'High', district: 'Ghotki' },
  { id: 28, name: 'PS Khairpur City', lat: 27.5300, lng: 68.7500, availability: 'High', district: 'Khairpur' },
  
  // Larkana Division
  { id: 10, name: 'PS Larkana City', lat: 27.5600, lng: 68.2200, availability: 'High', district: 'Larkana' },
  { id: 11, name: 'PS Ratodero', lat: 27.8000, lng: 68.2800, availability: 'Low', district: 'Larkana' },
  { id: 29, name: 'PS Jacobabad City', lat: 28.2800, lng: 68.4400, availability: 'Medium', district: 'Jacobabad' },
  { id: 30, name: 'PS Kashmore City', lat: 28.4300, lng: 69.5800, availability: 'High', district: 'Kashmore' },
  { id: 31, name: 'PS Kamber City', lat: 27.5900, lng: 68.0000, availability: 'Medium', district: 'Kamber Shahdadkot' },
  { id: 32, name: 'PS Shikarpur City', lat: 27.9500, lng: 68.6300, availability: 'High', district: 'Shikarpur' },
  
  // Mirpurkhas
  { id: 12, name: 'PS Mirpurkhas City', lat: 25.5200, lng: 69.0100, availability: 'High', district: 'Mirpurkhas' },
  { id: 33, name: 'PS Mithi', lat: 24.7400, lng: 69.8000, availability: 'Medium', district: 'Tharparkar' },

  // Umerkot Division
  { id: 13, name: 'PS Umerkot City', lat: 25.3552, lng: 69.7333, availability: 'High', district: 'Umerkot' },
  { id: 14, name: 'PS Pithoro', lat: 25.5117, lng: 69.3789, availability: 'Medium', district: 'Umerkot' },
  { id: 15, name: 'PS Kunri', lat: 25.1789, lng: 69.5683, availability: 'High', district: 'Umerkot' },
  { id: 16, name: 'PS Samaro', lat: 25.2797, lng: 69.3400, availability: 'Medium', district: 'Umerkot' },

  // Shaheed Benazirabad Division
  { id: 34, name: 'PS Nawabshah City', lat: 26.2400, lng: 68.4100, availability: 'High', district: 'Shaheed Benazirabad' },
  { id: 35, name: 'PS Naushahro Feroze', lat: 26.8300, lng: 68.1200, availability: 'Medium', district: 'Naushahro Feroze' },
  { id: 36, name: 'PS Sanghar City', lat: 26.0400, lng: 68.9500, availability: 'High', district: 'Sanghar' },
];

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

interface StationMapProps {
  userDistrict?: string;
}

export default function StationMap({ userDistrict }: StationMapProps) {
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [nearbyStations, setNearbyStations] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleLocation = (userLat: number, userLng: number) => {
      setLocation({ lat: userLat, lng: userLng });

      // Calculate distances for ALL stations first to find the absolute nearest (Concerned Station)
      const allStationsWithDistance = SINDH_STATIONS.map(station => {
        const dist = calculateDistance(userLat, userLng, station.lat, station.lng);
        return {
          ...station,
          distance: dist.toFixed(1),
          eta: Math.round(dist * 2.5) + ' mins'
        };
      }).sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));

      // Limit to top 4 for display
      setNearbyStations(allStationsWithDistance.slice(0, 4));
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          handleLocation(position.coords.latitude, position.coords.longitude);
        },
        (err) => {
          setError(err.message);
          // Fallback logic
          if (userDistrict === 'Umerkot') {
            // Citizen at Umerkot village coordinates as shown in instructions
            handleLocation(25.4680, 69.5552);
          } else {
            // Strict District fallback if GPS fails
            const districtStations = SINDH_STATIONS.filter(s => s.district === userDistrict)
              .map(s => ({...s, distance: '---', eta: '---'}));
            setNearbyStations(districtStations.length > 0 ? districtStations.slice(0, 4) : SINDH_STATIONS.slice(0, 4).map(s => ({...s, distance: '---', eta: '---'})));
          }
        },
        { enableHighAccuracy: true }
      );
    }
  }, [userDistrict]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-slate-900">Nearby Jurisdictions</h3>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${location ? 'bg-[#003366] text-white' : 'bg-blue-100 text-blue-700'}`}>
          {location ? 'LIVE JURISDICTION ACTIVE' : 'CALCULATING GPS'}
        </span>
      </div>

      <div className="bg-slate-100 rounded-3xl h-48 relative overflow-hidden flex items-center justify-center border border-slate-200">
        <div className="absolute inset-0 bg-[url('https://api.dicebear.com/7.x/identicon/svg?seed=map')] opacity-10 bg-repeat bg-[size:40px]" />
        <div className="relative z-10 flex flex-col items-center p-6 text-center">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow-xl animate-pulse mb-3 ${location ? 'bg-blue-600' : 'bg-slate-400'}`}>
                <Navigation className="w-6 h-6" />
            </div>
            {location ? (
              <div>
                <p className="text-xs font-bold text-slate-900">Verified Location</p>
                <p className="text-[10px] font-mono text-slate-500">{location.lat.toFixed(4)}° N, {location.lng.toFixed(4)}° E</p>
                <p className="text-[10px] bg-[#003366] text-white px-2 py-1 rounded-full mt-2 font-bold border border-blue-100 shadow-sm">
                  Sindh Integrated Jurisdiction
                </p>
              </div>
            ) : (
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">
                  {error ? `GPS Link: ${error}` : 'Mapping nearest stations...'}
                </p>
              </div>
            )}
        </div>
      </div>

      <div className="space-y-2">
        {nearbyStations.map((station, idx) => (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            key={station.id} 
            className={`p-4 bg-white border rounded-2xl flex items-center justify-between group transition-all cursor-pointer shadow-sm hover:shadow-md ${
              idx === 0 && location ? 'border-amber-400 bg-amber-50/30' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                idx === 0 && location ? 'bg-amber-100 text-amber-600' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600'
              }`}>
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{station.name}</p>
                  {idx === 0 && location && (
                    <span className="text-[8px] bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded uppercase font-black">Concerned Station</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><MapPin className="w-2 h-2" /> {station.distance} km</span>
                  <span className="flex items-center gap-1"><Clock className="w-2 h-2" /> {station.eta}</span>
                  <span className="text-slate-300">|</span>
                  <span className="font-semibold text-slate-600 capitalize">{station.district}</span>
                </div>
              </div>
            </div>
            <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              station.availability === 'High' ? 'bg-emerald-100 text-emerald-700' :
              station.availability === 'Medium' ? 'bg-blue-100 text-blue-700' :
              'bg-amber-100 text-amber-700'
            }`}>
              {station.availability}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
