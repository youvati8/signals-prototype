import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { loadProfile, clearProfile, type UserProfile } from "@/lib/phoneAuth";
import PersonaChat, { type ChatFilters } from "@/components/chat/PersonaChat";
import PersonaMap from "@/components/map/PersonaMap";
import PersonaNavIsland, { type PersonaView } from "@/components/map/PersonaNavIsland";
import PersonaListView from "@/components/map/PersonaListView";
import ListFilterBar from "@/components/map/ListFilterBar";
import { supabase } from "@/integrations/supabase/client";
import { haversineKm } from "@/lib/distance";
import { LogOut } from "lucide-react";
import ConnectionsView from "@/components/map/ConnectionsView";
import { usePersonaConnections } from "@/hooks/usePersonaConnections";

interface Dot {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  nature_of_job?: string;
  school_iti?: string;
  jobs_interested_nature?: string;
  hiring_manager_name?: string;
  contact?: string;
  job_role_salary?: string;
  [key: string]: any;
}

const LaunchPage = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile());
  const [chatComplete, setChatComplete] = useState(false);
  const [filters, setFilters] = useState<ChatFilters>({});
  const [chatFlowEnabled, setChatFlowEnabled] = useState<boolean | null>(null);
  const [activeView, setActiveView] = useState<PersonaView>("map");
  const [activeFilters, setActiveFilters] = useState<ChatFilters>({});
  const [dots, setDots] = useState<Dot[]>([]);
  const { pendingReceivedCount } = usePersonaConnections(profile?.phone || "");


  useEffect(() => {
    const p = loadProfile();
    if (!p) {
      navigate("/", { replace: true });
      return;
    }

    setProfile(p);

    let isActive = true;

    const loadAppSettings = async () => {
      try {
        const { data } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "chat_flow_enabled")
          .single();

        if (!isActive) return;

        const enabled = data?.value === "true";
        setChatFlowEnabled(enabled);
        if (!enabled) {
          setChatComplete(true);
        }
      } catch {
        if (!isActive) return;

        setChatFlowEnabled(false);
        setChatComplete(true);
      }
    };

    loadAppSettings();

    return () => {
      isActive = false;
    };
  }, [navigate]);

  const isSeeker = profile?.persona === "artisan";
  const sourceTable = profile?.persona === "artisan" ? "provider_dots" : "msme_dots";
  const entityLabel = profile?.persona === "artisan" ? "Service Providers" : "Artisans";
  const listHeader = profile?.persona === "artisan" ? "Service Provider Directory" : "Karigar Directory";

  useEffect(() => {
    if (!profile) return;
    const fetchDots = async () => {
      const { data } = await supabase.from(sourceTable as any).select("*");
      if (data) setDots(data as unknown as Dot[]);
    };
    fetchDots();
  }, [profile?.persona, sourceTable]);

  const handleChatComplete = (f: ChatFilters) => {
    setFilters(f);
    setActiveFilters(f);
    setChatComplete(true);
  };

  const filteredDots = useMemo(() => {
    return dots.filter((dot) => {
      if (activeFilters.distance) {
        if (!profile) return true;
        const dist = haversineKm(profile.lat, profile.lng, dot.lat, dot.lng);
        if (dist > activeFilters.distance) return false;
      }
      if (activeFilters.sector && activeFilters.sector.length > 0) {
        const field = profile?.persona === "artisan"
          ? (dot.provider_type || dot.business_sector || "")
          : (dot.craft || dot.business_sector || "");
        const sector = field.trim().toLowerCase();
        const matched = activeFilters.sector.some((s) => sector === s.trim().toLowerCase());
        if (!matched) return false;
      }

      return true;
    });
  }, [dots, activeFilters, profile]);

  if (!profile || chatFlowEnabled === null) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-background safe-px">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" />
          <p className="text-sm font-medium text-foreground">Loading your map…</p>
        </div>
      </div>
    );
  }

  if (!chatComplete) {
    return (
      <div className="h-[100dvh]">
        <PersonaChat
          persona={profile.persona}
          userName={profile.name}
          onComplete={handleChatComplete}
        />
      </div>
    );
  }

  const handleLogout = () => {
    clearProfile();
    navigate("/", { replace: true });
  };

  const showFloatingSignOut = activeView === "map";

  return (
    <div className={`relative w-screen h-[100dvh] ${activeView === "map" ? "overflow-hidden" : "overflow-y-auto"}`}>
      {showFloatingSignOut && (
        <button
          onClick={handleLogout}
          aria-label="Sign out"
          className="fixed right-3 sm:right-5 z-[1200] tap-44 inline-flex items-center gap-1.5 px-3 sm:px-3.5 rounded-full bg-background/95 backdrop-blur-md border border-border shadow-md text-xs sm:text-sm font-semibold text-foreground hover:bg-accent transition-colors"
          style={{ top: `calc(env(safe-area-inset-top) + 0.75rem)` }}
        >
          <LogOut size={16} />
          <span className="hidden xs:inline sm:inline">Sign Out</span>
        </button>
      )}

      {activeView === "list" && (
        <div
          className="fixed top-0 left-0 right-0 z-[1100] bg-background/95 backdrop-blur-md border-b border-border safe-pt safe-px"
        >
          <div className="h-12 flex items-center justify-between gap-2 px-3 sm:px-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-foreground truncate">
                {listHeader}
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                {filteredDots.length} of {dots.length} {entityLabel.toLowerCase()}
              </p>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Sign out"
              className="tap-44 inline-flex items-center justify-center gap-1.5 px-3 rounded-full text-xs font-semibold text-foreground hover:bg-accent transition-colors"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      )}

      <PersonaNavIsland activeView={activeView} onSwitchView={setActiveView} connectionCount={pendingReceivedCount} />

      {activeView === "map" && (
        <PersonaMap
          profile={profile}
          filters={activeFilters}
          dots={dots}
          filteredDots={filteredDots}
          activeFilters={activeFilters}
          onFiltersChange={setActiveFilters}
          entityLabel={entityLabel}
          isSeeker={isSeeker}
        />
      )}

      {activeView === "list" && (
        <PersonaListView
          profile={profile}
          filters={activeFilters}
          dots={dots}
          filteredDots={filteredDots}
          activeFilters={activeFilters}
          onFiltersChange={setActiveFilters}
          entityLabel={entityLabel}
          isSeeker={isSeeker}
        />
      )}

      {activeView === "connections" && <ConnectionsView profile={profile} />}
    </div>
  );
};

export default LaunchPage;
