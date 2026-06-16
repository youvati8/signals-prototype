/// <reference types="google.maps" />

import { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useGoogleMaps, CLEAN_MAP_STYLE } from "@/hooks/useGoogleMaps";
import { sendConnectionRequest, getConnectedDotIds, usePendingCount, getPersonaFromPath } from "@/lib/connections";
import type { Persona } from "@/lib/connections";


import {
  dots as hardcodedDots,
  GHAZIABAD_CENTER,
  LEH_CENTER,
  DEFAULT_ZOOM,
  MIN_ZOOM,
  MAX_ZOOM,
  type DotType,
  type Pillar,
  type MapDot,
} from "@/lib/mapData";
import { useUserLocation } from "@/hooks/useUserLocation";
import { haversineKm } from "@/lib/distance";
import { isUnderageFlagged } from "@/lib/studentFlags";

import UnifiedFilterPanel from "./UnifiedFilterPanel";
import ZoomControls from "./ZoomControls";
import Legend from "./Legend";
import UnifiedOutreach from "../outreach/UnifiedOutreach";

import { LogOut, Map, Send, List, Phone, Mail, MapPin, User } from "lucide-react";

const YELLOW = "#3B82F6";
const YELLOW_GLOW = "rgba(59,130,246,0.4)";

const iconSvgPaths: Record<string, string> = {
  bank: `<path d="M3 22v-3h18v3M4 19V9m4 10V9m4 10V9m4 10V9M2 9l10-7 10 7H2z"/>`,
  government: `<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7 12 2"/>`,
  compliance: `<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>`,
  market: `<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>`,
  logistics: `<rect x="1" y="3" width="15" height="13" rx="1"/><path d="m16 8 5 0 2 5v4h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>`,
  training: `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 6 3 6 3s3 0 6-3v-5"/>`,
  handicraft: `<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>`,
  agro: `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
  default: `<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>`,
};

function getSectorIcon(sector: string): string {
  const s = (sector || "").toLowerCase();
  if (s.includes("capital") || s.includes("finance") || s.includes("bank")) return "bank";
  if (s.includes("government") || s.includes("scheme")) return "government";
  if (s.includes("compliance") || s.includes("licens") || s.includes("post")) return "compliance";
  if (s.includes("handicraft") || s.includes("artisan") || s.includes("craft")) return "handicraft";
  if (s.includes("market")) return "market";
  if (s.includes("logistic") || s.includes("packag")) return "logistics";
  if (s.includes("training") || s.includes("skill")) return "training";
  if (s.includes("agro") || s.includes("food")) return "agro";
  return "default";
}

function createMarkerContent(dot: MapDot, opacity: number, isSearchHighlight: boolean, scaleUp: boolean = false): HTMLElement {
  const iconKey = getSectorIcon(dot.business_sector || dot.pillar || "");
  const svgPath = iconSvgPaths[iconKey] || iconSvgPaths.default;
  const scale = scaleUp ? "transform:scale(1.15);" : "";
  const highlightRing = isSearchHighlight
    ? `<div style="position:absolute;inset:-4px;border-radius:50%;border:2.5px solid white;box-shadow:0 0 8px rgba(255,255,255,0.6);pointer-events:none;"></div>`
    : "";

  const container = document.createElement("div");
  container.innerHTML = `
    <div style="position:relative;opacity:${opacity};${scale}transition:transform 0.3s ease;cursor:pointer;">
      ${highlightRing}
      <div style="width:44px;height:44px;border-radius:50%;background:${YELLOW};display:flex;align-items:center;justify-content:center;border:2.5px solid white;">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg>
      </div>
    </div>
  `;
  return container.firstElementChild as HTMLElement;
}

function anonymizeName(name: string): string {
  return name.split(" ").map((w) => {
    if (w.length <= 2) return w;
    return w[0] + "●".repeat(w.length - 2) + w[w.length - 1];
  }).join(" ");
}

function anonymizeEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const masked = local.length <= 2 ? local : local[0] + "●".repeat(local.length - 2) + local[local.length - 1];
  return `${masked}@${domain}`;
}

function createPopupContent(dot: MapDot, isConnected: boolean = false): string {
  const sectorColors: Record<string, string> = {
    "Capital & Finance": "#3B82F6",
    "Government Schemes": "#1E3A5F",
    "Compliance & Licensing": "#92400E",
    "Market Access": "#B45309",
    "Logistics & Packaging": "#78350F",
    "Training & Skills": "#1E3A5F",
    "Handicrafts & Artisans": "#3B82F6",
    "Agro-Food Processing": "#166534",
  };
  const sectorColor = sectorColors[dot.business_sector || ""] || "#3B82F6";
  const iconKey = getSectorIcon(dot.business_sector || "");
  const svgPath = iconSvgPaths[iconKey] || iconSvgPaths.default;

  const rows = [
    dot.business_type && ["Type", dot.business_type],
    dot.scheme_need && ["Helps with", dot.scheme_need],
    dot.area && ["Area", dot.area],
  ].filter(Boolean) as [string, string][];

  const rowsHtml = rows.map(([label, value]) => `
    <div style="display:flex;gap:8px;padding:5px 0;border-bottom:1px solid #F5F0E8;">
      <span style="color:#A78440;font-size:11px;font-weight:600;min-width:72px;flex-shrink:0;padding-top:1px;">${label}</span>
      <span style="color:#3D2B00;font-size:12px;line-height:1.4;">${value}</span>
    </div>
  `).join("");

  return `
    <div style="width:300px;font-family:'Segoe UI',system-ui,sans-serif;border-radius:12px;overflow:hidden;">
      <div style="background:${sectorColor};padding:14px 16px 12px;position:relative;">
        <div style="display:flex;align-items:flex-start;gap:10px;">
          <div style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg>
          </div>
          <div style="flex:1;min-width:0;">
            <p style="font-weight:700;font-size:15px;color:white;margin:0;line-height:1.3;">${dot.name}</p>
            <span style="display:inline-block;margin-top:4px;background:rgba(255,255,255,0.2);color:white;font-size:10px;font-weight:600;padding:2px 8px;border-radius:20px;letter-spacing:0.5px;">${dot.business_sector || "Service Provider"}</span>
          </div>
        </div>
      </div>
      <div style="background:#FFFBF4;padding:12px 16px;">
        ${rowsHtml}
        ${dot.description ? `<p style="font-size:11px;color:#78650A;margin-top:8px;line-height:1.5;font-style:italic;">${dot.description.slice(0, 100)}${dot.description.length > 100 ? "…" : ""}</p>` : ""}
        <div style="margin-top:12px;">
          ${isConnected
            ? `<button disabled style="width:100%;padding:9px;background:#2E7D32;color:white;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:default;">✓ Connected</button>`
            : `<button id="shortlist-btn-${dot.id}" onclick="
                var btn=document.getElementById('shortlist-btn-${dot.id}');
                btn.style.background='#2E7D32';btn.innerHTML='✓ Connected';btn.disabled=true;
                window.dispatchEvent(new CustomEvent('dot-connect',{detail:'${dot.id}'}));
              " style="width:100%;padding:9px;background:${sectorColor};color:white;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;transition:opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
                Connect
              </button>`
          }
        </div>
      </div>
    </div>
  `;
}

const MapView = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const userLocation = useUserLocation();
  const { ready: mapsReady, error: mapsError } = useGoogleMaps();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const clustererRef = useRef<any>(null);
  const heatmapRef = useRef<any>(null);
  const infoWindowRef = useRef<any>(null);

  const [dots, setDots] = useState<MapDot[]>([]);
  const [search, setSearch] = useState("");
  const [activeTypes, setActiveTypes] = useState<Set<DotType>>(new Set<DotType>(["brown"]));
  const [activeGrades, setActiveGrades] = useState<Set<string>>(new Set());
  const [activeStreams, setActiveStreams] = useState<Set<string>>(new Set());

  // Derive unique filter options from data (MSME: sector + provider type)
  const sectorOptions = useMemo(() => [...new Set(dots.map(d => d.business_sector).filter(Boolean) as string[])].sort(), [dots]);
  const typeOptions = useMemo(() => [...new Set(dots.map(d => d.business_type).filter(Boolean) as string[])].sort(), [dots]);

  // Initialize filters when dots load
  useEffect(() => {
    setActiveGrades(new Set(sectorOptions));
    setActiveStreams(new Set(typeOptions));
  }, [dots]);

  const [activeTab, setActiveTab] = useState<"map" | "list" | "outreach">("map");
  const [outreachKey, setOutreachKey] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [aiMatchedIds, setAiMatchedIds] = useState<Set<string> | null>(null);
  const [searchResultCount, setSearchResultCount] = useState<number | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [connectedIds, setConnectedIds] = useState<Set<string>>(new Set());
  const [justConnectedIds, setJustConnectedIds] = useState<Set<string>>(new Set());
  const pendingRequestCount = usePendingCount(user?.id ?? '');
  const [tabNudgeActive, setTabNudgeActive] = useState(false);
  const connectionsTabRef = useRef<HTMLButtonElement>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);

  const mapDbToMapDot = (d: any): MapDot => ({
    id: d.id,
    name: d.name,
    type: "brown",
    icon: getSectorIcon(d.business_sector || "") as any,
    pillar: (d.business_sector || "default") as any,
    location: { lat: d.lat, lng: d.lng },
    area: d.area || "",
    contact: (d.contact || "direct") as any,
    description: d.description || "",
    relevance: "",
    education: d.business_type || undefined,
    grade: d.business_sector || undefined,
    skills: d.scheme_need || undefined,
    availability: undefined,
    distance: undefined,
    needs: undefined,
    email: d.email || undefined,
    business_sector: d.business_sector,
    business_type: d.business_type,
    scheme_need: d.scheme_need,
  });

  useEffect(() => {
    if (authLoading || !user) return;
    let isActive = true;
    const fetchDbDots = async () => {
      const { data, error } = await supabase.from("provider_dots" as any).select("*");
      if (error) { console.error("Failed to fetch provider dots:", error); return; }
      if (isActive) setDots((data || []).map(mapDbToMapDot));
    };
    fetchDbDots();
    const channel = supabase.channel(`provider_dots_realtime_${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "provider_dots" }, fetchDbDots).subscribe();
    return () => { isActive = false; supabase.removeChannel(channel); };
  }, [authLoading, user?.id]);

  useEffect(() => {
    if (!user) return;
    const fetchConnected = async () => {
      const ids = await getConnectedDotIds(user.id);
      setConnectedIds(ids);
    };
    fetchConnected();
  }, [user, outreachKey]);

  useEffect(() => {
    const handler = async (e: Event) => {
      const dotId = (e as CustomEvent).detail;
      if (!user) { toast.error("Please sign in to shortlist students"); return; }
      const dot = dots.find((d) => d.id === dotId);
      if (!dot) return;
      if (connectedIds.has(dotId)) { toast.info("This student is already connected"); return; }
      const fromPersona = getPersonaFromPath();
      const { error, duplicate } = await sendConnectionRequest({
        fromUserId: user.id,
        fromPersona,
        toDotId: dot.id,
        toPersona: "student",
        toDotTable: "student_dots",
      });
      if (duplicate) { toast.info("This student is already connected"); return; }
      if (error) { console.error("Insert connection error:", error); toast.error("Failed to shortlist."); return; }
      toast.success("Student connected!");
      setConnectedIds((prev) => new Set([...prev, dot.id]));
      setJustConnectedIds((prev) => new Set([...prev, dot.id]));
      setTimeout(() => setJustConnectedIds((prev) => { const n = new Set(prev); n.delete(dot.id); return n; }), 2000);
      setOutreachKey((k) => k + 1);
      setTabNudgeActive(true);
      setTimeout(() => setTabNudgeActive(false), 700);
      setTimeout(() => infoWindowRef.current?.close(), 2000);
    };
    window.addEventListener("dot-connect", handler);
    return () => window.removeEventListener("dot-connect", handler);
  }, [user, dots, connectedIds]);

  const logFilterUsage = useCallback((filterValue: string, filterType: string = "grade") => {
    if (!user) return;
    supabase.from("filter_usage_logs").insert({ user_id: user.id, filter_type: filterType, filter_value: filterValue } as any).then(() => {});
  }, [user]);

  const toggleGrade = useCallback((val: string) => {
    setActiveGrades((prev) => { const next = new Set(prev); if (next.has(val)) next.delete(val); else { next.add(val); logFilterUsage(val, "grade"); } return next; });
  }, [logFilterUsage]);
  const toggleStream = useCallback((val: string) => {
    setActiveStreams((prev) => { const next = new Set(prev); if (next.has(val)) next.delete(val); else { next.add(val); logFilterUsage(val, "stream"); } return next; });
  }, [logFilterUsage]);

  const handleSearchChange = useCallback((val: string) => {
    setSearch(val); if (!val.trim()) { setAiMatchedIds(null); setSearchResultCount(null); }
  }, []);

  const handleSearchSubmit = useCallback(async () => {
    if (!search.trim() || isSearching) return;
    setIsSearching(true); setSearchResultCount(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-search", { body: { query: search.trim(), dots } });
      if (error) { toast.error("Search failed."); setAiMatchedIds(null); setSearchResultCount(null); return; }
      const matchedIds: string[] = data?.matchedIds ?? [];
      setAiMatchedIds(new Set(matchedIds)); setSearchResultCount(matchedIds.length);
      setSearchHistory((prev) => [search.trim(), ...prev.filter((q) => q !== search.trim())].slice(0, 3));
      if (matchedIds.length === 0) setAiMatchedIds(new Set());
    } catch { toast.error("Search failed."); setAiMatchedIds(null); setSearchResultCount(null); }
    finally { setIsSearching(false); }
  }, [search, isSearching]);

  const handleHistorySelect = useCallback((query: string) => {
    setSearch(query);
    setTimeout(() => {
      setIsSearching(true); setSearchResultCount(null);
      supabase.functions.invoke("ai-search", { body: { query, dots } }).then(({ data, error }) => {
        if (error) { toast.error("Search failed."); setAiMatchedIds(null); setSearchResultCount(null); }
        else { const ids: string[] = data?.matchedIds ?? []; setAiMatchedIds(new Set(ids)); setSearchResultCount(ids.length); }
        setIsSearching(false);
      });
    }, 0);
  }, []);

  const clearAll = useCallback(() => {
    setSearch(""); setActiveTypes(new Set<DotType>(["brown"]));
    setDistanceKm(null);
    setActiveGrades(new Set(sectorOptions));
    setActiveStreams(new Set(typeOptions));
    setAiMatchedIds(null); setSearchResultCount(null);
    mapInstanceRef.current?.setCenter({ lat: LEH_CENTER[0], lng: LEH_CENTER[1] });
    mapInstanceRef.current?.setZoom(DEFAULT_ZOOM);
  }, [sectorOptions, typeOptions]);

  const filteredDots = useMemo(() => {
    return dots.map((dot) => {
      if (distanceKm && userLocation.loaded && userLocation.lat) {
        const dist = haversineKm(userLocation.lat, userLocation.lng, dot.location.lat, dot.location.lng);
        if (dist > distanceKm) return { dot, opacity: 0, isSearchHighlight: false, scaleUp: false };
      }

      const typeMatch = activeTypes.has(dot.type);
      const gradeMatch = !dot.business_sector || activeGrades.size === 0 || activeGrades.has(dot.business_sector);
      const streamMatch = !dot.business_type || activeStreams.size === 0 || activeStreams.has(dot.business_type);
      const visible = typeMatch && gradeMatch && streamMatch;
      if (!visible) return { dot, opacity: 0, isSearchHighlight: false, scaleUp: false };
      if (aiMatchedIds !== null) {
        const isMatched = aiMatchedIds.has(dot.id);
        return { dot, opacity: isMatched ? 1 : 0.15, isSearchHighlight: isMatched, scaleUp: isMatched };
      }
      return { dot, opacity: 1, isSearchHighlight: false, scaleUp: false };
    });
  }, [dots, activeTypes, activeGrades, activeStreams, aiMatchedIds, distanceKm, userLocation]);

  const visibleCount = useMemo(() => filteredDots.filter(({ opacity }) => opacity >= 1).length, [filteredDots]);

  const filterDimensions = useMemo(() => [
    { label: "Sector", options: sectorOptions, active: activeGrades, onToggle: toggleGrade, onSelectAll: () => setActiveGrades(new Set(sectorOptions)), onUnselectAll: () => setActiveGrades(new Set()) },
    { label: "Provider Type", options: typeOptions, active: activeStreams, onToggle: toggleStream, onSelectAll: () => setActiveStreams(new Set(typeOptions)), onUnselectAll: () => setActiveStreams(new Set()) },
  ], [sectorOptions, typeOptions, activeGrades, activeStreams, toggleGrade, toggleStream]);

  const [mapReady, setMapReady] = useState(false);

  // Initialize Google Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current || !mapsReady) return;
    const g = (window as any).google;
    if (!g?.maps) return;

    const map = new g.maps.Map(mapContainerRef.current, {
      center: { lat: LEH_CENTER[0], lng: LEH_CENTER[1] },
      zoom: DEFAULT_ZOOM, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM,
      disableDefaultUI: true, zoomControl: false,
      styles: CLEAN_MAP_STYLE, mapId: "yellow-dots-map", gestureHandling: "greedy",
    });
    mapInstanceRef.current = map;
    infoWindowRef.current = new g.maps.InfoWindow();

    fetch("/leh.geojson").then((r) => r.json()).then((data) => {
      if (!mapInstanceRef.current) return;
      const dataLayer = new g.maps.Data({ map: mapInstanceRef.current });
      dataLayer.addGeoJson(data);
      dataLayer.setStyle({ strokeColor: "#3B82F6", strokeWeight: 2.5, strokeOpacity: 0.6, fillColor: "#3B82F6", fillOpacity: 0.06, clickable: false });
    }).catch(() => {});

    setMapReady(true);
    return () => {
      setMapReady(false);
      markersRef.current.forEach((m: any) => (m.map = null));
      markersRef.current = [];
      clustererRef.current?.clearMarkers(); clustererRef.current = null;
      heatmapRef.current?.setMap(null); heatmapRef.current = null;
    };
  }, [mapsReady]);

  // Show "You are here" marker based on user's database location
  const userLocMarkerRef = useRef<any>(null);
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady || !userLocation.loaded || !userLocation.lat) return;
    const g = (window as any).google;
    if (!g?.maps) return;
    if (userLocMarkerRef.current) userLocMarkerRef.current.map = null;

    const locContent = document.createElement("div");
    locContent.innerHTML = `<div style="position:relative;display:flex;align-items:center;justify-content:center;"><div style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(66,133,244,0.15);animation:pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite;"></div><div style="width:16px;height:16px;border-radius:50%;background:#4285F4;border:2.5px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></div></div>`;
    userLocMarkerRef.current = new g.maps.marker.AdvancedMarkerElement({ map, position: { lat: userLocation.lat, lng: userLocation.lng }, content: locContent.firstElementChild as HTMLElement, zIndex: 9999 });

    // Center map on user's location
    map.setCenter({ lat: userLocation.lat, lng: userLocation.lng });
    map.setZoom(13);
  }, [mapReady, userLocation]);

  // Create marker data (without adding to map)
  const markerDataRef = useRef<{ marker: any; lat: number; lng: number }[]>([]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;
    const g = (window as any).google;
    if (!g?.maps) return;

    // Clean up old markers
    markersRef.current.forEach((m: any) => (m.map = null));
    markersRef.current = [];
    markerDataRef.current = [];
    heatmapRef.current?.setMap(null); heatmapRef.current = null;

    const newMarkerData: { marker: any; lat: number; lng: number }[] = [];
    const heatmapData: any[] = [];

    filteredDots.forEach(({ dot, opacity, isSearchHighlight, scaleUp }) => {
      if (opacity <= 0) return;
      const content = createMarkerContent(dot, opacity, isSearchHighlight, scaleUp);
      const marker = new g.maps.marker.AdvancedMarkerElement({
        position: { lat: dot.location.lat, lng: dot.location.lng }, content, zIndex: isSearchHighlight ? 100 : 1,
      });
      marker.addListener("click", () => {
        const iw = infoWindowRef.current;
        if (!iw) return;
        iw.setContent(createPopupContent(dot, connectedIds.has(dot.id)));
        iw.open({ anchor: marker, map });
      });
      newMarkerData.push({ marker, lat: dot.location.lat, lng: dot.location.lng });
      heatmapData.push(new g.maps.LatLng(dot.location.lat, dot.location.lng));
    });

    markerDataRef.current = newMarkerData;
    markersRef.current = newMarkerData.map((d) => d.marker);

    // Viewport-based rendering
    const updateVisibleMarkers = () => {
      const bounds = map.getBounds();
      if (!bounds) return;
      markerDataRef.current.forEach(({ marker, lat, lng }) => {
        const inView = bounds.contains({ lat, lng });
        if (inView && !marker.map) marker.map = map;
        else if (!inView && marker.map) marker.map = null;
      });
    };

    updateVisibleMarkers();
    const listener = map.addListener("idle", updateVisibleMarkers);

    if (heatmapData.length > 0) {
      heatmapRef.current = new g.maps.visualization.HeatmapLayer({
        data: heatmapData, map, radius: 40, opacity: 0.4,
        gradient: ["rgba(59,130,246,0)", "rgba(59,130,246,0.2)", "rgba(59,130,246,0.4)", "rgba(59,130,246,0.6)", "rgba(224,138,0,0.8)", "rgba(204,122,0,1)"],
      });
    }

    return () => { g.maps.event.removeListener(listener); };
  }, [filteredDots, mapReady, connectedIds]);

  const handleZoomIn = () => { const m = mapInstanceRef.current; if (m) m.setZoom((m.getZoom() || DEFAULT_ZOOM) + 1); };
  const handleZoomOut = () => { const m = mapInstanceRef.current; if (m) m.setZoom((m.getZoom() || DEFAULT_ZOOM) - 1); };
  const handleReset = () => {
    const m = mapInstanceRef.current; if (!m) return;
    if (userLocation.loaded && userLocation.lat) { m.setCenter({ lat: userLocation.lat, lng: userLocation.lng }); m.setZoom(13); }
    else { m.setCenter({ lat: LEH_CENTER[0], lng: LEH_CENTER[1] }); m.setZoom(DEFAULT_ZOOM); }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full z-0" style={{ display: activeTab === "map" || activeTab === "list" || !user ? "block" : "none", visibility: activeTab === "map" || !user ? "visible" : "hidden" }} />

      {mapsError && (
        <div className="absolute inset-0 z-[1500] flex items-center justify-center bg-background/80">
          <div className="text-center p-6">
            <p className="text-destructive font-semibold mb-2">Map failed to load</p>
            <p className="text-sm text-muted-foreground">{mapsError}</p>
          </div>
        </div>
      )}

      {authLoading && (
        <div className="absolute inset-0 z-[2000]">
          <div className="w-full h-full flex items-center justify-center bg-background">
            <div className="animate-spin w-8 h-8 border-4 rounded-full border-t-transparent" style={{ borderColor: `${YELLOW} transparent ${YELLOW} ${YELLOW}` }} />
          </div>
        </div>
      )}

      {user && activeTab === "outreach" && (
        <div className="absolute inset-0 z-[500] w-full bg-background" style={{ overflow: "hidden" }}>
          <UnifiedOutreach key={outreachKey} onChanged={() => setOutreachKey((k) => k + 1)} />
        </div>
      )}

      {user && activeTab === "list" && (
        <div className="absolute inset-0 z-[500] w-full bg-background overflow-y-auto pb-24">
          {/* Sticky filter bar */}
          <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-md border-b border-border px-4 py-3">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold" style={{ color: YELLOW }}>Service Providers</h2>
                <span className="text-xs text-muted-foreground">{filteredDots.filter(({ opacity }) => opacity >= 1).length} providers</span>
              </div>
              <UnifiedFilterPanel
                search={search} onSearchChange={handleSearchChange} onSearchSubmit={handleSearchSubmit}
                filters={filterDimensions}
                onClearAll={clearAll} visibleCount={visibleCount} totalCount={dots.length}
                isSearching={isSearching} searchResultCount={searchResultCount}
                searchHistory={searchHistory} onHistorySelect={handleHistorySelect}
                searchPlaceholder="Search service providers..." entityLabel="providers"
                distanceKm={distanceKm} onDistanceChange={setDistanceKm}
                inline
              />
            </div>
          </div>

          <div className="max-w-3xl mx-auto px-4 py-4">
            <div className="space-y-3">
              {filteredDots.filter(({ opacity }) => opacity >= 1).map(({ dot }) => {
                const isConnected = connectedIds.has(dot.id);
                const iconKey = getSectorIcon(dot.business_sector || "");
                const svgPath = iconSvgPaths[iconKey] || iconSvgPaths.default;
                return (
                  <div key={dot.id} className="bg-card border border-border rounded-2xl p-4 hover:shadow-lg transition-all duration-200">
                     <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm" style={{ background: YELLOW }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: svgPath }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm text-foreground truncate">{dot.name}</h3>
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin size={12} className="text-muted-foreground flex-shrink-0" />
                          <span className="text-xs text-muted-foreground">{dot.area}</span>
                        </div>
                        <table className="w-full text-xs mt-2 border-t border-border pt-2">
                          <tbody>
                            {dot.business_sector && <tr><td className="text-muted-foreground py-1 pr-3 font-medium whitespace-nowrap">Sector</td><td className="text-foreground py-1">{dot.business_sector}</td></tr>}
                            {dot.business_type && <tr><td className="text-muted-foreground py-1 pr-3 font-medium whitespace-nowrap">Type</td><td className="text-foreground py-1">{dot.business_type}</td></tr>}
                            {dot.scheme_need && <tr><td className="text-muted-foreground py-1 pr-3 font-medium whitespace-nowrap">Helps with</td><td className="text-foreground py-1">{dot.scheme_need}</td></tr>}
                          </tbody>
                        </table>
                        <div className="flex justify-end mt-2">
                          {isConnected ? (
                            justConnectedIds.has(dot.id) ? (
                              <div className="flex flex-col items-end">
                                <button disabled className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-default flex-shrink-0" style={{ background: "#2E7D32" }}>
                                  ✓ Request Sent
                                </button>
                                <p className="text-[11px] text-muted-foreground mt-1">You can track this in My Connections</p>
                              </div>
                            ) : (
                              <button disabled className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-default flex-shrink-0" style={{ background: "#2E7D32" }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                                Request Sent
                              </button>
                            )
                          ) : (
                            <button
                              onClick={() => window.dispatchEvent(new CustomEvent("dot-connect", { detail: dot.id }))}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-all duration-200 hover:brightness-110 active:scale-95 flex-shrink-0"
                              style={{ background: YELLOW }}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                              Connect
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredDots.filter(({ opacity }) => opacity >= 1).length === 0 && (
                <div className="text-center py-16 text-sm text-muted-foreground">No service providers match the current filters.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {user && activeTab === "map" && (
        <>
          <UnifiedFilterPanel
            search={search} onSearchChange={handleSearchChange} onSearchSubmit={handleSearchSubmit}
            filters={filterDimensions}
            onClearAll={clearAll} visibleCount={visibleCount} totalCount={dots.length}
            isSearching={isSearching} searchResultCount={searchResultCount}
            searchHistory={searchHistory} onHistorySelect={handleHistorySelect}
            searchPlaceholder="Search service providers..." entityLabel="providers"
            distanceKm={distanceKm} onDistanceChange={setDistanceKm}
          />
          <div className="absolute bottom-24 sm:bottom-20 right-3 sm:right-4 z-[1000]">
            <ZoomControls onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onReset={handleReset} />
          </div>
          <div className="absolute bottom-24 sm:bottom-20 left-3 sm:left-4 z-[1000] hidden sm:block">
            <Legend />
          </div>
        </>
      )}

      {user && (
        <button onClick={signOut} className="fixed top-3 right-3 sm:top-4 sm:right-4 z-[1100] bg-card/90 backdrop-blur-md border border-border rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-medium text-muted-foreground hover:text-foreground transition-all duration-200 flex items-center gap-1 sm:gap-1.5 hover:shadow-md" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <LogOut size={12} className="sm:w-3.5 sm:h-3.5" /> Sign Out
        </button>
      )}

      {user && (
        <div className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-[1100] floating-nav">
          <button onClick={() => setActiveTab("map")} className="relative rounded-full px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-1.5 sm:gap-2" style={activeTab === "map" ? { background: YELLOW, color: "white", boxShadow: "0 2px 8px rgba(59,130,246,0.3)" } : { background: "transparent", color: "hsl(var(--muted-foreground))" }}>
            <Map size={14} className="sm:w-4 sm:h-4" /> Map
          </button>
          <button onClick={() => setActiveTab("list")} className="relative rounded-full px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-1.5 sm:gap-2" style={activeTab === "list" ? { background: YELLOW, color: "white", boxShadow: "0 2px 8px rgba(59,130,246,0.3)" } : { background: "transparent", color: "hsl(var(--muted-foreground))" }}>
            <List size={14} className="sm:w-4 sm:h-4" /> List
          </button>
        </div>
      )}
    </div>
  );
};

export default MapView;
