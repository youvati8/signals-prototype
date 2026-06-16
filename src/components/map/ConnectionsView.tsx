// Table: lahi_connections (retained from LAHI base project — maps to Karigar Dot connections)
import { usePersonaConnections } from "@/hooks/usePersonaConnections";
import type { UserProfile } from "@/lib/phoneAuth";

function maskPhone(v: string | null | undefined, revealed: boolean) {
  if (!v) return "—";
  if (revealed) return v;
  const d = v.replace(/\D/g, "").slice(-10);
  return d.length >= 4 ? d.slice(0, 2) + "••••••" + d.slice(-2) : "••••••";
}

const STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: "Pending", color: "#92400E", bg: "#FEF3C7" },
  accepted: { label: "Accepted", color: "#166534", bg: "#DCFCE7" },
  declined: { label: "Declined", color: "#6B7280", bg: "#F3F4F6" },
};

interface Props {
  profile: UserProfile;
}

const ConnectionsView = ({ profile }: Props) => {
  const { sentConnections, receivedConnections, acceptConnection, declineConnection, loading } =
    usePersonaConnections(profile.phone);

  if (loading)
    return (
      <div className="flex items-center justify-center h-40">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );

  const renderCard = (conn: any, direction: "sent" | "received") => {
    const isAccepted = conn.status === "accepted";
    const isPending = conn.status === "pending";
    const otherName = direction === "sent" ? conn.to_name : conn.from_name;
    const otherPhone = direction === "sent" ? conn.to_phone : conn.from_phone;
    const style = STATUS_STYLES[conn.status] || STATUS_STYLES.pending;

    return (
      <div key={conn.id} className="rounded-2xl border border-border bg-card p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-foreground">{otherName || "Unknown"}</p>
            <p className="text-xs text-muted-foreground">
              {direction === "sent" ? "You sent a request" : "Sent you a request"}
            </p>
          </div>
          <span
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
            style={{ color: style.color, background: style.bg }}
          >
            {style.label}
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          Contact: <span className="font-medium text-foreground">{maskPhone(otherPhone, isAccepted)}</span>
          {isAccepted && <span className="ml-1 text-green-600 font-semibold">· Revealed</span>}
        </p>

        {direction === "received" && isPending && (
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => acceptConnection(conn.id)}
              className="flex-1 py-2 rounded-xl text-xs font-bold text-white"
              style={{ background: "#16A34A" }}
            >
              Accept
            </button>
            <button
              onClick={() => declineConnection(conn.id)}
              className="flex-1 py-2 rounded-xl text-xs font-bold bg-muted text-muted-foreground"
            >
              Decline
            </button>
          </div>
        )}
      </div>
    );
  };

  const pendingReceived = receivedConnections.filter((c) => c.status === "pending");
  const otherReceived = receivedConnections.filter((c) => c.status !== "pending");

  return (
    <div className="min-h-screen bg-background pt-16 pb-24 px-4 space-y-6">
      <h2 className="text-lg font-extrabold text-foreground">Connections</h2>

      {pendingReceived.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Requests for you ({pendingReceived.length})
          </p>
          {pendingReceived.map((c) => renderCard(c, "received"))}
        </section>
      )}

      {sentConnections.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sent by you</p>
          {sentConnections.map((c) => renderCard(c, "sent"))}
        </section>
      )}

      {otherReceived.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Received</p>
          {otherReceived.map((c) => renderCard(c, "received"))}
        </section>
      )}

      {sentConnections.length === 0 && receivedConnections.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-sm font-medium">No connections yet.</p>
          <p className="text-xs mt-1">Connect with artisans or service providers from the map.</p>
        </div>
      )}
    </div>
  );
};

export default ConnectionsView;
