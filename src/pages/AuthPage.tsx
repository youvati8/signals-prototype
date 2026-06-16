import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { lookupSeeker, lookupProvider, saveProfile, loadProfile } from "@/lib/phoneAuth";

const TEAL = "#3B82F6";

type RoleChoice = "artisan" | "customer";

const AuthPage = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState<RoleChoice>("artisan");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const existing = loadProfile();
  if (existing) return <Navigate to="/home" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    setLoading(true);
    setNotFound(false);
    try {
      const profile = digits.length >= 10
        ? (role === "artisan" ? await lookupSeeker(phone) : await lookupProvider(phone))
        : null;
      if (!profile) { setNotFound(true); return; }
      saveProfile(profile);
      navigate("/home", { replace: true });
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    saveProfile({
      persona: role === "artisan" ? "artisan" : "customer",
      name: role === "artisan" ? "Guest Artisan" : "Guest Buyer",
      phone: "",
      lat: 25.3176,
      lng: 82.9739,
      area: "Varanasi",
      rowData: {},
    });
    navigate("/home", { replace: true });
  };


  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm space-y-8">

        {/* Title */}
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Karigar Dot</h1>
          <p className="text-sm text-muted-foreground mt-1">Digital map of Varanasi artisans</p>
        </div>

        {/* Toggle tabs */}
        <div className="flex rounded-2xl overflow-hidden border border-input bg-muted/30 p-1 gap-1">
          <button
            type="button"
            onClick={() => { setRole("artisan"); setNotFound(false); setPhone(""); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-200"
            style={role === "artisan"
              ? { background: TEAL, color: "white", boxShadow: `0 2px 12px rgba(59,130,246,0.4)` }
              : { background: "transparent", color: "hsl(var(--muted-foreground))" }}
          >
            Artisan
          </button>
          <button
            type="button"
            onClick={() => { setRole("customer"); setNotFound(false); setPhone(""); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-200"
            style={role === "customer"
              ? { background: TEAL, color: "white", boxShadow: `0 2px 12px rgba(59,130,246,0.4)` }
              : { background: "transparent", color: "hsl(var(--muted-foreground))" }}
          >
            Buyer
          </button>
        </div>

        {/* Form */}
        {notFound ? (
          <div className="text-center space-y-4 py-4">
            <p className="text-sm font-medium text-foreground">We couldn't find your number.</p>
            <p className="text-sm text-muted-foreground">Please check with your programme coordinator.</p>
            <button
              onClick={() => { setNotFound(false); setPhone(""); }}
              className="px-6 py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ background: TEAL }}
            >
              Try again
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="phone" className="text-sm font-medium text-foreground">Phone Number</label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-input bg-muted text-sm text-muted-foreground font-medium">
                  +91
                </span>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  placeholder={`Enter your phone number`}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={15}
                  className="w-full px-4 py-3 rounded-r-xl border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-200"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl text-sm font-bold text-white transition-all duration-300 disabled:opacity-50 hover:shadow-lg active:scale-[0.98]"
              style={{
                background: TEAL,
                boxShadow: loading ? "none" : `0 4px 14px rgba(59,130,246,0.35)`,
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Looking you up...
                </span>
              ) : (
                `Log In as ${role === "artisan" ? "Artisan" : "Buyer"}`
              )}
            </button>

            <button
              type="button"
              onClick={handleGuest}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-foreground border border-input bg-background hover:bg-accent transition-colors"
            >
              Continue without phone number
            </button>
          </form>
        )}


        {/* Admin link */}
        <p className="text-center text-xs text-muted-foreground">
          <button
            onClick={() => navigate("/admin-login")}
            className="underline hover:text-foreground transition-colors"
          >
            Admin login
          </button>
        </p>

      </div>
    </div>
  );
};

export default AuthPage;
