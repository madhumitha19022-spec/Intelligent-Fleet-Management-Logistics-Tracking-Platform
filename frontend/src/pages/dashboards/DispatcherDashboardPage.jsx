import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  MapPin,
  Navigation,
  Package,
  PlusCircle,
  Route,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import IndiaMap from "../../components/IndiaMap";
import StatusBadge from "../../components/StatusBadge";
import { AnimatedCounter, GlossyIcon3D, HoverCard, PageTransition } from "../../components/MotionPrimitives";
import { formatDateTime } from "../../utils/indiaCities";

export default function DispatcherDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [liveData, setLiveData] = useState({ vehicles: [], hubs: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiClient.get("/dashboards/dispatcher"),
      apiClient.get("/tracking/live"),
    ])
      .then(([dRes, tRes]) => {
        setData(dRes.data);
        setLiveData(tRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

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

  const k = data?.kpis || {};
  const firstName = (user?.full_name || "Dispatcher").split(" ")[0];

  const kpiCards = [
    {
      title: "Active Shipments",
      value: k.active_shipments ?? 0,
      sub: `${k.unassigned_shipments ?? 0} awaiting assignment`,
      icon: Package,
      tone: "violet",
    },
    {
      title: "On-Time ETA Rate",
      value: k.on_time_eta_pct ?? 0,
      decimals: 1,
      suffix: "%",
      sub: `${k.delivered_shipments ?? 0} of ${k.total_shipments ?? 0} delivered`,
      icon: Clock,
      tone: "emerald",
    },
    {
      title: "Delayed Shipments",
      value: k.delayed_shipments ?? 0,
      sub: "Requires route recalculation",
      icon: AlertTriangle,
      tone: "amber",
    },
    {
      title: "Active Trips",
      value: k.active_trips ?? 0,
      sub: `${k.available_vehicles ?? 0} vehicles • ${k.available_drivers ?? 0} drivers ready`,
      icon: Route,
      tone: "soft",
    },
  ];

  const quickActions = [
    { label: "Book Shipment", to: "/shipments", icon: PlusCircle },
    { label: "Dispatch Queue", to: "/shipments", icon: Package },
    { label: "Optimize Routes", to: "/routes", icon: Navigation },
    { label: "Live Tracking", to: "/tracking", icon: MapPin },
    { label: "Driver Roster", to: "/drivers", icon: Users },
  ];

  return (
    <PageTransition className="space-y-5">
      {/* Dispatcher Welcome Banner */}
      <div className="relative rounded-[28px] overflow-hidden border border-[#E9DCFF] bg-gradient-to-r from-[#FAF7FF] via-[#EFE5FF] to-[#DFCEFF] shadow-lavender p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-[#D5BCFF] text-[11px] font-bold text-[#5424A8]">
            <Navigation className="w-3.5 h-3.5 text-[#8547E8]" /> Logistics &amp; Dispatch Operations Desk
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#251044] mt-2.5 leading-tight">
            Welcome back, <span className="text-[#5424A8]">{firstName}!</span> Orchestrate Every Corridor
          </h1>
          <p className="text-xs sm:text-sm text-[#5A467A] mt-1.5">
            Schedule trips, assign drivers &amp; vehicles, monitor live Indian highway routes, and resolve shipment delays in real time.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/shipments" className="btn-violet px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5">
            Dispatch Board <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link to="/routes" className="btn-lavender-soft px-4 py-2.5 rounded-full text-xs font-bold border border-[#D5BCFF]">
            Route Optimizer
          </Link>
        </div>
      </div>

      {/* 4 Dispatcher KPI Cards */}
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

      {/* Dispatcher Quick Actions */}
      <div className="lavender-card rounded-[28px] p-5">
        <h2 className="text-sm font-extrabold text-[#251044] mb-3">Dispatcher Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.label}
                to={qa.to}
                className="p-3 rounded-2xl bg-[#F5F0FF] hover:bg-[#E9DCFF] border border-[#E9DCFF] hover:border-[#A879F5] flex flex-col items-center text-center gap-2 transition"
              >
                <GlossyIcon3D icon={Icon} tone="soft" />
                <span className="text-xs font-bold text-[#251044]">{qa.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Live Map + Delivery Status Breakdown */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 lavender-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-[#251044]">Live India Corridor Tracking</h3>
            <Link to="/tracking" className="text-xs font-bold text-[#8547E8] hover:underline flex items-center gap-1">
              Full Map <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <IndiaMap vehicles={liveData.vehicles} hubs={liveData.hubs} heightClass="h-[250px]" />
        </div>

        <div className="lg:col-span-5 lavender-card rounded-[28px] p-5">
          <h3 className="text-sm font-extrabold text-[#251044] mb-4">Delivery Pipeline by Status</h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.delivery_breakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9DCFF" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: "#5A467A" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5A467A" }} />
                <Tooltip />
                <Bar dataKey="count" name="Shipments" fill="#5424A8" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Dispatch Queue + Active Trips & Alerts */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 lavender-card rounded-[28px] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044]">Active &amp; Delayed Dispatch Queue</h3>
            <Link to="/shipments" className="text-xs font-bold text-[#8547E8] hover:underline">Manage All</Link>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(data?.dispatch_queue || []).map((s) => (
              <div key={s.id} className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[#251044]">{s.tracking_number} • {s.corridor}</p>
                  <p className="text-[11px] text-[#8470A6]">
                    {s.customer_name} • {s.driver_name || "Unassigned"} • Progress: {s.progress_pct}%
                  </p>
                </div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="lavender-card rounded-[28px] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044]">Dispatch Notifications</h3>
            <Link to="/notifications" className="text-xs font-bold text-[#8547E8] hover:underline">All</Link>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(data?.notifications || []).map((n) => (
              <div key={n.id} className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#251044] truncate">{n.title}</p>
                  <span className="text-[10px] text-[#8470A6] shrink-0">{formatDateTime(n.created_at)}</span>
                </div>
                <p className="text-[11px] text-[#5A467A] mt-0.5 line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
