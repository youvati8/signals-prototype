import { X } from "lucide-react";
import DotIconComponent from "./DotIcon";
import type { DotIcon } from "@/lib/mapData";
import type { UserProfile } from "@/lib/phoneAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePersonaConnections } from "@/hooks/usePersonaConnections";

const TEAL = "#3B82F6";
const AMBER = "#F59E0B";
const PANEL_CLASS =
  "relative w-full sm:w-[calc(100vw-32px)] sm:max-w-sm bg-white sm:rounded-2xl rounded-t-3xl rounded-b-none sm:rounded-b-2xl shadow-[0_-8px_40px_rgba(0,0,0,0.18)] sm:shadow-[0_8px_40px_rgba(0,0,0,0.18)] p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:pb-5 max-h-[85dvh] sm:max-h-none overflow-y-auto sm:overflow-visible";
const SHEET_CLASS =
  "relative w-full bg-white rounded-t-3xl shadow-[0_-8px_40px_rgba(0,0,0,0.18)] p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] max-h-[85dvh] overflow-y-auto";


interface Dot {
  id: string;
  name: string;
  area: string;
  icon?: string;
  contact?: string;
  [key: string]: any;
}

interface Props {
  dot: Dot;
  isSeeker: boolean;
  profile: UserProfile;
  anchorPos?: { x: number; y: number } | null;
  onClose: () => void;
}

function isEmpty(val?: string | null): boolean {
  if (!val) return true;
  const v = val.trim().toLowerCase();
  return v === "" || v === "-" || v === "na" || v === "n/a" || v === "no" || v === "none";
}

function truncate(val: string, n: number): string {
  return val.length > n ? val.slice(0, n - 1) + "…" : val;
}

function PanelShell({
  anchorPos,
  onClose,
  children,
}: {
  anchorPos?: { x: number; y: number } | null;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <div className="fixed inset-0 z-[2000] bg-black/40 animate-fade-in flex items-end" onClick={onClose}>
        <div className="w-full animate-slide-up" onClick={(e) => e.stopPropagation()}>
          <div className={SHEET_CLASS}>
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-gray-300" aria-hidden />
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[2000] bg-black/20 animate-fade-in" onClick={onClose}>
      {anchorPos ? (
        <div
          className="fixed z-[2001]"
          style={{
            left: `${anchorPos.x}px`,
            top: `${anchorPos.y}px`,
            transform: "translate(-50%, -100%) translateY(-16px)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative">
            <div className="animate-slide-up">{children}</div>
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[12px] border-t-white" />
          </div>
        </div>
      ) : (
        <div className="fixed inset-0 z-[2001] flex items-center justify-center px-4" onClick={(e) => e.stopPropagation()}>
          <div className="animate-slide-up">{children}</div>
        </div>
      )}
    </div>
  );
}

const DotCardPanel = ({ dot, isSeeker, profile, anchorPos, onClose }: Props) => {
  const persona = profile.persona;
  const isCustomer = persona === "customer";
  const isArtisan = persona === "artisan" || isSeeker;

  const { getConnection, sendConnectRequest, acceptConnection, declineConnection } = usePersonaConnections(profile.phone);
  const connection = getConnection(dot.id);
  const connectionStatus = connection?.status ?? null;
  const isSender = connection?.from_phone === profile.phone;
  const isReceiver = connection?.to_phone === profile.phone;

  const rows: [string, string | JSX.Element][] = [];

  const verifiedRaw = (dot.verified || "").trim().toLowerCase();
  const isVerified = verifiedRaw === "yes" || verifiedRaw === "verified";
  const verifiedCell = (
    <span style={{ color: isVerified ? "#16A34A" : "#94A3B8", fontWeight: 600 }}>
      {isVerified ? "✓ Verified" : "Unverified"}
    </span>
  );

  if (isCustomer) {
    if (!isEmpty(dot.craft)) rows.push(["Craft type", dot.craft!]);
    const cluster = !isEmpty(dot.cluster) ? dot.cluster! : (!isEmpty(dot.area) ? dot.area! : "");
    if (cluster) rows.push(["Cluster/Area", cluster]);
    if (!isEmpty(dot.scale)) rows.push(["Scale", dot.scale!]);
    if (!isEmpty(dot.bulk_order)) rows.push(["Bulk orders", dot.bulk_order!]);
    if (!isEmpty(dot.scheme_linked)) rows.push(["Scheme linked", dot.scheme_linked!]);
    if (!isEmpty(dot.community)) rows.push(["Community", dot.community!]);
    if (!isEmpty(dot.gender)) rows.push(["Gender", dot.gender!]);
    rows.push(["Name", dot.name || "—"]);
    rows.push(["Contact", dot.contact || "—"]);
    if (!isEmpty(dot.address)) rows.push(["Address", truncate(dot.address!, 60)]);
    rows.push(["Verified", verifiedCell]);
  } else {
    const providerType = !isEmpty(dot.provider_type) ? dot.provider_type! : (!isEmpty(dot.business_sector) ? dot.business_sector! : "");
    if (providerType) rows.push(["Provider type", providerType]);
    const services = !isEmpty(dot.services) ? dot.services! : (!isEmpty(dot.nature_of_job) ? dot.nature_of_job! : "");
    if (services) rows.push(["Services offered", services]);
    const coverage = !isEmpty(dot.coverage_area) ? dot.coverage_area! : (!isEmpty(dot.area) ? dot.area! : "");
    if (coverage) rows.push(["Coverage area", coverage]);
    rows.push(["Name", dot.name || "—"]);
    rows.push(["Contact", dot.contact || "—"]);
    rows.push(["Verified", verifiedCell]);
    if (!isEmpty(dot.notes)) rows.push(["Notes", dot.notes!]);
  }

  const headerColor = isCustomer ? TEAL : AMBER;
  const headerSubtitle = isCustomer ? dot.craft : dot.provider_type;
  const displayName = dot.name || "—";

  return (
    <PanelShell anchorPos={anchorPos} onClose={onClose}>
      <div className={PANEL_CLASS}>
        <button onClick={onClose} className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors z-10">
          <X size={22} />
        </button>

        <div className="-mx-5 -mt-5 mb-4 px-5 py-4 rounded-t-3xl sm:rounded-t-2xl flex items-center gap-3 pr-10" style={{ background: headerColor }}>
          <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(255,255,255,0.2)" }}>
            <span style={{ color: "white" }}>
              <DotIconComponent icon={(dot.icon || "briefcase") as DotIcon} size={20} />
            </span>
          </div>
          <div>
            <p className="text-base font-bold text-white leading-tight">{displayName}</p>
            {!isEmpty(headerSubtitle) && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full mt-1 inline-block" style={{ background: "rgba(255,255,255,0.2)", color: "white" }}>
                {headerSubtitle}
              </span>
            )}
          </div>
        </div>

        {isCustomer && !isEmpty(dot.image_url) && (
          <div className="-mx-5 mb-4 overflow-hidden" style={{ height: 160 }}>
            <img
              src={dot.image_url}
              alt={dot.craft || dot.name}
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          </div>
        )}


        {rows.length > 0 && (
          <table className="w-full text-sm mb-2">
            <tbody>
              {rows.map(([label, value], i) => (
                <tr key={`${label}-${i}`}>
                  <td className="pr-4 py-1 font-medium whitespace-nowrap text-muted-foreground align-top">{label}</td>
                  <td className="py-1 text-foreground">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="mt-4 space-y-2">
          {connectionStatus === null && (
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
              className="w-full py-3 rounded-xl text-sm font-bold text-white"
              style={{ background: headerColor }}
            >
              Connect
            </button>
          )}
          {connectionStatus === "pending" && isSender && (
            <button disabled className="w-full py-3 rounded-xl text-sm font-bold bg-muted text-muted-foreground cursor-not-allowed">
              Request Sent
            </button>
          )}
          {connectionStatus === "pending" && isReceiver && (
            <div className="flex gap-2">
              <button
                onClick={async () => connection && await acceptConnection(connection.id)}
                className="flex-1 py-3 rounded-xl text-sm font-bold text-white"
                style={{ background: "#16A34A" }}
              >
                Accept
              </button>
              <button
                onClick={async () => connection && await declineConnection(connection.id)}
                className="flex-1 py-3 rounded-xl text-sm font-bold bg-muted text-muted-foreground"
              >
                Decline
              </button>
            </div>
          )}
          {connectionStatus === "accepted" && (
            <button disabled className="w-full py-3 rounded-xl text-sm font-bold text-white cursor-not-allowed" style={{ background: "#16A34A" }}>
              Connected ✓
            </button>
          )}
          {connectionStatus === "declined" && (
            <button disabled className="w-full py-3 rounded-xl text-sm font-bold bg-muted text-muted-foreground cursor-not-allowed">
              Declined
            </button>
          )}
        </div>
      </div>
    </PanelShell>
  );
};

export default DotCardPanel;
