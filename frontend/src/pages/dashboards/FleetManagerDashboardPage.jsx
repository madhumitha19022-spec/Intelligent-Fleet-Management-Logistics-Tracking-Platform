import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  BarChart3,
  FileSpreadsheet,
  Fuel,
  PlusCircle,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import StatusBadge from "../../components/StatusBadge";
import { AnimatedCounter, GlossyIcon3D, HoverCard, PageTransition } from "../../components/MotionPrimitives";
import { formatDateTime, formatINR } from "../../utils/indiaCities";

export default function FleetManagerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get("/dashboards/fleet-manager")
      .then((res) => setData(res.data))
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
  const firstName = (user?.full_name || "Fleet Manager").split(" ")[0];

  const kpiCards = [
    {
      title: "Active Vehicles",
      value: k.active_vehicles ?? 0,
      sub: `${k.total_vehicles ?? 0} total • ${k.utilization_pct ?? 0}% utilization`,
      icon: Truck,
      tone: "violet",
    },
    {
      title: "Available Fleet",
      value: k.available_vehicles ?? 0,
      sub: `${k.available_drivers ?? 0} drivers ready for assignment`,
      icon: ShieldCheck,
      tone: "emerald",
    },
    {
      title: "Avg Vehicle Health",
      value: k.avg_health_score ?? 0,
      decimals: 1,
      suffix: "%",
      sub: `${k.overdue_maintenance ?? 0} overdue maintenance ticket(s)`,
      icon: Wrench,
      tone: "amber",
    },
    {
      title: "Fleet Fuel Spend",
      value: k.total_fuel_spend_inr ?? 0,
      prefix: "₹",
      sub: `${k.maintenance_vehicles ?? 0} unit(s) in service bay`,
      icon: Fuel,
      tone: "soft",
    },
  ];

  const quickActions = [
    { label: "Register Vehicle", to: "/fleet", icon: PlusCircle },
    { label: "Manage Fleet", to: "/fleet", icon: Truck },
    { label: "Vehicle Maintenance", to: "/maintenance", icon: Wrench },
    { label: "Driver Roster", to: "/drivers", icon: Users },
    { label: "Fleet Analytics", to: "/analytics", icon: BarChart3 },
    { label: "Fleet Reports", to: "/reports", icon: FileSpreadsheet },
  ];

  return (
    <PageTransition className="space-y-5">
      {/* Fleet Manager Welcome Banner */}
      <div className="relative rounded-[28px] overflow-hidden border border-[#E9DCFF] bg-gradient-to-r from-[#F5F0FF] via-[#EAE0FF] to-[#D8C4FF] shadow-lavender p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 border border-[#D5BCFF] text-[11px] font-bold text-[#5424A8]">
            <Truck className="w-3.5 h-3.5 text-[#8547E8]" /> Fleet Operations Control
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#251044] mt-2.5 leading-tight">
            Welcome back, <span className="text-[#5424A8]">{firstName}!</span> Keep Every Asset Road-Ready
          </h1>
          <p className="text-xs sm:text-sm text-[#5A467A] mt-1.5">
            Monitor fleet utilization, vehicle registration, driver assignments, fuel efficiency, and preventive maintenance schedules across India.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/fleet" className="btn-violet px-4 py-2.5 rounded-full text-xs font-bold">
            Open Fleet Control
          </Link>
          <Link to="/maintenance" className="btn-lavender-soft px-4 py-2.5 rounded-full text-xs font-bold border border-[#D5BCFF]">
            Maintenance Bay
          </Link>
        </div>
      </div>

      {/* 4 Fleet KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((c) => (
          <HoverCard key={c.title} className="rounded-[24px] p-4 sm:p-5 flex items-center gap-3.5">
            <GlossyIcon3D icon={c.icon} tone={c.tone} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#5A467A]">{c.title}</p>
              <p className="text-2xl font-extrabold text-[#251044] mt-0.5">
                {c.prefix ? formatINR(c.value) : <AnimatedCounter value={c.value} decimals={c.decimals || 0} suffix={c.suffix || ""} />}
              </p>
              <p className="text-[11px] font-semibold text-[#8470A6] truncate mt-0.5">{c.sub}</p>
            </div>
          </HoverCard>
        ))}
      </div>

      {/* Fleet Quick Actions */}
      <div className="lavender-card rounded-[28px] p-5">
        <h2 className="text-sm font-extrabold text-[#251044] mb-3">Fleet Manager Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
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

      {/* Charts: Fuel Consumption + Vehicle Status */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="lavender-card rounded-[28px] p-5">
          <h3 className="text-sm font-extrabold text-[#251044] mb-4 flex items-center gap-2">
            <Fuel className="w-4 h-4 text-[#8547E8]" /> Fuel Consumption by Vehicle (Liters)
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.fuel_by_vehicle || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9DCFF" vertical={false} />
                <XAxis dataKey="vehicle" tick={{ fontSize: 11, fill: "#5A467A" }} />
                <YAxis tick={{ fontSize: 11, fill: "#5A467A" }} />
                <Tooltip />
                <Bar dataKey="liters" name="Liters" fill="#8547E8" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lavender-card rounded-[28px] p-5">
          <h3 className="text-sm font-extrabold text-[#251044] mb-4">Vehicle Availability Breakdown</h3>
          <div className="grid sm:grid-cols-2 items-center gap-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.vehicle_status_breakdown || []}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {(data?.vehicle_status_breakdown || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 text-xs">
              {(data?.vehicle_status_breakdown || []).map((b) => (
                <div key={b.name} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F5F0FF] border border-[#E9DCFF]">
                  <span className="flex items-center gap-2 font-bold text-[#251044]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                    {b.name}
                  </span>
                  <span className="font-extrabold text-[#5424A8]">{b.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Watchlist + Maintenance Queue + Fleet Notifications */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lavender-card rounded-[28px] p-5 space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#251044] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#8547E8]" /> Vehicle Health Watchlist
          </h3>
          {(data?.vehicle_health_watchlist || []).map((v) => (
            <div key={v.id} className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-[#251044]">{v.vehicle_code} • {v.registration_number}</p>
                <p className="text-[11px] text-[#8470A6]">{v.current_city} • {v.assigned_driver}</p>
              </div>
              <span className={`font-extrabold px-2.5 py-1 rounded-full ${v.health_score < 75 ? "bg-rose-100 text-rose-700" : "bg-white text-[#5424A8]"}`}>
                {v.health_score}%
              </span>
            </div>
          ))}
        </div>

        <div className="lavender-card rounded-[28px] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044]">Upcoming Maintenance</h3>
            <Link to="/maintenance" className="text-xs font-bold text-[#8547E8] hover:underline">Manage</Link>
          </div>
          {(data?.upcoming_maintenance || []).map((m) => (
            <div key={m.id} className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex items-center justify-between text-xs">
              <div className="min-w-0 pr-2">
                <p className="font-bold text-[#251044] truncate">{m.vehicle_code} • {m.category}</p>
                <p className="text-[11px] text-[#8470A6] truncate">{m.scheduled_date} • {m.maintenance_code}</p>
              </div>
              <StatusBadge status={m.status} />
            </div>
          ))}
        </div>

        <div className="lavender-card rounded-[28px] p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044]">Fleet &amp; Maintenance Alerts</h3>
            <Link to="/notifications" className="text-xs font-bold text-[#8547E8] hover:underline">All</Link>
          </div>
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
    </PageTransition>
  );
}
