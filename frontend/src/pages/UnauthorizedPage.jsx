import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "../utils/rbac";
import { PageTransition } from "../components/MotionPrimitives";

export default function UnauthorizedPage({ requiredRoles = [] }) {
  const { user } = useAuth();
  const homePath = getDashboardPath(user?.role);

  return (
    <PageTransition className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="lavender-card rounded-[32px] max-w-lg w-full p-8 text-center border border-rose-200/80 shadow-lavender-lg">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-rose-100 to-[#E9DCFF] border border-rose-200 flex items-center justify-center text-rose-600 mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <span className="inline-block px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider">
          403 • Access Restricted
        </span>
        <h1 className="text-2xl font-extrabold text-[#251044] mt-3">
          Unauthorized Route Access
        </h1>
        <p className="text-xs sm:text-sm text-[#5A467A] mt-2 leading-relaxed">
          Your current role (<strong className="text-[#5424A8]">{user?.role || "Unknown"}</strong>) does not have permission to view this module.
          {requiredRoles.length > 0 && (
            <> Allowed role(s): <strong>{requiredRoles.join(", ")}</strong>.</>
          )}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={homePath}
            className="btn-violet px-5 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Return to My Dashboard
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
