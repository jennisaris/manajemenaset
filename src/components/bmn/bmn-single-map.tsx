'use client';

import { useEffect, useMemo, useState } from 'react';
import type { LatLngExpression } from 'leaflet';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import { Check, Copy, Eye, Layers, LocateFixed, MapPin, ZoomIn, ZoomOut } from 'lucide-react';
import type { BmnAssetItem } from '@/lib/types';
import 'leaflet/dist/leaflet.css';

// Referensi koordinat kampus PTN & LLDIKTI untuk fallback lokasi jika GPS belum tercatat
const KNOWN_CAMPUS_COORDINATES: Record<string, [number, number]> = {
  'universitas indonesia': [-6.3608, 106.8272],
  'universitas gadjah mada': [-7.7714, 110.3775],
  'institut teknologi bandung': [-6.8915, 107.6107],
  'institut pertanian bogor': [-6.5596, 106.7253],
  'institut teknologi sepuluh nopember': [-7.2817, 112.7952],
  'universitas airlangga': [-7.2699, 112.7584],
  'universitas brawijaya': [-7.9524, 112.6139],
  'universitas padjadjaran': [-6.9256, 107.7745],
  'universitas diponegoro': [-7.0507, 110.4406],
  'universitas sebelas maret': [-7.5586, 110.8565],
  'universitas negeri yogyakarta': [-7.7747, 110.3862],
  'universitas negeri semarang': [-7.0503, 110.3941],
  'universitas negeri malang': [-7.9627, 112.6186],
  'universitas pendidikan indonesia': [-6.8612, 107.5946],
  'universitas jenderal soedirman': [-7.4096, 109.2448],
  'universitas sultan ageng tirtayasa': [-6.1179, 106.1539],
  'universitas lampung': [-5.3644, 105.2401],
  'universitas sriwijaya': [-3.2197, 104.6486],
  'universitas andalas': [-0.9149, 100.4582],
  'universitas riau': [0.4667, 101.3809],
  'universitas syiah kuala': [5.5708, 95.3671],
  'universitas sumatera utara': [3.5626, 98.6576],
  'universitas tanjungpura': [-0.0553, 109.3454],
  'universitas lambung mangkurat': [-3.2947, 114.5842],
  'universitas mulawarman': [-0.4687, 117.1543],
  'universitas hasanuddin': [-5.1354, 119.4891],
  'universitas sam ratulangi': [1.4552, 124.8291],
  'universitas udayana': [-8.7979, 115.1764],
  'universitas mataram': [-8.5794, 116.0845],
  'universitas cenderawasih': [-2.5925, 140.6698],
  'gedung dikti': [-6.2238, 106.8041],
  'kemdiktisaintek': [-6.2238, 106.8041],
};

function resolveBmnCoordinates(item: BmnAssetItem): {
  center: LatLngExpression;
  hasSpecificGps: boolean;
  satkerFallbackName?: string;
} {
  const lat = item.latitude !== null && item.latitude !== undefined ? Number(item.latitude) : NaN;
  const lng = item.longitude !== null && item.longitude !== undefined ? Number(item.longitude) : NaN;

  if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
    return {
      center: [lat, lng],
      hasSpecificGps: true,
    };
  }

  // Fallback berdasarkan satker
  if (item.nama_satker) {
    const satkerLower = item.nama_satker.toLowerCase();
    for (const [key, coords] of Object.entries(KNOWN_CAMPUS_COORDINATES)) {
      if (satkerLower.includes(key)) {
        return {
          center: coords,
          hasSpecificGps: false,
          satkerFallbackName: item.nama_satker,
        };
      }
    }
  }

  // Default Kemdiktisaintek Senayan Jakarta
  return {
    center: [-6.2238, 106.8041],
    hasSpecificGps: false,
  };
}

function MapController({
  center,
  zoom,
  triggerRecenter,
}: {
  center: LatLngExpression;
  zoom: number;
  triggerRecenter: number;
}) {
  const map = useMap();

  useEffect(() => {
    try {
      // Invalidate size immediately to prevent gray tiles on modal launch
      map.invalidateSize();
      const timer = setTimeout(() => {
        map.invalidateSize();
        map.flyTo(center, zoom, { duration: 0.8 });
      }, 100);
      return () => clearTimeout(timer);
    } catch {
      // Handle unmount safely
    }
  }, [center, map, zoom, triggerRecenter]);

  return null;
}

type BmnSingleMapProps = {
  item: BmnAssetItem;
  categoryTitle: string;
  height?: string;
  onViewDetail?: (item: BmnAssetItem) => void;
};

export default function BmnSingleMap({
  item,
  categoryTitle,
  height = 'h-full',
  onViewDetail,
}: BmnSingleMapProps) {
  const [mapLayer, setMapLayer] = useState<'osm' | 'satellite'>('osm');
  const [recenterCount, setRecenterCount] = useState(0);
  const [copied, setCopied] = useState(false);

  const { center, hasSpecificGps, satkerFallbackName } = useMemo(
    () => resolveBmnCoordinates(item),
    [item]
  );

  const zoom = hasSpecificGps ? 17 : 14;

  const markerColor = useMemo(() => {
    if (item.kondisi === 'Rusak Berat') return '#e11d48';
    if (item.kondisi === 'Rusak Ringan') return '#f59e0b';
    if (categoryTitle.toLowerCase().includes('angkut')) return '#165DFF';
    if (categoryTitle.toLowerCase().includes('tik')) return '#0ea5e9';
    return '#6366f1';
  }, [item.kondisi, categoryTitle]);

  const handleCopyCoordinates = () => {
    const lat = item.latitude ?? (center as [number, number])[0];
    const lng = item.longitude ?? (center as [number, number])[1];
    navigator.clipboard.writeText(`${lat}, ${lng}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`relative w-full ${height} overflow-hidden bg-slate-950`}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
      >
        {mapLayer === 'osm' ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
        ) : (
          <TileLayer
            attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
          />
        )}

        <MapController center={center} zoom={zoom} triggerRecenter={recenterCount} />

        {/* Pulsing Outer Aura */}
        <CircleMarker
          center={center}
          radius={20}
          pathOptions={{
            color: markerColor,
            fillColor: markerColor,
            fillOpacity: 0.22,
            weight: 1.5,
          }}
        />

        {/* Core Marker Point */}
        <CircleMarker
          center={center}
          radius={9}
          pathOptions={{
            color: '#ffffff',
            fillColor: markerColor,
            fillOpacity: 0.95,
            weight: 3,
          }}
        >
          <Popup className="bmn-custom-popup">
            <div className="p-1 text-xs min-w-[240px] max-w-[280px]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 mb-2">
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700">
                  {categoryTitle}
                </span>
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    item.kondisi === 'Rusak Berat'
                      ? 'bg-rose-100 text-rose-700'
                      : item.kondisi === 'Rusak Ringan'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {item.kondisi || 'Baik'}
                </span>
              </div>

              <strong className="block text-sm font-black text-slate-900 leading-tight">
                {item.nama_barang}
              </strong>
              {item.merk && (
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                  Merk/Tipe: {item.merk}
                </p>
              )}

              <div className="mt-2 space-y-1 text-[11px] text-slate-600 border-t border-slate-100 pt-1.5">
                <p>
                  <span className="text-slate-400 font-medium">NUP / Kode:</span>{' '}
                  <strong className="font-mono text-slate-800">
                    {item.nup || '-'} / {item.kode_barang || '-'}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-400 font-medium">Satker:</span>{' '}
                  <strong className="text-sky-700">{item.nama_satker || 'Satker Pusat'}</strong>
                </p>
                {item.alamat_lokasi && (
                  <p>
                    <span className="text-slate-400 font-medium">Lokasi:</span>{' '}
                    <span>{item.alamat_lokasi}</span>
                  </p>
                )}
              </div>

              {onViewDetail && (
                <button
                  type="button"
                  onClick={() => onViewDetail(item)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#165DFF] px-3 py-2 text-xs font-bold text-white shadow-md hover:bg-blue-600 transition cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Lihat Detail Lengkap</span>
                </button>
              )}
            </div>
          </Popup>
        </CircleMarker>
      </MapContainer>

      {/* Floating Alert: Koordinat Default Satker */}
      {!hasSpecificGps && (
        <div className="absolute top-4 left-4 z-[1000] flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-950/80 px-4 py-2.5 text-xs font-semibold text-amber-200 shadow-xl backdrop-blur-md">
          <MapPin className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            Koordinat GPS spesifik belum dicatat.{' '}
            <strong className="text-white">
              {satkerFallbackName ? `Menampilkan area kampus ${satkerFallbackName}` : 'Menampilkan area Senayan, Jakarta'}
            </strong>.
          </span>
        </div>
      )}

      {/* Floating HUD Controls (Kanan Atas) */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col items-end gap-2">
        {/* Layer Switcher */}
        <div className="flex items-center rounded-2xl border border-slate-700/80 bg-slate-900/90 p-1 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMapLayer('osm')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              mapLayer === 'osm'
                ? 'bg-[#165DFF] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Peta Jalan</span>
          </button>
          <button
            type="button"
            onClick={() => setMapLayer('satellite')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              mapLayer === 'satellite'
                ? 'bg-[#165DFF] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Satelit</span>
          </button>
        </div>

        {/* Recenter & Coordinates Badge */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRecenterCount((c) => c + 1)}
            title="Pusatkan Kembali ke Lokasi Aset"
            className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-900/90 text-slate-300 shadow-xl backdrop-blur-md hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <LocateFixed className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleCopyCoordinates}
            title="Salin Koordinat GPS"
            className="flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs font-mono font-bold text-slate-300 shadow-xl backdrop-blur-md hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-sans">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  {item.latitude !== null && item.latitude !== undefined
                    ? `${Number(item.latitude).toFixed(5)}, ${Number(item.longitude).toFixed(5)}`
                    : 'Salin Koordinat'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
