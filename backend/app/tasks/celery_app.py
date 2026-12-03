"""Celery background task configuration with graceful local fallback."""

from datetime import date
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.logging_config import logger

try:
    from celery import Celery
except ImportError:
    Celery = None

celery_app = None
if Celery is not None and settings.CELERY_BROKER_URL:
    celery_app = Celery(
        "fleetflow_tasks",
        broker=settings.CELERY_BROKER_URL,
        backend=settings.CELERY_RESULT_BACKEND or settings.CELERY_BROKER_URL,
    )
    celery_app.conf.timezone = "Asia/Kolkata"
    celery_app.conf.beat_schedule = {
        "scan-maintenance-reminders-hourly": {
            "task": "fleetflow.scan_maintenance_reminders",
            "schedule": 3600.0,
        },
        "step-simulated-telemetry-30s": {
            "task": "fleetflow.step_simulated_telemetry",
            "schedule": 30.0,
        },
    }


def run_maintenance_reminder_scan() -> dict:
    """Scan scheduled/overdue maintenance tickets and trigger alerts."""
    from app.models import MaintenanceRecord, Vehicle
    from app.services.notification_service import create_notification

    db = SessionLocal()
    created_alerts = 0
    try:
        today = date.today()
        records = (
            db.query(MaintenanceRecord)
            .filter(MaintenanceRecord.status.in_(["Scheduled", "Overdue"]))
            .all()
        )
        for rec in records:
            days_left = (rec.scheduled_date - today).days
            if days_left < 0 and rec.status != "Overdue":
                rec.status = "Overdue"
            if days_left <= 3:
                veh = db.query(Vehicle).filter(Vehicle.id == rec.vehicle_id).first()
                v_code = veh.vehicle_code if veh else f"Vehicle#{rec.vehicle_id}"
                create_notification(
                    db,
                    category="Maintenance Alert",
                    title=f"Maintenance Due: {v_code} ({rec.category})",
                    message=f"Ticket {rec.maintenance_code} scheduled for {rec.scheduled_date} ({rec.status}).",
                    severity="critical" if days_left < 0 else "warning",
                    channel="Push",
                    target_role="Fleet Manager",
                    related_entity_type="maintenance",
                    related_entity_id=rec.id,
                )
                created_alerts += 1
        db.commit()
    except Exception as exc:
        logger.error(f"Maintenance scan failed: {exc}")
    finally:
        db.close()
    return {"alerts_generated": created_alerts}


if celery_app is not None:
    @celery_app.task(name="fleetflow.scan_maintenance_reminders")
    def scan_maintenance_reminders_task():
        return run_maintenance_reminder_scan()

    @celery_app.task(name="fleetflow.step_simulated_telemetry")
    def step_simulated_telemetry_task():
        from app.services.telemetry_sim import step_simulated_telemetry
        db = SessionLocal()
        try:
            updates = step_simulated_telemetry(db)
            return {"updated_vehicles": len(updates)}
        finally:
            db.close()
