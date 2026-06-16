/// <reference types="google.maps" />

import { useRef, useState, useEffect } from "react";
import { useGoogleMaps, CLEAN_MAP_STYLE } from "@/hooks/useGoogleMaps";
import { MIN_ZOOM, MAX_ZOOM, PROVIDER_TYPE_ICONS, CRAFT_ICONS, DOT_COLORS } from "@/lib/mapData";
import ZoomControls from "./ZoomControls";
import PersonaFilterTerminal from "./PersonaFilterTerminal";
import DotCardPanel from "./DotCardPanel";
import type { UserProfile } from "@/lib/phoneAuth";
import type { ChatFilters } from "@/components/chat/PersonaChat";
import { usePersonaConnections, type PersonaConnStatus } from "@/hooks/usePersonaConnections";

const BLUE = "#3B82F6";

interface Dot {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  icon?: string;
  nature_of_job?: string;
  business_sector?: string;
  hiring_manager_name?: string;
  contact?: string;
  job_role_salary?: string;
  [key: string]: any;
}

interface Props {
  profile: UserProfile;
  filters: ChatFilters;
  dots: Dot[];
  filteredDots: Dot[];
  activeFilters: ChatFilters;
  onFiltersChange: (f: ChatFilters) => void;
  entityLabel: string;
  isSeeker: boolean;
}

const ICON_SVGS: Record<string, string> = {
  bank: `<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a6 6 0 0 0 0-5H6"/>`,
  government: `<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7 12 2"/>`,
  compliance: `<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>`,
  market: `<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>`,
  logistics: `<rect x="1" y="3" width="15" height="13" rx="1"/><path d="m16 8 5 0 2 5v4h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>`,
  training: `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 6 3 6 3s3 0 6-3v-5"/>`,
  handicraft: `<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>`,
  agro: `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
  expert: `<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>`,
  silk: `<path d="M6 4h12v16H6z"/><path d="M6 8h12M6 12h12M6 16h12"/><path d="M9 4v16M15 4v16"/>`,
  brocade: `<path d="M12 2 16 6 12 10 8 6z"/><path d="M12 14 16 18 12 22 8 18z"/><path d="M2 12 6 8 10 12 6 16z"/><path d="M14 12 18 8 22 12 18 16z"/>`,
  jamdani: `<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="2"/><circle cx="12" cy="20" r="2"/><circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/>`,
  munga: `<ellipse cx="12" cy="12" rx="5" ry="9"/><path d="M7 8h10M7 12h10M7 16h10"/>`,
  zari: `<path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8 5.8 21.3l2.4-7.4L2 9.4h7.6z"/>`,
  furnishing: `<path d="M3 12v6h18v-6"/><path d="M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="M5 18v2M19 18v2"/>`,
  tanchoi: `<path d="M3 8c3-3 6 3 9 0s6 3 9 0"/><path d="M3 14c3-3 6 3 9 0s6 3 9 0"/>`,
  default: `<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>`,
};

function createDotMarker(name: string, iconKey: string, status: PersonaConnStatus | null, color: string): HTMLElement {
  const iconMap: Record<string, string> = {
    "government": "government",
    "bank": "bank",
    "training": "training",
    "logistics": "logistics",
    "compliance": "compliance",
    "market": "market",
    "handicraft": "handicraft",
    "agro": "agro",
    "expert": "expert",
    "silk": "silk",
    "brocade": "brocade",
    "jamdani": "jamdani",
    "munga": "munga",
    "zari": "zari",
    "furnishing": "furnishing",
    "tanchoi": "tanchoi",
    "briefcase": "default",
    "default": "default",
  };
  const resolvedKey = iconMap[(iconKey || "").trim().toLowerCase()] || "default";
  const svgInner = ICON_SVGS[resolvedKey] || ICON_SVGS.default;

  const opacity = status === "declined" ? "0.5" : "1";
  let badge = "";
  if (status === "shortlisted") {
    badge = `<div style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:${color};border:2px solid white;display:flex;align-items:center;justify-content:center;">
      <svg width="8" height="8" viewBox="0 0 24 24" fill="white"><polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"/></svg>
    </div>`;
  } else if (status === "pending") {
    badge = `<div style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:${color};border:2px solid white;display:flex;align-items:center;justify-content:center;">
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
    </div>`;
  } else if (status === "accepted") {
    badge = `<div style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:#16A34A;border:2px solid white;display:flex;align-items:center;justify-content:center;">
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
    </div>`;
  }
  const el = document.createElement("div");
  el.innerHTML = `<div style="position:relative;cursor:pointer;opacity:${opacity};">
    <div style="width:44px;height:44px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;border:2.5px solid white;">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        ${svgInner}
      </svg>
    </div>
    ${badge}
  </div>`;
  return el.firstElementChild as HTMLElement;
}


const PersonaMap = ({ profile, filters, dots, filteredDots, activeFilters, onFiltersChange, entityLabel, isSeeker }: Props) => {
  const { ready: mapsReady, error: mapsError } = useGoogleMaps();
  const { getConnectionStatus, allConnections } = usePersonaConnections(profile.phone);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [selectedDot, setSelectedDot] = useState<Dot | null>(null);
  const [dotScreenPos, setDotScreenPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current || !mapsReady) return;
    const g = (window as any).google;
    if (!g?.maps) return;
    const map = new g.maps.Map(mapRef.current, {
      center: { lat: profile.lat, lng: profile.lng },
      zoom: 13,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      disableDefaultUI: true,
      zoomControl: false,
      styles: CLEAN_MAP_STYLE,
      gestureHandling: "greedy",
      mapId: "persona_map_id",
    });
    mapInstance.current = map;
    setMapReady(true);

    const locContent = document.createElement("div");
    locContent.innerHTML = `<div style="position:relative;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(66,133,244,0.15);animation:pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite;"></div>
      <div style="width:16px;height:16px;border-radius:50%;background:#4285F4;border:2.5px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></div>
    </div>`;
    new g.maps.marker.AdvancedMarkerElement({
      map,
      position: { lat: profile.lat, lng: profile.lng },
      content: locContent.firstElementChild as HTMLElement,
      zIndex: 9999,
    });
  }, [mapsReady]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !mapReady) return;
    const g = (window as any).google;
    if (!g?.maps) return;

    markersRef.current.forEach((m: any) => (m.map = null));
    markersRef.current = [];

    const persona = profile.persona;
    const isArtisanPersona = persona === "artisan" || persona === "msme_owner" || persona === "iti_student";
    const dotColor = DOT_COLORS[persona] || BLUE;
    filteredDots.forEach((dot) => {
      const status = getConnectionStatus(dot.id);
      const iconKey = isArtisanPersona
        ? (PROVIDER_TYPE_ICONS[(dot.provider_type || "").trim()] || "default")
        : (CRAFT_ICONS[(dot.craft || "").trim()] || "handicraft");
      const content = createDotMarker(dot.name, iconKey, status, dotColor);


      const marker = new g.maps.marker.AdvancedMarkerElement({
        map,
        position: { lat: dot.lat, lng: dot.lng },
        content,
      });
      content.addEventListener("click", (e) => {
        e.stopPropagation();
        const rect = content.getBoundingClientRect();
        setDotScreenPos({ x: rect.left + rect.width / 2, y: rect.top });
        setSelectedDot(dot);
      });
      marker.addEventListener("gmp-click", () => {
        const rect = content.getBoundingClientRect();
        setDotScreenPos({ x: rect.left + rect.width / 2, y: rect.top });
        setSelectedDot(dot);
      });
      markersRef.current.push(marker);
    });
  }, [filteredDots, mapReady, allConnections]);

  const handleZoomIn = () => { const m = mapInstance.current; if (m) m.setZoom((m.getZoom() || 13) + 1); };
  const handleZoomOut = () => { const m = mapInstance.current; if (m) m.setZoom((m.getZoom() || 13) - 1); };
  const handleReset = () => {
    const m = mapInstance.current;
    if (m) { m.setCenter({ lat: profile.lat, lng: profile.lng }); m.setZoom(13); }
  };

  return (
    <>
      <div ref={mapRef} className="w-full h-full" />

      <PersonaFilterTerminal
        persona={profile.persona}
        initialFilters={activeFilters}
        onFiltersChange={onFiltersChange}
        visibleCount={filteredDots.length}
        totalCount={dots.length}
        entityLabel={entityLabel}
      />

      {filteredDots.length === 0 && dots.length > 0 && (
        <div className="absolute inset-0 z-[600] flex items-center justify-center pointer-events-none">
          <div className="bg-background/95 backdrop-blur-md rounded-2xl border border-border p-6 text-center shadow-lg pointer-events-auto max-w-xs">
            <p className="text-sm font-medium text-foreground mb-1">No matches found</p>
            <p className="text-xs text-muted-foreground mb-3">Try changing your filters.</p>
            <button
              onClick={() => onFiltersChange({})}
              className="text-xs font-semibold text-white px-4 py-2 rounded-lg"
               style={{ background: BLUE }}
            >
              Clear all filters
            </button>
          </div>
        </div>
      )}

      {mapsError && (
        <div className="absolute inset-0 z-[1500] flex items-center justify-center bg-background/80">
          <p className="text-destructive font-semibold">{mapsError}</p>
        </div>
      )}

      <ZoomControls onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onReset={handleReset} />

      {selectedDot && (
        <DotCardPanel dot={selectedDot} isSeeker={isSeeker} profile={profile} anchorPos={dotScreenPos} onClose={() => { setSelectedDot(null); setDotScreenPos(null); }} />
      )}
    </>
  );
};

export default PersonaMap;
