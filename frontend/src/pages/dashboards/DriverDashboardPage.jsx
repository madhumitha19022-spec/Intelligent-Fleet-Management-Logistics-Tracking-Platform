import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Bell,
  CheckCircle2,
  Clock,
  Coffee,
  Fuel,
  LogIn,
  LogOut,
  MapPin,
  Package,
  Route,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import IndiaMap from "../../components/IndiaMap";
import StatusBadge from "../../components/StatusBadge";
import { AnimatedCounter, GlossyIcon3D, HoverCard, PageTransition } from "../../components/MotionPrimitives";
import { formatDateTime } from "../../utils/indiaCities";

export default function DriverDashboardPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [liveData, setLiveData] = useState({ vehicles: [], hubs: [] });
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);

  const loadDriverConsole = () => {
    Promise.all([
      apiClient.get("/dashboards/driver"),
      apiClient.get("/tracking/live"),
    ])
      .then(([dRes, tRes]) => {
        setData(dRes.data);
        setLiveData(tRes.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDriverConsole();
  }, []);

  const handleAttendance = async (action) => {
    if (!data?.driver?.id) return;
    setBusyAction(true);
    try {
      await apiClient.post(`/drivers/${data.driver.id}/attendance`, {
        action,
        city: data.assigned_vehicle?.current_city || data.driver.home_city,
        notes: "Updated from Driver Duty Console",
      });
      addToast(`Duty status updated: ${action.replace("_", " ")}`, "success");
      loadDriverConsole();
    } catch (err) {
      addToast(err.response?.data?.detail || "Could not update duty attendance.", "error");
    } finally {
      setBusyAction(false);
    }
  };

  const handleShipmentUpdate = async (shipment, status) => {
    setBusyAction(true);
    try {
      await apiClient.patch(`/shipments/${shipment.id}/status`, {
        status,
        location_city: data?.assigned_vehicle?.current_city || shipment.pickup_city,
        notes: `Updated by driver ${data?.driver?.full_name || user?.full_name}`,
      });
      addToast(`${shipment.tracking_number} marked ${status}`, "success");
      loadDriverConsole();
    } catch (err) {
      addToast(err.response?.data?.detail || "Could not update shipment status.", "error");
    } finally {
      setBusyAction(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-44 rounded-[28px] bg-[#E9DCFF]/70" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-[24px] bg-[#E9DCFF]/70" />
          ))}
        </div>
      </div>
    );
  }

  const drv = data?.driver;
  const veh = data?.assigned_vehicle;
  const shipments = data?.my_shipments || [];
  const trips = data?.my_trips || [];
  const firstName = (drv?.full_name || user?.full_name || "Driver").split(" ")[0];

  const kpiCards = [
    {
      title: "My Safety Score",
      value: drv?.safety_score ?? 0,
      decimals: 1,
      suffix: "/100",
      sub: `License: ${drv?.license_type || "HMV"}`,
      icon: ShieldCheck,
      tone: "emerald",
    },
    {
      title: "On-Time Delivery",
      value: drv?.on_time_rate ?? 0,
      decimals: 1,
      suffix: "%",
      sub: `${drv?.total_trips ?? 0} total trips completed`,
      icon: Award,
      tone: "violet",
    },
    {
      title: "My Rating",
      value: drv?.rating ?? 0,
      decimals: 1,
      suffix: "/5",
      sub: `${Math.round(drv?.total_distance_km || 0).toLocaleString()} km logged`,
      icon: Star,
      tone: "amber",
    },
    {
      title: "Assigned Shipments",
      value: shipments.length,
      sub: `${trips.filter((t) => t.status === "Active").length} active trip(s)`,
      icon: Package,
      tone: "soft",
    },
  ];

  return (
    <PageTransition className="space-y-5">
      {/* Driver Welcome & Duty Banner */}
      <div className="relative rounded-[28px] overflow-hidden border border-[#E9DCFF] bg-gradient-to-r from-[#251044] via-[#4D2199] to-[#8547E8] text-white shadow-lavender-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold text-[#E9DCFF]">
            <Truck className="w-3.5 h-3.5" /> Driver Trip &amp; Duty Portal • {drv?.driver_code || "Unlinked"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2.5 leading-tight">
            Safe travels, {firstName}!
          </h1>
          <p className="text-xs sm:text-sm text-[#E9DCFF]/90 mt-1.5">
            {drv
              ? `Attendance: ${drv.attendance_status} • Duty Status: ${drv.status} • Base: ${drv.home_city}, ${drv.home_state}`
              : "Your driver profile is not linked yet. Contact your Fleet Manager."}
          </p>
        </div>

        {drv && (
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleAttendance("CHECK_IN")}
              className="px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
            >
              <LogIn className="w-3.5 h-3.5" /> Check In
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleAttendance("BREAK_START")}
              className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Coffee className="w-3.5 h-3.5" /> Break
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleAttendance("CHECK_OUT")}
              className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Check Out
            </button>
          </div>
        )}
      </div>

      {/* 4 Driver Performance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((c) => (
          <HoverCard key={c.title} className="rounded-[24px] p-4 sm:p-5 flex items-center gap-3.5">
            <GlossyIcon3D icon={c.icon} tone={c.tone} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#5A467A]">{c.title}</p>
              <p className="text-2xl font-extrabold text-[#251044] mt-0.5">
                <AnimatedCounter value={c.value} decimals={c.decimals || 0} suffix={c.suffix || ""} />
              </p>
              <p className="text-[11px] font-semibold text-[#8470A6] truncate mt-0.5">{c.sub}</p>
            </div>
          </HoverCard>
        ))}
      </div>

      {/* Assigned Vehicle + My Live Map */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 lavender-card rounded-[28px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#251044] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#8547E8]" /> My Assigned Vehicle
            </h2>
            {veh && <StatusBadge status={veh.current_status} />}
          </div>

          {veh ? (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF]">
                <p className="text-base font-extrabold text-[#251044]">{veh.vehicle_code} • {veh.registration_number}</p>
                <p className="text-[#5A467A] mt-0.5">{veh.make_model} ({veh.vehicle_type})</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF]">
                  <p className="text-[11px] text-[#8470A6] font-semibold">Current Location</p>
                  <p className="font-bold text-[#251044] mt-0.5">{veh.current_city}, {veh.current_state}</p>
                </div>
                <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF]">
                  <p className="text-[11px] text-[#8470A6] font-semibold flex items-center gap-1"><Fuel className="w-3 h-3" /> Fuel &amp; Health</p>
                  <p className="font-bold text-[#251044] mt-0.5">{veh.current_fuel_level_pct}% • {veh.health_score}/100</p>
                </div>
              </div>
              {drv && (
                <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex justify-between">
                  <span className="text-[#5A467A] font-semibold">License ({drv.license_type})</span>
                  <span className="font-bold text-[#251044]">{drv.license_number} (exp {drv.license_expiry})</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#8470A6] py-6 text-center">No vehicle currently assigned.</p>
          )}
        </div>

        <div className="lg:col-span-7 lavender-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-[#251044] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#8547E8]" /> My Real-Time Route Tracking
            </h2>
            <Link to="/tracking" className="text-xs font-bold text-[#8547E8] hover:underline">Open Map</Link>
          </div>
          <IndiaMap vehicles={liveData.vehicles} hubs={liveData.hubs} heightClass="h-[240px]" />
        </div>
      </div>

      {/* My Shipments + Assigned Trips + My Notifications */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 lavender-card rounded-[28px] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044]">My Assigned Shipments &amp; Status Updates</h3>
            <Link to="/shipments" className="text-xs font-bold text-[#8547E8] hover:underline">View Details</Link>
          </div>
          {shipments.length === 0 ? (
            <p className="text-xs text-[#8470A6] py-6 text-center">No shipments currently assigned to you.</p>
          ) : (
            <div className="space-y-2.5">
              {shipments.map((s) => (
                <div key={s.id} className="p-3.5 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-[#251044]">{s.tracking_number} • {s.pickup_city} → {s.delivery_city}</p>
                      <p className="text-[11px] text-[#5A467A]">{s.cargo_description} • {s.weight_kg} kg • {s.progress_pct}%</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  {s.status !== "Delivered" && s.status !== "Cancelled" && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleShipmentUpdate(s, "In Transit")}
                        className="px-3 py-1 rounded-full bg-white border border-[#D5BCFF] text-[#5424A8] font-bold hover:bg-[#E9DCFF]"
                      >
                        Mark In Transit
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleShipmentUpdate(s, "Delayed")}
                        className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold hover:bg-amber-100"
                      >
                        Report Delay
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleShipmentUpdate(s, "Delivered")}
                        className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-100 inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Complete Delivery
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {trips.length > 0 && (
            <div className="pt-2 border-t border-[#E9DCFF]">
              <h4 className="text-xs font-extrabold text-[#251044] mb-2 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5 text-[#8547E8]" /> Assigned Trips
              </h4>
              <div className="grid sm:grid-cols-2 gap-2">
                {trips.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-xl bg-white border border-[#E9DCFF] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#251044]">{t.trip_code}</p>
                      <p className="text-[11px] text-[#8470A6]">{t.origin_city} → {t.destination_city} ({t.planned_distance_km} km)</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lavender-card rounded-[28px] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044] flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#8547E8]" /> My Notifications
            </h3>
            <Link to="/notifications" className="text-xs font-bold text-[#8547E8] hover:underline">All</Link>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {(data?.notifications || []).length === 0 ? (
              <p className="text-xs text-[#8470A6] py-6 text-center">No notifications right now.</p>
            ) : (
              (data?.notifications || []).map((n) => (
                <div key={n.id} className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#251044] truncate">{n.title}</p>
                    <span className="text-[10px] text-[#8470A6] shrink-0">{formatDateTime(n.created_at)}</span>
                  </div>
                  <p className="text-[11px] text-[#5A467A] mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
