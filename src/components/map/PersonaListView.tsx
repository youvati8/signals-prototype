import { useState } from "react";
import { haversineKm } from "@/lib/distance";
import DotCardPanel from "./DotCardPanel";
import ListFilterBar from "./ListFilterBar";
import type { UserProfile } from "@/lib/phoneAuth";
import type { ChatFilters } from "@/components/chat/PersonaChat";
import { usePersonaConnections, type PersonaConnStatus } from "@/hooks/usePersonaConnections";

const TEAL = "#3B82F6";
const AMBER = "#2563EB";

interface Dot {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  contact?: string;
  craft?: string;
  cluster?: string;
  scale?: string;
  bulk_order?: string;
  scheme_linked?: string;
  verified?: string;
  provider_type?: string;
  services?: string;
  coverage_area?: string;
  [key: string]: any;
}

interface Props {
  profile: UserProfile;
  dots: Dot[];
  filteredDots: Dot[];
  activeFilters: ChatFilters;
  onFiltersChange: (f: ChatFilters) => void;
  entityLabel: string;
  isSeeker: boolean;
  filters: ChatFilters;
}

function isEmpty(val?: string | null) {
  if (!val) return true;
  const v = val.trim().toLowerCase();
  return v === "" || v === "-" || v === "na" || v === "n/a" || v === "no" || v === "none";
}




function StatusPill({ status }: { status: PersonaConnStatus | null }) {
  if (!status) return null;
  const map: Record<PersonaConnStatus, { bg: string; fg: string; label: string }> = {
    shortlisted: { bg: "#DBEAFE", fg: "#2563EB", label: "Sent" },
    pending:     { bg: "#FEF3C7", fg: "#B45309", label: "Pending" },
    accepted:    { bg: "#DCFCE7", fg: "#166534", label: "Connected" },
    declined:    { bg: "#F3F4F6", fg: "#6B7280", label: "Declined" },
  };
  const s = map[status];
  return (
    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: s.bg, color: s.fg }}>
      {s.label}
    </span>
  );
}

const PersonaListView = ({ profile, filteredDots, activeFilters, onFiltersChange, entityLabel, isSeeker }: Props) => {
  const [selectedDot, setSelectedDot] = useState<Dot | null>(null);
  const isCustomer = profile.persona === "customer";
  const accent = isCustomer ? TEAL : AMBER;

  const { getConnectionStatus, getConnection, sendConnectRequest, acceptConnection, declineConnection } = usePersonaConnections(profile.phone);

  const sorted = [...filteredDots].sort((a, b) =>
    haversineKm(profile.lat, profile.lng, a.lat, a.lng) - haversineKm(profile.lat, profile.lng, b.lat, b.lng)
  );

  return (
    <div className="min-h-[100dvh] bg-background pt-[calc(env(safe-area-inset-top)+3.5rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)] px-3 sm:px-4">
      <div className="max-w-xl mx-auto">
        <div className="mb-4">
          <ListFilterBar persona={profile.persona} activeFilters={activeFilters} onFiltersChange={onFiltersChange} />
        </div>

        {sorted.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm text-muted-foreground">No {entityLabel.toLowerCase()} match your filters.</p>
            <button onClick={() => onFiltersChange({})} className="mt-3 text-xs font-semibold text-white px-4 py-2 rounded-lg" style={{ background: accent }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((dot) => {
              const status = getConnectionStatus(dot.id);
              const connection = getConnection(dot.id);
              const piiRevealed = status === "accepted";
              const isSender = connection?.from_phone === profile.phone;
              const isReceiver = connection?.to_phone === profile.phone;
              const verifiedRaw = (dot.verified || "").trim().toLowerCase();
              const isVerified = verifiedRaw === "yes" || verifiedRaw === "verified";

              return (
                <div
                  key={dot.id}
                  onClick={() => setSelectedDot(dot)}
                  className={`relative bg-card border border-border rounded-2xl overflow-hidden cursor-pointer hover:shadow-md transition-all duration-200 ${status === "declined" ? "opacity-50" : ""}`}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl" style={{ background: accent }} />

                  <div className="pl-5 pr-4 py-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground leading-snug">
                          {dot.name || "—"}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: accent }}>
                          {isCustomer ? (dot.craft || dot.area) : (dot.provider_type || dot.area)}
                        </p>
                      </div>
                      <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
                        <StatusPill status={status} />
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isVerified ? "text-green-700 bg-green-50" : "text-gray-400 bg-gray-100"}`}>
                          {isVerified ? "✓ Verified" : "Unverified"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 mb-3">
                      {isCustomer ? (
                        <>
                          {!isEmpty(dot.cluster || dot.area) && (
                            <p className="text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{dot.cluster || dot.area}</span>
                            </p>
                          )}
                          {!isEmpty(dot.scale) && (
                            <p className="text-xs text-muted-foreground">Scale: <span className="text-foreground">{dot.scale}</span></p>
                          )}
                          {!isEmpty(dot.bulk_order) && (
                            <p className="text-xs text-muted-foreground">Bulk orders: <span className="text-foreground">{dot.bulk_order}</span></p>
                          )}
                        </>
                      ) : (
                        <>
                          {!isEmpty(dot.services) && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{dot.services}</p>
                          )}
                          {!isEmpty(dot.coverage_area || dot.area) && (
                            <p className="text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{dot.coverage_area || dot.area}</span>
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    {dot.contact && (
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs text-foreground font-medium">{dot.contact}</p>
                      </div>
                    )}

                    <div onClick={(e) => e.stopPropagation()}>
                      {status === null && (
                        <button
                          onClick={async () => {
                            await sendConnectRequest({
                              fromPhone: profile.phone,
                              fromPersona: profile.persona,
                              fromDotId: profile.rowData?.id || "",
                              fromName: profile.name,
                              toPhone: dot.contact || "",
                              toPersona: isCustomer ? "artisan" : "customer",
                              toDotId: dot.id,
                              toName: dot.name,
                            });
                          }}
                          className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90"
                          style={{ background: accent }}
                        >
                          Connect
                        </button>
                      )}
                      {status === "pending" && isSender && (
                        <div className="w-full py-2.5 rounded-xl text-sm font-semibold text-center bg-muted text-muted-foreground">
                          Request Sent
                        </div>
                      )}
                      {status === "pending" && isReceiver && (
                        <div className="flex gap-2">
                          <button onClick={() => connection && acceptConnection(connection.id)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: "#16A34A" }}>
                            Accept
                          </button>
                          <button onClick={() => connection && declineConnection(connection.id)} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-muted text-muted-foreground">
                            Decline
                          </button>
                        </div>
                      )}
                      {status === "accepted" && (
                        <div className="w-full py-2.5 rounded-xl text-sm font-bold text-center text-white" style={{ background: "#16A34A" }}>
                          Connected ✓
                        </div>
                      )}
                      {status === "declined" && (
                        <div className="w-full py-2.5 rounded-xl text-sm font-bold text-center bg-muted text-muted-foreground">
                          Declined
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedDot && (
        <DotCardPanel dot={selectedDot} isSeeker={isSeeker} profile={profile} onClose={() => setSelectedDot(null)} />
      )}
    </div>
  );
};

export default PersonaListView;
