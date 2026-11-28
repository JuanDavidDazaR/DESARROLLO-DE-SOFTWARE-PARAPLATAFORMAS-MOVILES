import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { CATEGORY_META } from './types';

const CENTRO_POR_DEFECTO = [3.4516, -76.532]; // Cali
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; OpenStreetMap';

const iconosPin = {};
const pinIcon = (categoria) => {
  if (!iconosPin[categoria]) {
    iconosPin[categoria] = L.divIcon({
      className: 'kampus-pin',
      html: `<span class="flex size-9 items-center justify-center rounded-full rounded-br-none rotate-45 border-[3px] border-card shadow-soft ${CATEGORY_META[categoria].dot}"><span class="size-2.5 rounded-full bg-card"></span></span>`,
      iconSize: [36, 36],
      iconAnchor: [18, 34],
    });
  }
  return iconosPin[categoria];
};

const meIcon = L.divIcon({
  className: 'kampus-pin',
  html: `<span class="relative block size-5"><span class="absolute -inset-2 rounded-full bg-info/40 animate-ka-pulse"></span><span class="relative block size-5 rounded-full border-[3px] border-card bg-info shadow-soft"></span></span>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const MapController = ({ position, compact }) => {
  const map = useMap();

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 250);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    if (position) {
      map.flyTo(
        [position.latitude, position.longitude],
        compact ? 16 : 18,
        { duration: 0.8 }
      );
    }
  }, [map, position, compact]);

  return null;
};

const MapView = ({ reports = [], onSelect, position, compact = false, showUser = true }) => {
  return (
    <div id={compact ? undefined : 'map'} className="absolute inset-0 z-0 overflow-hidden">
      <MapContainer
        center={CENTRO_POR_DEFECTO}
        zoom={compact ? 16 : 15}
        zoomControl={false}
        dragging={!compact}
        scrollWheelZoom={!compact}
        doubleClickZoom={!compact}
        touchZoom={!compact}
        className="h-full w-full"
      >
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        <MapController position={position} compact={compact} />

        {reports.map((r) => (
          <Marker
            key={r.id}
            position={[r.lat, r.lng]}
            icon={pinIcon(r.category)}
            eventHandlers={onSelect ? { click: () => onSelect(r) } : undefined}
          />
        ))}

        {showUser && position && (
          <Marker
            position={[position.latitude, position.longitude]}
            icon={meIcon}
            interactive={false}
          />
        )}
      </MapContainer>
    </div>
  );
};

export default MapView;
