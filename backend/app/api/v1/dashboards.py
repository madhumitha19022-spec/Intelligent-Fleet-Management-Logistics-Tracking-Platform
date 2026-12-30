"""Dedicated Role-Based Dashboard API endpoints (Administrator, Fleet Manager, Dispatcher, Driver)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import check_db_health, get_db
from app.core.mongo_store import mongo_store
from app.core.permissions import ROLE_PERMISSIONS, resolve_driver_for_user
from app.core.redis_cache import cache_manager
from app.core.security import get_current_user, require_roles
from app.models import (
    Driver,
    DriverAttendanceLog,
    FuelLog,
    MaintenanceRecord,
    Notification,
    Shipment,
    Trip,
    User,
    Vehicle,
)
from app.tasks.celery_app import get_celery_health
from app.websockets.manager import ws_manager

router = APIRouter(prefix="/dashboards", tags=["Role-Based Dashboards"])


@router.get("/permissions")
def get_my_permissions(current_user: User = Depends(get_current_user)):
    """Return server-authoritative permissions & dashboard redirect target for the current user."""
    meta = ROLE_PERMISSIONS.get(current_user.role, ROLE_PERMISSIONS["Driver"])
    return {
        "role": current_user.role,
        "dashboard_route": meta["dashboard_route"],
        "modules": meta["modules"],
        "capabilities": meta["capabilities"],
    }


@router.get("/admin")
def get_admin_role_dashboard(
    current_user: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
):
    """Administrator-only system-wide executive & infrastructure dashboard."""
    users = db.query(User).all()
    vehicles = db.query(Vehicle).all()
    shipments = db.query(Shipment).all()
    drivers = db.query(Driver).all()
    trips = db.query(Trip).all()
    maintenance = db.query(MaintenanceRecord).all()
    fuel_logs = db.query(FuelLog).all()
    notifications = db.query(Notification).order_by(Notification.created_at.desc()).limit(6).all()
    unread_alerts = db.query(Notification).filter(Notification.is_read == False).count()  # noqa: E712

    in_transit_v = sum(1 for v in vehicles if v.current_status == "In Transit")
    delayed_s = sum(1 for s in shipments if s.status == "Delayed")
    delivered_s = sum(1 for s in shipments if s.status == "Delivered")

    role_distribution = [
        {"role": r, "count": sum(1 for u in users if u.role == r)}
        for r in ("Administrator", "Fleet Manager", "Dispatcher", "Driver")
    ]

    return {
        "role": "Administrator",
        "kpis": {
            "total_users": len(users),
            "active_users": sum(1 for u in users if u.is_active),
            "total_vehicles": len(vehicles),
            "active_vehicles": in_transit_v,
            "utilization_pct": round((in_transit_v / max(len(vehicles), 1)) * 100, 1),
            "total_shipments": len(shipments),
            "delayed_shipments": delayed_s,
            "delivered_shipments": delivered_s,
            "total_drivers": len(drivers),
            "active_trips": sum(1 for t in trips if t.status == "Active"),
            "open_maintenance": sum(1 for m in maintenance if m.status in ("Scheduled", "In Progress", "Overdue")),
            "unread_alerts": unread_alerts,
            "total_fuel_spend_inr": round(sum(f.cost_inr for f in fuel_logs), 0),
        },
        "role_distribution": role_distribution,
        "fleet_status_breakdown": [
            {"name": "In Transit", "value": in_transit_v, "color": "#7C3AED"},
            {"name": "Available", "value": sum(1 for v in vehicles if v.current_status == "Available"), "color": "#10B981"},
            {"name": "Maintenance", "value": sum(1 for v in vehicles if v.current_status == "Maintenance"), "color": "#F59E0B"},
            {"name": "Idle", "value": sum(1 for v in vehicles if v.current_status == "Idle"), "color": "#A78BFA"},
        ],
        "driver_leaderboard": [
            {
                "id": d.id,
                "driver_code": d.driver_code,
                "full_name": d.full_name,
                "home_city": d.home_city,
                "safety_score": d.safety_score,
                "on_time_rate": d.on_time_rate,
                "status": d.status,
            }
            for d in sorted(drivers, key=lambda x: x.safety_score, reverse=True)[:5]
        ],
        "system_monitoring": {
            "database": check_db_health(),
            "cache": cache_manager.health(),
            "celery": get_celery_health(),
            "telemetry_store": mongo_store.health(),
            "websockets": ws_manager.stats(),
        },
        "recent_notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "category": n.category,
                "severity": n.severity,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifications
        ],
    }


@router.get("/fleet-manager")
def get_fleet_manager_dashboard(
    current_user: User = Depends(require_roles("Administrator", "Fleet Manager")),
    db: Session = Depends(get_db),
):
    """Fleet Manager dashboard: vehicles, utilization, maintenance, fuel & drivers."""
    vehicles = db.query(Vehicle).all()
    drivers = db.query(Driver).all()
    maintenance = db.query(MaintenanceRecord).all()
    fuel_logs = db.query(FuelLog).all()
    notifications = (
        db.query(Notification)
        .filter(
            (Notification.target_role == "Fleet Manager")
            | (Notification.category.in_(["Maintenance Alert", "Vehicle Health", "Fuel Analytics", "Driver Assignment"]))
        )
        .order_by(Notification.created_at.desc())
        .limit(6)
        .all()
    )

    total = len(vehicles)
    in_transit = sum(1 for v in vehicles if v.current_status == "In Transit")
    available = sum(1 for v in vehicles if v.current_status == "Available")
    in_maint = sum(1 for v in vehicles if v.current_status == "Maintenance")

    return {
        "role": "Fleet Manager",
        "kpis": {
            "total_vehicles": total,
            "active_vehicles": in_transit,
            "available_vehicles": available,
            "maintenance_vehicles": in_maint,
            "utilization_pct": round((in_transit / max(total, 1)) * 100, 1),
            "avg_health_score": round(sum(v.health_score or 90 for v in vehicles) / max(total, 1), 1),
            "total_fuel_spend_inr": round(sum(f.cost_inr for f in fuel_logs), 0),
            "overdue_maintenance": sum(1 for m in maintenance if m.status == "Overdue"),
            "available_drivers": sum(1 for d in drivers if d.status == "Available"),
        },
        "vehicle_status_breakdown": [
            {"name": "In Transit", "value": in_transit, "color": "#7C3AED"},
            {"name": "Available", "value": available, "color": "#10B981"},
            {"name": "Maintenance", "value": in_maint, "color": "#F59E0B"},
            {"name": "Idle", "value": sum(1 for v in vehicles if v.current_status == "Idle"), "color": "#A78BFA"},
        ],
        "fuel_by_vehicle": [
            {
                "vehicle": v.vehicle_code,
                "liters": round(sum(f.liters for f in fuel_logs if f.vehicle_id == v.id) or 0.0, 1),
                "efficiency_kmpl": round(v.fuel_efficiency_kmpl or 5.5, 2),
                "fuel_level_pct": round(v.current_fuel_level_pct or 0.0, 1),
            }
            for v in vehicles[:8]
        ],
        "vehicle_health_watchlist": [
            {
                "id": v.id,
                "vehicle_code": v.vehicle_code,
                "registration_number": v.registration_number,
                "vehicle_type": v.vehicle_type,
                "current_status": v.current_status,
                "current_city": v.current_city,
                "health_score": round(v.health_score or 90.0, 1),
                "odometer_km": round(v.odometer_km or 0.0, 0),
                "assigned_driver": v.assigned_driver.full_name if v.assigned_driver else "Unassigned",
            }
            for v in sorted(vehicles, key=lambda x: x.health_score or 100)[:6]
        ],
        "upcoming_maintenance": [
            {
                "id": m.id,
                "maintenance_code": m.maintenance_code,
                "vehicle_code": m.vehicle.vehicle_code if m.vehicle else f"VH#{m.vehicle_id}",
                "category": m.category,
                "severity": m.severity,
                "status": m.status,
                "scheduled_date": str(m.scheduled_date),
                "service_center": m.service_center,
            }
            for m in sorted(maintenance, key=lambda x: x.scheduled_date)
            if m.status != "Completed"
        ][:6],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "severity": n.severity,
                "category": n.category,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifications
        ],
    }


@router.get("/dispatcher")
def get_dispatcher_dashboard(
    current_user: User = Depends(require_roles("Administrator", "Dispatcher")),
    db: Session = Depends(get_db),
):
    """Dispatcher dashboard: shipments, trip scheduling, assignments, route performance & tracking."""
    shipments = db.query(Shipment).order_by(Shipment.id.desc()).all()
    trips = db.query(Trip).order_by(Trip.id.desc()).all()
    vehicles = db.query(Vehicle).all()
    drivers = db.query(Driver).all()
    notifications = (
        db.query(Notification)
        .filter(
            (Notification.target_role == "Dispatcher")
            | (Notification.category.in_(["Shipment Delay", "Shipment Update", "Delivery Notification", "Route Change", "Driver Assignment"]))
        )
        .order_by(Notification.created_at.desc())
        .limit(6)
        .all()
    )

    total_s = len(shipments)
    active_s = sum(1 for s in shipments if s.status in ("Assigned", "In Transit"))
    delayed_s = sum(1 for s in shipments if s.status == "Delayed")
    delivered_s = sum(1 for s in shipments if s.status == "Delivered")
    unassigned_s = sum(1 for s in shipments if s.status == "Created" or not s.vehicle_id)

    return {
        "role": "Dispatcher",
        "kpis": {
            "total_shipments": total_s,
            "active_shipments": active_s,
            "unassigned_shipments": unassigned_s,
            "delayed_shipments": delayed_s,
            "delivered_shipments": delivered_s,
            "on_time_eta_pct": round(((total_s - delayed_s) / max(total_s, 1)) * 100, 1),
            "active_trips": sum(1 for t in trips if t.status == "Active"),
            "available_vehicles": sum(1 for v in vehicles if v.current_status == "Available"),
            "available_drivers": sum(1 for d in drivers if d.status == "Available"),
        },
        "delivery_breakdown": [
            {"status": st, "count": sum(1 for s in shipments if s.status == st)}
            for st in ("Created", "Assigned", "In Transit", "Delayed", "Delivered")
        ],
        "dispatch_queue": [
            {
                "id": s.id,
                "tracking_number": s.tracking_number,
                "customer_name": s.customer_name,
                "corridor": f"{s.pickup_city} -> {s.delivery_city}",
                "status": s.status,
                "priority": s.priority,
                "progress_pct": s.progress_pct,
                "vehicle_code": s.vehicle.vehicle_code if s.vehicle else None,
                "driver_name": s.driver.full_name if s.driver else None,
                "delay_reason": s.delay_reason,
                "eta": s.eta.isoformat() if s.eta else None,
            }
            for s in shipments[:8]
        ],
        "active_trips_list": [
            {
                "id": t.id,
                "trip_code": t.trip_code,
                "corridor": f"{t.origin_city} -> {t.destination_city}",
                "vehicle_code": t.vehicle.vehicle_code if t.vehicle else None,
                "driver_name": t.driver.full_name if t.driver else None,
                "route_strategy": t.route_strategy,
                "planned_distance_km": t.planned_distance_km,
                "status": t.status,
            }
            for t in trips[:6]
        ],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "severity": n.severity,
                "category": n.category,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifications
        ],
    }


@router.get("/driver")
def get_driver_dashboard(
    current_user: User = Depends(require_roles("Driver")),
    db: Session = Depends(get_db),
):
    """Driver-only personal dashboard returning strictly their own assignments, vehicle, trips & metrics."""
    driver = resolve_driver_for_user(db, current_user)
    if not driver:
        return {
            "role": "Driver",
            "profile_linked": False,
            "driver": None,
            "assigned_vehicle": None,
            "my_shipments": [],
            "my_trips": [],
            "attendance_logs": [],
            "notifications": [],
        }

    assigned_vehicle = driver.assigned_vehicle
    my_shipments = (
        db.query(Shipment)
        .filter(Shipment.driver_id == driver.id)
        .order_by(Shipment.id.desc())
        .all()
    )
    my_trips = (
        db.query(Trip)
        .filter(Trip.driver_id == driver.id)
        .order_by(Trip.id.desc())
        .all()
    )
    attendance_logs = (
        db.query(DriverAttendanceLog)
        .filter(DriverAttendanceLog.driver_id == driver.id)
        .order_by(DriverAttendanceLog.recorded_at.desc())
        .limit(8)
        .all()
    )
    notifications = (
        db.query(Notification)
        .filter((Notification.user_id == current_user.id) | (Notification.target_role == "Driver"))
        .order_by(Notification.created_at.desc())
        .limit(8)
        .all()
    )

    return {
        "role": "Driver",
        "profile_linked": True,
        "driver": {
            "id": driver.id,
            "driver_code": driver.driver_code,
            "full_name": driver.full_name,
            "phone": driver.phone,
            "email": driver.email,
            "license_number": driver.license_number,
            "license_type": driver.license_type,
            "license_expiry": str(driver.license_expiry),
            "home_city": driver.home_city,
            "home_state": driver.home_state,
            "status": driver.status,
            "attendance_status": driver.attendance_status,
            "rating": driver.rating,
            "on_time_rate": driver.on_time_rate,
            "total_trips": driver.total_trips,
            "total_distance_km": driver.total_distance_km,
            "safety_score": driver.safety_score,
        },
        "assigned_vehicle": {
            "id": assigned_vehicle.id,
            "vehicle_code": assigned_vehicle.vehicle_code,
            "registration_number": assigned_vehicle.registration_number,
            "make_model": assigned_vehicle.make_model,
            "vehicle_type": assigned_vehicle.vehicle_type,
            "fuel_type": assigned_vehicle.fuel_type,
            "current_status": assigned_vehicle.current_status,
            "current_city": assigned_vehicle.current_city,
            "current_state": assigned_vehicle.current_state,
            "current_lat": assigned_vehicle.current_lat,
            "current_lng": assigned_vehicle.current_lng,
            "current_speed_kmph": assigned_vehicle.current_speed_kmph,
            "current_fuel_level_pct": assigned_vehicle.current_fuel_level_pct,
            "health_score": assigned_vehicle.health_score,
            "odometer_km": assigned_vehicle.odometer_km,
        }
        if assigned_vehicle
        else None,
        "my_shipments": [
            {
                "id": s.id,
                "tracking_number": s.tracking_number,
                "customer_name": s.customer_name,
                "cargo_description": s.cargo_description,
                "weight_kg": s.weight_kg,
                "pickup_city": s.pickup_city,
                "pickup_state": s.pickup_state,
                "pickup_lat": s.pickup_lat,
                "pickup_lng": s.pickup_lng,
                "delivery_city": s.delivery_city,
                "delivery_state": s.delivery_state,
                "delivery_lat": s.delivery_lat,
                "delivery_lng": s.delivery_lng,
                "status": s.status,
                "progress_pct": s.progress_pct,
                "route_strategy": s.route_strategy,
                "distance_km": s.distance_km,
                "eta": s.eta.isoformat() if s.eta else None,
                "delay_reason": s.delay_reason,
            }
            for s in my_shipments
        ],
        "my_trips": [
            {
                "id": t.id,
                "trip_code": t.trip_code,
                "origin_city": t.origin_city,
                "destination_city": t.destination_city,
                "route_strategy": t.route_strategy,
                "planned_distance_km": t.planned_distance_km,
                "estimated_duration_min": t.estimated_duration_min,
                "status": t.status,
                "scheduled_start": t.scheduled_start.isoformat() if t.scheduled_start else None,
            }
            for t in my_trips
        ],
        "attendance_logs": [
            {
                "id": a.id,
                "action": a.action,
                "city": a.city,
                "notes": a.notes,
                "recorded_at": a.recorded_at.isoformat() if a.recorded_at else None,
            }
            for a in attendance_logs
        ],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "severity": n.severity,
                "category": n.category,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifications
        ],
    }
