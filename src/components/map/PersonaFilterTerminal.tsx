import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Check, GripVertical, Minus, Filter } from "lucide-react";
import type { PersonaType } from "@/lib/phoneAuth";
import type { ChatFilters } from "@/components/chat/PersonaChat";
import { useIsMobile } from "@/hooks/use-mobile";

interface Props {
  persona: PersonaType;
  initialFilters: ChatFilters;
  onFiltersChange: (filters: ChatFilters) => void;
  visibleCount: number;
  totalCount: number;
  entityLabel: string;
}

const ICON_PATHS: Record<string, string> = {
  bank: `<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a6 6 0 0 0 0-5H6"/>`,
  government: `<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7 12 2"/>`,
  compliance: `<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>`,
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

const SECTOR_ICON_KEYS: Record<string, string> = {
  // artisan -> service providers
  "Government Credit": "government",
  "Microfinance": "bank",
  "Bank": "bank",
  "Skill Training & Labour": "training",
  "Packaging & Branding": "logistics",
  "Digital Services": "compliance",
  "Export & Marketplace": "market",
  "Raw Material": "handicraft",
  // customer -> crafts
  "Banarasi Silk": "silk",
  "Brocade": "brocade",
  "Jamdani Silk": "jamdani",
  "Munga Silk": "munga",
  "Zari Work": "zari",
  "Home Furnishing": "furnishing",
  "Tanchoi Silk": "tanchoi",
  "Handicraft": "handicraft",
  // msme_owner pillars
  "Capital & Finance": "bank",
  "Government Schemes": "government",
  "Compliance & Licensing": "compliance",
  "Market Access": "market",
  "Logistics & Packaging": "logistics",
  "Training & Skills": "training",
  "Handicrafts & Artisans": "handicraft",
  "Agro-Food Processing": "agro",
  "Experts & Agents": "expert",
};

const SECTOR_SHORT_LABELS: Record<string, string> = {
  "Government Credit": "Govt.",
  "Microfinance": "MFI",
  "Bank": "Bank",
  "Skill Training & Labour": "Labour",
  "Packaging & Branding": "Packing",
  "Digital Services": "Digital",
  "Export & Marketplace": "Export",
  "Raw Material": "Material",
  "Banarasi Silk": "Silk",
  "Brocade": "Brocade",
  "Jamdani Silk": "Jamdani",
  "Munga Silk": "Munga",
  "Zari Work": "Zari",
  "Home Furnishing": "Furnish",
  "Tanchoi Silk": "Tanchoi",
  "Handicraft": "Craft",
};


const PERSONA_FILTER_CONFIG: Record<PersonaType, {
  sectorLabel?: string;
  sectorOptions?: string[];
  distanceOptions: { label: string; value: number }[];
}> = {
  artisan: {
    sectorLabel: "Provider Type",
    sectorOptions: [
      "Government Credit",
      "Microfinance",
      "Bank",
      "Skill Training & Labour",
      "Packaging & Branding",
      "Digital Services",
      "Export & Marketplace",
      "Raw Material",
    ],
    distanceOptions: [
      { label: "5 km", value: 5 },
      { label: "15 km", value: 15 },
      { label: "30 km", value: 30 },
    ],
  },

  customer: {
    sectorLabel: "Craft Type",
    sectorOptions: [
      "Banarasi Silk",
      "Brocade",
      "Jamdani Silk",
      "Munga Silk",
      "Zari Work",
      "Home Furnishing",
      "Tanchoi Silk",
      "Handicraft",
    ],
    distanceOptions: [
      { label: "5 km", value: 5 },
      { label: "10 km", value: 10 },
      { label: "25 km", value: 25 },
    ],
  },
  msme_owner: {
    sectorLabel: "Provider Sector",
    sectorOptions: [
      "Capital & Finance",
      "Government Schemes",
      "Compliance & Licensing",
      "Market Access",
      "Logistics & Packaging",
      "Training & Skills",
      "Handicrafts & Artisans",
      "Agro-Food Processing",
      "Experts & Agents",
    ],
    distanceOptions: [
      { label: "5 km", value: 5 },
      { label: "15 km", value: 15 },
      { label: "30 km", value: 30 },
    ],
  },
  admin_provider: {
    sectorLabel: "Business Sector",
    sectorOptions: ["Tourism & Hospitality", "Handicrafts & Artisans", "Agro-Food Processing", "Construction & Trade", "Adventure Tourism", "Retail", "Other"],
    distanceOptions: [
      { label: "5 km radius", value: 5 },
      { label: "10 km radius", value: 10 },
      { label: "25 km radius", value: 25 },
    ],
  },
  iti_student: {
    sectorLabel: "Sector",
    sectorOptions: ["Electrical", "Automobile", "Tool Room & CNC", "Manufacturing", "Maintenance & Repair", "Retail & Sales", "Food & Hospitality"],
    distanceOptions: [
      { label: "3 km radius", value: 3 },
      { label: "5 km radius", value: 5 },
      { label: "10 km radius", value: 10 },
    ],
  },
  msme_hiring_iti: {
    sectorLabel: "Student Interest",
    sectorOptions: ["Retail & Sales", "Food & Hospitality", "Tool Room & CNC", "Automobile", "Maintenance & Repair", "Electrical", "Manufacturing"],
    distanceOptions: [
      { label: "3 km radius", value: 3 },
      { label: "5 km radius", value: 5 },
      { label: "10 km radius", value: 10 },
    ],
  },
};

const PersonaFilterTerminal = ({ persona, initialFilters, onFiltersChange, visibleCount, totalCount, entityLabel }: Props) => {
  const config = PERSONA_FILTER_CONFIG[persona];
  const isMobile = useIsMobile();
  const [activeSectors, setActiveSectors] = useState<Set<string>>(new Set(initialFilters.sector || []));
  const [activeDistance, setActiveDistance] = useState<number | null>(initialFilters.distance ?? null);
  const [collapsed, setCollapsed] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [position, setPosition] = useState({ x: 16, y: 56 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const panelRef = useRef<HTMLDivElement>(null);
  const sectorRef = useRef<HTMLDivElement>(null);
  const distanceRef = useRef<HTMLDivElement>(null); // kept for click-outside handler

  // Sync with external filter resets (e.g. "Clear all filters" on map overlay)
  useEffect(() => {
    setActiveSectors(new Set(initialFilters.sector || []));
    setActiveDistance(initialFilters.distance ?? null);
  }, [initialFilters]);

  const updateFilters = useCallback((sectors: Set<string>, distance: number | null) => {
    onFiltersChange({
      sector: sectors.size > 0 ? [...sectors] : undefined,
      distance: distance ?? undefined,
    });
  }, [onFiltersChange]);

  const toggleSector = (val: string) => {
    setActiveSectors((prev) => {
      const next = new Set(prev);
      if (next.has(val)) next.delete(val); else next.add(val);
      updateFilters(next, activeDistance);
      return next;
    });
  };

  const selectAllSectors = () => {
    if (!config.sectorOptions) return;
    const all = new Set(config.sectorOptions);
    setActiveSectors(all);
    updateFilters(all, activeDistance);
  };

  const unselectAllSectors = () => {
    setActiveSectors(new Set());
    updateFilters(new Set(), activeDistance);
  };

  const setDistance = (val: number) => {
    setActiveDistance(val);
    updateFilters(activeSectors, val);
    setOpenDropdown(null);
  };

  const clearAll = () => {
    setActiveSectors(new Set());
    setActiveDistance(null);
    updateFilters(new Set(), null);
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => setPosition({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y });
    const handleUp = () => setIsDragging(false);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => { window.removeEventListener("mousemove", handleMove); window.removeEventListener("mouseup", handleUp); };
  }, [isDragging]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sectorRef.current && !sectorRef.current.contains(e.target as Node) && openDropdown === "sector") setOpenDropdown(null);
      if (distanceRef.current && !distanceRef.current.contains(e.target as Node) && openDropdown === "distance") setOpenDropdown(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openDropdown]);

  const sectorLabel = activeSectors.size === 0
    ? `All ${config.sectorLabel || "Sector"}`
    : activeSectors.size === 1
      ? Array.from(activeSectors)[0]
      : `${activeSectors.size} selected`;

  const distanceLabel = activeDistance ? `${activeDistance} km radius` : "No limit";

  // ─── COLLAPSED ───
  if (collapsed) {
    if (isMobile) {
      return (
        <div className="fixed left-3 z-[1000]" style={{ top: `calc(env(safe-area-inset-top) + 0.75rem)`, right: `calc(env(safe-area-inset-right) + 7rem)` }}>
          <button onClick={() => setCollapsed(false)} className="map-panel py-2 px-3 flex items-center gap-2 w-full justify-center min-h-[40px]">
            <Filter size={16} className="opacity-70" />
            <span className="text-xs font-semibold uppercase opacity-80">Filters</span>
            {(activeSectors.size > 0 || activeDistance !== null) && (
              <span className="ml-1 inline-flex items-center justify-center text-[10px] font-bold rounded-full px-1.5 py-0.5 bg-white/20">
                {(activeSectors.size > 0 ? 1 : 0) + (activeDistance !== null ? 1 : 0)}
              </span>
            )}
          </button>
        </div>
      );
    }
    return (
      <div ref={panelRef} style={{ position: "fixed", left: position.x, top: position.y }} className="z-[1000] map-panel p-3 flex items-center gap-2 cursor-pointer" onClick={() => setCollapsed(false)}>
        <div onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e); }} className="cursor-grab active:cursor-grabbing opacity-40 hover:opacity-80 transition-opacity"><GripVertical size={16} /></div>
        <Filter size={16} className="opacity-70" />
        <span className="text-xs font-semibold uppercase opacity-70">Filters</span>
      </div>
    );
  }

  // ─── EXPANDED ───
  // Mobile: anchored top, full-width, non-draggable. Desktop: draggable floating panel.
  const containerStyle: React.CSSProperties = isMobile
    ? { position: "fixed", left: 12, right: "auto", width: "min(260px, calc(100vw - 24px))", top: `calc(env(safe-area-inset-top) + 3.5rem)` }
    : { position: "fixed", left: position.x, top: position.y };

  return (
    <div
      ref={panelRef}
      style={containerStyle}
      className={`z-[1000] map-panel p-3 sm:p-4 ${isMobile ? "" : "w-72 max-w-[300px]"} space-y-2.5 sm:space-y-4`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {!isMobile && (
            <div onMouseDown={handleMouseDown} className="cursor-grab active:cursor-grabbing opacity-40 hover:opacity-80 transition-opacity"><GripVertical size={16} /></div>
          )}
          <h3 className="text-sm font-semibold tracking-wide uppercase opacity-70">Filters</h3>
        </div>
        <button onClick={() => setCollapsed(true)} className="tap-44 inline-flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity" aria-label="Minimize filters"><Minus size={18} /></button>
      </div>

      {/* Sector Tiles */}
      {config.sectorOptions && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider opacity-50">{config.sectorLabel}</p>
            <div className="flex gap-2">
              <button onClick={selectAllSectors} className="text-[10px] opacity-50 hover:opacity-100 transition-opacity underline">All</button>
              <button onClick={unselectAllSectors} className="text-[10px] opacity-50 hover:opacity-100 transition-opacity underline">None</button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {config.sectorOptions.map((opt) => {
              const isActive = activeSectors.has(opt);
              const svgPath = ICON_PATHS[SECTOR_ICON_KEYS[opt] || "default"] || ICON_PATHS.default;
              const shortLabel = SECTOR_SHORT_LABELS[opt] || opt.split(" ")[0];
              const stroke = isActive ? "#3B82F6" : "rgba(255,255,255,0.55)";
              return (
                <button
                  key={opt}
                  onClick={() => toggleSector(opt)}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl py-2.5 px-1 transition-all duration-150"
                  style={{
                    background: isActive ? "rgba(59,130,246,0.25)" : "rgba(255,255,255,0.07)",
                    border: isActive ? "1.5px solid rgba(59,130,246,0.7)" : "1.5px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div
                    className="flex items-center justify-center"
                    style={{ width: 20, height: 20 }}
                    dangerouslySetInnerHTML={{
                      __html: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg>`,
                    }}
                  />
                  <span
                    className="text-[10px] font-medium leading-tight text-center"
                    style={{ color: stroke }}
                  >
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Distance Slider */}
      <div className="space-y-1.5">
        <p className="text-xs uppercase tracking-wider" style={{ color: "#FDE68A", opacity: 0.8 }}>Distance</p>
        <div className="px-1">
          <input
            type="range"
            min={0}
            max={config.distanceOptions.length}
            step={1}
            value={activeDistance === null ? config.distanceOptions.length : config.distanceOptions.findIndex(o => o.value === activeDistance)}
            onChange={(e) => {
              const idx = parseInt(e.target.value);
              if (idx === config.distanceOptions.length) {
                setActiveDistance(null);
                updateFilters(activeSectors, null);
              } else {
                const val = config.distanceOptions[idx].value;
                setActiveDistance(val);
                updateFilters(activeSectors, val);
              }
            }}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#3B82F6]"
            style={{ background: `linear-gradient(to right, #3B82F6 ${((activeDistance === null ? config.distanceOptions.length : config.distanceOptions.findIndex(o => o.value === activeDistance)) / config.distanceOptions.length) * 100}%, rgba(255,255,255,0.15) 0%)` }}
          />
          <div className="flex justify-between mt-1">
            {config.distanceOptions.map((opt) => (
              <span key={opt.value} className="text-[10px] opacity-40">{opt.value} km</span>
            ))}
            <span className="text-[10px] opacity-40">No limit</span>
          </div>
        </div>
        <p className="text-xs opacity-60 font-medium">{distanceLabel}</p>
      </div>

      <p style={{ fontSize: 12, color: "#3B82F6", opacity: 0.8 }}>Showing {visibleCount} of {totalCount} {entityLabel}</p>
      <button onClick={clearAll} style={{ fontSize: 12, color: "#FDE68A", opacity: 0.6, textDecoration: "underline", background: "none", border: "none", cursor: "pointer" }}>Clear All Filters</button>
    </div>
  );
};

export default PersonaFilterTerminal;
