"""Central RBAC permission matrix and data-isolation helpers for FleetFlow."""

from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Driver, User

ROLE_DASHBOARD_PATHS = {
    "Administrator": "/admin/dashboard",
    "Fleet Manager": "/fleet-manager/dashboard",
    "Dispatcher": "/dispatcher/dashboard",
    "Driver": "/driver/dashboard",
}

ROLE_PERMISSIONS = {
    "Administrator": {
        "dashboard_route": "/admin/dashboard",
        "modules": [
            "overall_dashboard",
            "user_management",
            "role_permission_management",
            "fleet_management",
            "driver_management",
            "shipment_management",
            "trip_management",
            "route_management",
            "live_tracking",
            "vehicle_maintenance",
            "analytics",
            "ai_insights",
            "reports",
            "notifications",
            "system_monitoring",
            "settings",
        ],
        "capabilities": {
            "manage_users": True,
            "manage_vehicles": True,
            "delete_vehicles": True,
            "assign_vehicles": True,
            "manage_drivers": True,
            "manage_shipments": True,
            "schedule_trips": True,
            "optimize_routes": True,
            "manage_maintenance": True,
            "view_admin_analytics": True,
            "view_fleet_analytics": True,
            "view_logistics_analytics": True,
            "export_reports": True,
            "system_monitoring": True,
        },
    },
    "Fleet Manager": {
        "dashboard_route": "/fleet-manager/dashboard",
        "modules": [
            "fleet_dashboard",
            "fleet_management",
            "vehicle_registration",
            "fleet_monitoring",
            "vehicle_assignment",
            "driver_management",
            "vehicle_maintenance",
            "fleet_utilization",
            "fleet_analytics",
            "fleet_reports",
            "notifications",
            "settings",
        ],
        "capabilities": {
            "manage_users": False,
            "manage_vehicles": True,
            "delete_vehicles": False,
            "assign_vehicles": True,
            "manage_drivers": True,
            "manage_shipments": False,
            "schedule_trips": True,
            "optimize_routes": True,
            "manage_maintenance": True,
            "view_admin_analytics": False,
            "view_fleet_analytics": True,
            "view_logistics_analytics": False,
            "export_reports": True,
            "system_monitoring": False,
        },
    },
    "Dispatcher": {
        "dashboard_route": "/dispatcher/dashboard",
        "modules": [
            "dispatcher_dashboard",
            "shipment_management",
            "trip_scheduling",
            "driver_assignment",
            "vehicle_assignment",
            "delivery_status_management",
            "shipment_tracking",
            "route_monitoring",
            "logistics_analytics",
            "notifications",
            "settings",
        ],
        "capabilities": {
            "manage_users": False,
            "manage_vehicles": False,
            "delete_vehicles": False,
            "assign_vehicles": True,
            "manage_drivers": False,
            "manage_shipments": True,
            "schedule_trips": True,
            "optimize_routes": True,
            "manage_maintenance": False,
            "view_admin_analytics": False,
            "view_fleet_analytics": False,
            "view_logistics_analytics": True,
            "export_reports": False,
            "system_monitoring": False,
        },
    },
    "Driver": {
        "dashboard_route": "/driver/dashboard",
        "modules": [
            "driver_dashboard",
            "my_performance",
            "my_assignments",
            "my_shipments",
            "assigned_trip_details",
            "real_time_tracking",
            "trip_status_updates",
            "my_notifications",
            "settings",
        ],
        "capabilities": {
            "manage_users": False,
            "manage_vehicles": False,
            "delete_vehicles": False,
            "assign_vehicles": False,
            "manage_drivers": False,
            "manage_shipments": False,
            "schedule_trips": False,
            "optimize_routes": False,
            "manage_maintenance": False,
            "view_admin_analytics": False,
            "view_fleet_analytics": False,
            "view_logistics_analytics": False,
            "export_reports": False,
            "system_monitoring": False,
        },
    },
}


def resolve_driver_for_user(db: Session, user: User) -> Optional[Driver]:
    """Resolve the Driver profile owned by an authenticated Driver user."""
    driver = db.query(Driver).filter(Driver.user_id == user.id).first()
    if driver:
        return driver
    if user.email:
        driver = db.query(Driver).filter(Driver.email == user.email.lower()).first()
        if driver and driver.user_id is None:
            driver.user_id = user.id
            db.commit()
            db.refresh(driver)
            return driver
    return None


def require_driver_profile(db: Session, user: User) -> Driver:
    """Return the Driver profile for the logged-in Driver or raise 403."""
    driver = resolve_driver_for_user(db, user)
    if not driver:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No driver profile linked to this account.",
        )
    return driver
