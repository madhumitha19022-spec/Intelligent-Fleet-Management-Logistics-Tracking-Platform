import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  Cpu,
  FileSpreadsheet,
  Package,
  Shield,
  Sparkles,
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

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get("/dashboards/admin")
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
  const sys = data?.system_monitoring || {};
  const firstName = (user?.full_name || "Admin").split(" ")[0];

  const kpiCards = [
    {
      title: "Platform Users",
      value: k.total_users ?? 0,
      sub: `${k.active_users ?? 0} active accounts • 4 RBAC roles`,
      icon: Shield,
      tone: "violet",
    },
    {
      title: "Active Fleet",
      value: k.active_vehicles ?? 0,
      sub: `${k.total_vehicles ?? 0} total • ${k.utilization_pct ?? 0}% utilization`,
      icon: Truck,
      tone: "emerald",
    },
    {
      title: "Total Shipments",
      value: k.total_shipments ?? 0,
      sub: `${k.delivered_shipments ?? 0} delivered • ${k.delayed_shipments ?? 0} delayed`,
      icon: Package,
      tone: "amber",
    },
    {
      title: "Unread System Alerts",
      value: k.unread_alerts ?? 0,
      sub: `${k.open_maintenance ?? 0} open maintenance tickets`,
      icon: Bell,
      tone: "soft",
    },
  ];

  const adminQuickActions = [
    { label: "Users & RBAC", to: "/users", icon: Shield },
    { label: "Fleet Registry", to: "/fleet", icon: Truck },
    { label: "Shipments", to: "/shipments", icon: Package },
    { label: "Drivers", to: "/drivers", icon: Users },
    { label: "Maintenance", to: "/maintenance", icon: Wrench },
    { label: "Reports", to: "/reports", icon: FileSpreadsheet },
  ];

  return (
    <PageTransition className="space-y-5">
      {/* Administrator Executive Banner */}
      <div className="relative rounded-[28px] overflow-hidden border border-[#D5BCFF] bg-gradient-to-r from-[#251044] via-[#451E8C] to-[#7C3AED] text-white shadow-lavender-lg p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold text-[#E9DCFF]">
            <Sparkles className="w-3.5 h-3.5" /> Administrator Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2.5 leading-tight">
            Welcome back, {firstName}! Full System Governance
          </h1>
          <p className="text-xs sm:text-sm text-[#E9DCFF]/90 mt-1.5">
            Complete visibility across RBAC user permissions, fleet utilization, Indian corridor shipments, maintenance health, and Celery/Redis infrastructure.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/users"
            className="px-4 py-2.5 rounded-full bg-white text-[#5424A8] text-xs font-extrabold hover:bg-[#F5F0FF] transition shadow-sm"
          >
            Manage Users &amp; Roles
          </Link>
          <Link
            to="/analytics"
            className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold transition"
          >
            System Analytics
          </Link>
        </div>
      </div>

      {/* 4 System KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((c) => (
          <HoverCard key={c.title} className="rounded-[24px] p-4 sm:p-5 flex items-center gap-3.5">
            <GlossyIcon3D icon={c.icon} tone={c.tone} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#5A467A]">{c.title}</p>
              <p className="text-2xl font-extrabold text-[#251044] mt-0.5">
                <AnimatedCounter value={c.value} />
              </p>
              <p className="text-[11px] font-semibold text-[#8470A6] truncate mt-0.5">{c.sub}</p>
            </div>
          </HoverCard>
        ))}
      </div>

      {/* Quick Actions + Fuel Spend Summary */}
      <div className="lavender-card rounded-[28px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-extrabold text-[#251044]">Administrator Quick Actions</h2>
          <span className="text-xs font-bold text-[#5424A8] bg-[#F5F0FF] px-3 py-1 rounded-full border border-[#E9DCFF]">
            Total Fleet Fuel Spend: {formatINR(k.total_fuel_spend_inr)}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {adminQuickActions.map((qa) => {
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

      {/* Charts Row: RBAC Role Distribution & Fleet Status */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="lavender-card rounded-[28px] p-5">
          <h3 className="text-sm font-extrabold text-[#251044] mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#8547E8]" /> RBAC User Distribution by Role
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.role_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9DCFF" vertical={false} />
                <XAxis dataKey="role" tick={{ fontSize: 11, fill: "#5A467A" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5A467A" }} />
                <Tooltip />
                <Bar dataKey="count" name="Users" fill="#8547E8" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lavender-card rounded-[28px] p-5">
          <h3 className="text-sm font-extrabold text-[#251044] mb-4">Fleet Operational Breakdown</h3>
          <div className="grid sm:grid-cols-2 items-center gap-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.fleet_status_breakdown || []}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {(data?.fleet_status_breakdown || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 text-xs">
              {(data?.fleet_status_breakdown || []).map((b) => (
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

      {/* Infrastructure Monitoring + Driver Leaderboard & Notifications */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="lavender-card rounded-[28px] p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#251044] flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#8547E8]" /> System &amp; Infrastructure Monitoring
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex justify-between items-center">
              <span className="font-semibold">Relational DB ({sys.database?.dialect})</span>
              <StatusBadge status="Available" />
            </div>
            <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex justify-between items-center">
              <span className="font-semibold">Cache Layer ({sys.cache?.mode})</span>
              <StatusBadge status="Active" />
            </div>
            <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex justify-between items-center">
              <span className="font-semibold">Celery Broker ({sys.celery?.broker_status}) • {sys.celery?.worker_count ?? 0} worker(s)</span>
              <StatusBadge status={sys.celery?.broker_status === "connected" ? "Active" : "Idle"} />
            </div>
            <div className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] flex justify-between items-center">
              <span className="font-semibold">WebSockets (Tracking: {sys.websockets?.tracking_subscribers ?? 0} | Alerts: {sys.websockets?.alert_subscribers ?? 0})</span>
              <Activity className="w-4 h-4 text-[#8547E8]" />
            </div>
          </div>
        </div>

        <div className="lavender-card rounded-[28px] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#251044]">Recent System Notifications</h3>
            <Link to="/notifications" className="text-xs font-bold text-[#8547E8] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(data?.recent_notifications || []).map((n) => (
              <div key={n.id} className="p-3 rounded-2xl bg-[#F5F0FF] border border-[#E9DCFF] text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#251044] truncate">{n.title}</p>
                  <span className="text-[10px] text-[#8470A6] shrink-0">{formatDateTime(n.created_at)}</span>
                </div>
                <p className="text-[11px] text-[#5A467A] mt-0.5 line-clamp-1">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
