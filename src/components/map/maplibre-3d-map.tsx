'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Box, Compass, Globe, Layers, Orbit, RotateCcw } from 'lucide-react';
import type { Asset, AssetIssue, Utilization } from '@/lib/types';
import { formatArea, polygonAreaM2 } from '@/lib/geo';
import { getIssueCategory, issueCategoryColors } from '@/lib/issue-category';
import { getAssetDisplayName } from '@/lib/satker-utils';

const OPENFREEMAP_3D_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const ESRI_SATELLITE_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const MAPLIBRE_WORKER_URL = '/maplibre-gl-worker.js';
const INDONESIA_CENTER: [number, number] = [118.0148634, -2.548926];

export type MapLibre3DMapProps = {
  assets: Asset[];
  utilizations?: Utilization[];
  issues?: AssetIssue[];
  focusAsset?: Asset | null;
  focusUtilization?: Utilization | null;
  heightClass?: string;
  onViewDetail?: (asset: Asset) => void;
  showDashboardLink?: boolean;
  onFallback2D?: () => void;
};

function getAssetColor(asset: Asset, issue?: AssetIssue): string {
  if (issue) return issueCategoryColors[getIssueCategory(issue)];
  if (asset.active_issue_category) return issueCategoryColors[asset.active_issue_category];
  if (asset.has_active_issue) return issueCategoryColors.perkara_hukum;
  if (asset.has_active_utilization) return '#0ea5e9';
  if (asset.verification_status === 'menunggu_verifikasi') return '#94a3b8';
  return asset.asset_type === 'land' ? '#10b981' : '#165dff';
}

function getAssetLngLat(asset?: Asset | null): [number, number] | null {
  if (!asset) return null;
  if (
    asset.latitude !== null &&
    asset.longitude !== null &&
    Number.isFinite(Number(asset.latitude)) &&
    Number.isFinite(Number(asset.longitude))
  ) {
    return [Number(asset.longitude), Number(asset.latitude)];
  }
  if (asset.geometry_geojson?.type === 'Polygon') {
    const ring = asset.geometry_geojson.coordinates[0];
    if (ring && ring.length > 0) {
      const [lng, lat] = ring[0];
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        return [lng, lat];
      }
    }
  }
  return null;
}

function buildAssetPopupDom(
  asset: Asset,
  options: { onViewDetail?: (asset: Asset) => void; showDashboardLink?: boolean }
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'p-1 text-xs text-slate-900 min-w-[200px]';

  const title = document.createElement('strong');
  title.className = 'block font-bold text-slate-900 text-sm leading-snug';
  title.textContent = getAssetDisplayName(asset);
  container.appendChild(title);

  const code = document.createElement('span');
  code.className = 'block text-slate-500 font-mono text-[11px] mt-0.5';
  code.textContent = `${asset.asset_code} • ${asset.asset_type === 'land' ? 'Tanah' : 'Bangunan'}`;
  container.appendChild(code);

  const campus = document.createElement('p');
  campus.className = 'mt-1.5 font-semibold text-sky-700';
  campus.textContent = asset.campus_name || asset.nama_satker || 'Kampus Utama';
  container.appendChild(campus);

  const address = document.createElement('p');
  address.className = 'text-slate-600 mt-0.5';
  address.textContent = asset.alamat || asset.address || 'Alamat belum diisi';
  container.appendChild(address);

  if (asset.geometry_geojson?.type === 'Polygon') {
    const area = polygonAreaM2(asset.geometry_geojson as GeoJSON.Polygon);
    if (area !== null && area > 0) {
      const areaEl = document.createElement('p');
      areaEl.className = 'mt-1 text-[11px] font-semibold text-emerald-700';
      areaEl.textContent = `Luas Polygon: ${formatArea(area)}`;
      container.appendChild(areaEl);
    }
  }

  if (options.onViewDetail) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mt-2 inline-flex items-center gap-1 rounded-full bg-[#165DFF] px-3 py-1 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer';
    btn.textContent = 'Lihat Detail & Slideshow →';
    btn.addEventListener('click', () => options.onViewDetail?.(asset));
    container.appendChild(btn);
  } else if (options.showDashboardLink) {
    const link = document.createElement('a');
    link.href = '/#asset-list';
    link.className = 'mt-2 inline-flex items-center gap-1 font-bold text-[#165DFF] hover:underline';
    link.textContent = 'Lihat Detail & Slideshow →';
    container.appendChild(link);
  }

  return container;
}

function buildUtilizationPopupDom(item: Utilization): HTMLElement {
  const container = document.createElement('div');
  container.className = 'p-1 text-xs text-slate-900 min-w-[180px]';

  const title = document.createElement('strong');
  title.className = 'block font-bold text-slate-900 text-sm';
  title.textContent = item.third_party_name;
  container.appendChild(title);

  const typeLine = document.createElement('p');
  typeLine.className = 'mt-1 text-slate-600';
  typeLine.textContent = `Pemanfaatan: ${item.utilization_type.replaceAll('_', ' ')}`;
  container.appendChild(typeLine);

  const areaLine = document.createElement('p');
  areaLine.className = 'text-slate-600';
  areaLine.textContent = `Luas: ${formatArea(item.utilized_area_m2)}`;
  container.appendChild(areaLine);

  const statusLine = document.createElement('p');
  statusLine.className = 'font-semibold text-amber-700 mt-0.5';
  statusLine.textContent = `Status: ${item.status.replaceAll('_', ' ')}`;
  container.appendChild(statusLine);

  return container;
}

export default function MapLibre3DMap({
  assets,
  utilizations = [],
  issues = [],
  focusAsset = null,
  focusUtilization = null,
  heightClass = 'h-full',
  onViewDetail,
  showDashboardLink = false,
  onFallback2D,
}: MapLibre3DMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const orbitFrameRef = useRef<number | null>(null);
  const onViewDetailRef = useRef(onViewDetail);

  useEffect(() => {
    onViewDetailRef.current = onViewDetail;
  }, [onViewDetail]);

  const [is3D, setIs3D] = useState(true);
  const [basemap, setBasemap] = useState<'vector' | 'satellite'>('vector');
  const [isOrbiting, setIsOrbiting] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const activeIssueByAsset = useMemo(
    () =>
      new Map(
        issues
          .filter((item): item is AssetIssue & { asset_id: number } => item.status !== 'selesai' && item.asset_id != null)
          .map((item) => [item.asset_id, item])
      ),
    [issues]
  );

  const assetById = useMemo(() => new Map(assets.map((asset) => [asset.id, asset])), [assets]);
  const utilizationById = useMemo(() => new Map(utilizations.map((item) => [item.id, item])), [utilizations]);

  const initialTarget = useMemo(() => {
    const focusCoords = getAssetLngLat(focusAsset);
    if (focusCoords) {
      return { center: focusCoords, zoom: 17.2, pitch: 58, bearing: -18, hasFocus: true };
    }
    if (focusUtilization?.geometry_geojson?.type === 'Polygon') {
      const first = focusUtilization.geometry_geojson.coordinates[0]?.[0];
      if (first && Number.isFinite(first[0]) && Number.isFinite(first[1])) {
        return { center: [first[0], first[1]] as [number, number], zoom: 17.2, pitch: 58, bearing: -18, hasFocus: true };
      }
    }
    return { center: INDONESIA_CENTER, zoom: 4.8, pitch: 35, bearing: 0, hasFocus: false };
  }, [focusAsset, focusUtilization]);

  const geoJsonData = useMemo(() => {
    const polygonFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
    const pointFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];

    for (const asset of assets) {
      const isFocused = Boolean(focusAsset && asset.id === focusAsset.id);
      const color = isFocused ? '#7c3aed' : getAssetColor(asset, activeIssueByAsset.get(asset.id));

      if (asset.geometry_geojson?.type === 'Polygon') {
        polygonFeatures.push({
          type: 'Feature',
          geometry: asset.geometry_geojson as GeoJSON.Polygon,
          properties: {
            id: asset.id,
            name: getAssetDisplayName(asset),
            asset_type: asset.asset_type,
            color,
            height: asset.asset_type === 'building' ? (isFocused ? 28 : 18) : 1.5,
            isFocused,
          },
        });
      }

      if (
        asset.latitude !== null &&
        asset.longitude !== null &&
        Number.isFinite(Number(asset.latitude)) &&
        Number.isFinite(Number(asset.longitude))
      ) {
        pointFeatures.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [Number(asset.longitude), Number(asset.latitude)],
          },
          properties: {
            id: asset.id,
            name: getAssetDisplayName(asset),
            asset_type: asset.asset_type,
            color,
            isFocused,
          },
        });
      }
    }

    const utilizationFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
    for (const item of utilizations) {
      if (item.geometry_geojson?.type !== 'Polygon') continue;
      const isActive = Boolean(focusUtilization && item.id === focusUtilization.id);
      utilizationFeatures.push({
        type: 'Feature',
        geometry: item.geometry_geojson as GeoJSON.Polygon,
        properties: {
          id: item.id,
          color: isActive ? '#7c3aed' : '#f59e0b',
          isActive,
        },
      });
    }

    return {
      polygons: { type: 'FeatureCollection', features: polygonFeatures } as GeoJSON.FeatureCollection,
      points: { type: 'FeatureCollection', features: pointFeatures } as GeoJSON.FeatureCollection,
      utilizations: { type: 'FeatureCollection', features: utilizationFeatures } as GeoJSON.FeatureCollection,
    };
  }, [assets, utilizations, activeIssueByAsset, focusAsset, focusUtilization]);

  function stopOrbit() {
    if (orbitFrameRef.current !== null) {
      cancelAnimationFrame(orbitFrameRef.current);
      orbitFrameRef.current = null;
    }
    setIsOrbiting(false);
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: maplibregl.Map;
    try {
      if (typeof maplibregl.setWorkerUrl === 'function') {
        maplibregl.setWorkerUrl(MAPLIBRE_WORKER_URL);
      }
      map = new maplibregl.Map({
        container,
        style: OPENFREEMAP_3D_STYLE,
        center: initialTarget.center,
        zoom: initialTarget.zoom,
        pitch: initialTarget.pitch,
        bearing: initialTarget.bearing,
        maxPitch: 75,
        attributionControl: { compact: true },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Browser tidak mendukung WebGL untuk peta 3D.';
      queueMicrotask(() => setWebglError(message));
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    const handleLoad = () => {
      // Optional Esri World Imagery Satellite layer (inserted beneath 3D buildings & labels)
      const styleLayers = map.getStyle()?.layers ?? [];
      const firstOverlayLayer = styleLayers.find(
        (layer) => layer.type === 'fill-extrusion' || layer.type === 'symbol'
      );

      map.addSource('smartdikti-esri-satellite', {
        type: 'raster',
        tiles: [ESRI_SATELLITE_TILES],
        tileSize: 256,
        maxzoom: 19,
        attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
      });

      map.addLayer(
        {
          id: 'smartdikti-esri-satellite-layer',
          type: 'raster',
          source: 'smartdikti-esri-satellite',
          layout: {
            visibility: 'none',
          },
          paint: {
            'raster-opacity': 1,
          },
        },
        firstOverlayLayer?.id
      );

      // Asset Polygons (3D Extrusion for buildings, subtle elevation for land)
      map.addSource('smartdikti-asset-polygons', {
        type: 'geojson',
        data: geoJsonData.polygons,
      });

      map.addLayer({
        id: 'smartdikti-polygons-3d',
        type: 'fill-extrusion',
        source: 'smartdikti-asset-polygons',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': ['case', ['boolean', ['get', 'isFocused'], false], 0.86, 0.72],
        },
      });

      map.addLayer({
        id: 'smartdikti-polygons-outline',
        type: 'line',
        source: 'smartdikti-asset-polygons',
        paint: {
          'line-color': '#ffffff',
          'line-width': ['case', ['boolean', ['get', 'isFocused'], false], 3, 1.5],
          'line-opacity': 0.9,
        },
      });

      // Utilizations Polygons
      map.addSource('smartdikti-utilizations', {
        type: 'geojson',
        data: geoJsonData.utilizations,
      });

      map.addLayer({
        id: 'smartdikti-utilizations-3d',
        type: 'fill-extrusion',
        source: 'smartdikti-utilizations',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': 4,
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': ['case', ['boolean', ['get', 'isActive'], false], 0.55, 0.35],
        },
      });

      map.addLayer({
        id: 'smartdikti-utilizations-outline',
        type: 'line',
        source: 'smartdikti-utilizations',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 2.5,
          'line-dasharray': [3, 2],
        },
      });

      // Asset Points
      map.addSource('smartdikti-asset-points', {
        type: 'geojson',
        data: geoJsonData.points,
      });

      map.addLayer({
        id: 'smartdikti-points-circle',
        type: 'circle',
        source: 'smartdikti-asset-points',
        paint: {
          'circle-radius': ['case', ['boolean', ['get', 'isFocused'], false], 11, 7],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': ['case', ['boolean', ['get', 'isFocused'], false], 3, 2],
          'circle-opacity': 0.95,
        },
      });

      const interactiveLayers = ['smartdikti-points-circle', 'smartdikti-polygons-3d', 'smartdikti-utilizations-3d'];
      for (const layerId of interactiveLayers) {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      }

      const openAssetPopup = (e: maplibregl.MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        const id = Number(feature?.properties?.id);
        const asset = assetById.get(id);
        if (!asset) return;

        popupRef.current?.remove();
        const dom = buildAssetPopupDom(asset, {
          onViewDetail: onViewDetailRef.current,
          showDashboardLink,
        });
        popupRef.current = new maplibregl.Popup({ offset: 14, maxWidth: '300px' })
          .setLngLat(e.lngLat)
          .setDOMContent(dom)
          .addTo(map);
      };

      map.on('click', 'smartdikti-points-circle', openAssetPopup);
      map.on('click', 'smartdikti-polygons-3d', openAssetPopup);

      map.on('click', 'smartdikti-utilizations-3d', (e: maplibregl.MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        const id = Number(feature?.properties?.id);
        const item = utilizationById.get(id);
        if (!item) return;

        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ offset: 14, maxWidth: '280px' })
          .setLngLat(e.lngLat)
          .setDOMContent(buildUtilizationPopupDom(item))
          .addTo(map);
      });

      // Stop orbit if user interacts manually
      map.on('mousedown', () => stopOrbit());
      map.on('touchstart', () => stopOrbit());

      setMapReady(true);
    };

    map.on('load', handleLoad);

    return () => {
      stopOrbit();
      popupRef.current?.remove();
      popupRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // Initialize map instance once per target/style lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTarget.center[0], initialTarget.center[1], initialTarget.zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const polygonSrc = map.getSource('smartdikti-asset-polygons') as maplibregl.GeoJSONSource | undefined;
    const pointSrc = map.getSource('smartdikti-asset-points') as maplibregl.GeoJSONSource | undefined;
    const utilSrc = map.getSource('smartdikti-utilizations') as maplibregl.GeoJSONSource | undefined;
    polygonSrc?.setData(geoJsonData.polygons);
    pointSrc?.setData(geoJsonData.points);
    utilSrc?.setData(geoJsonData.utilizations);
  }, [geoJsonData, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('smartdikti-esri-satellite-layer')) {
      map.setLayoutProperty(
        'smartdikti-esri-satellite-layer',
        'visibility',
        basemap === 'satellite' ? 'visible' : 'none'
      );
    }
  }, [basemap, mapReady]);

  function handleTogglePitch(next3D: boolean) {
    stopOrbit();
    setIs3D(next3D);
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      pitch: next3D ? (initialTarget.hasFocus ? 58 : 38) : 0,
      bearing: next3D ? (initialTarget.hasFocus ? -18 : 0) : 0,
      duration: 650,
    });
  }

  function handleToggleOrbit() {
    const map = mapRef.current;
    if (!map) return;
    if (isOrbiting) {
      stopOrbit();
      return;
    }
    setIsOrbiting(true);
    setIs3D(true);
    if (map.getPitch() < 45) {
      map.easeTo({ pitch: 60, duration: 500 });
    }
    const rotate = () => {
      const currentMap = mapRef.current;
      if (!currentMap) return;
      currentMap.rotateTo((currentMap.getBearing() + 0.35) % 360, { duration: 0 });
      orbitFrameRef.current = requestAnimationFrame(rotate);
    };
    orbitFrameRef.current = requestAnimationFrame(rotate);
  }

  function handleResetCamera() {
    stopOrbit();
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: initialTarget.center,
      zoom: initialTarget.zoom,
      pitch: is3D ? initialTarget.pitch : 0,
      bearing: is3D ? initialTarget.bearing : 0,
      duration: 850,
    });
  }

  if (webglError) {
    return (
      <div className={`flex ${heightClass} w-full flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-center text-white`}>
        <p className="text-sm font-bold text-amber-300">Peta 3D WebGL tidak dapat dimuat</p>
        <p className="max-w-md text-xs text-slate-400">{webglError}</p>
        {onFallback2D && (
          <button
            type="button"
            onClick={onFallback2D}
            className="rounded-full bg-[#165DFF] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 transition cursor-pointer"
          >
            Gunakan Peta 2D (Leaflet)
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} overflow-hidden bg-slate-950`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* 3D Interactive Controls Overlay */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-900/85 p-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleTogglePitch(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 transition cursor-pointer ${
              is3D ? 'bg-[#165DFF] text-white shadow-sm' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Box className="h-3.5 w-3.5" /> 3D
          </button>
          <button
            type="button"
            onClick={() => handleTogglePitch(false)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 transition cursor-pointer ${
              !is3D ? 'bg-[#165DFF] text-white shadow-sm' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> 2D Datar
          </button>

          <span className="mx-0.5 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => setBasemap((prev) => (prev === 'vector' ? 'satellite' : 'vector'))}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 transition cursor-pointer ${
              basemap === 'satellite'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/15'
            }`}
            title="Ganti lapisan peta antara Vector 3D dan Satelit 3D (Esri)"
          >
            <Globe className="h-3.5 w-3.5" /> {basemap === 'satellite' ? 'Satelit 3D' : 'Vector 3D'}
          </button>

          {initialTarget.hasFocus && (
            <button
              type="button"
              onClick={handleToggleOrbit}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 transition cursor-pointer ${
                isOrbiting
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/15'
              }`}
              title="Putar kamera mengelilingi lokasi aset 360°"
            >
              <Orbit className="h-3.5 w-3.5" /> {isOrbiting ? 'Stop Orbit' : 'Orbit 360°'}
            </button>
          )}

          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-slate-200 hover:bg-white/15 transition cursor-pointer"
            title="Reset posisi & sudut kamera"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>

        <div className="pointer-events-auto hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/75 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
          <Compass className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span>Klik kanan + geser (atau Ctrl + drag) untuk memutar & memiringkan kamera 3D</span>
        </div>
      </div>

      {!mapReady && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs">
          <div className="flex items-center gap-2.5 rounded-2xl border border-sky-500/30 bg-slate-900/95 px-4 py-2.5 text-xs font-bold text-sky-300 shadow-lg">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
            Memuat Peta 3D Interaktif...
          </div>
        </div>
      )}
    </div>
  );
}
