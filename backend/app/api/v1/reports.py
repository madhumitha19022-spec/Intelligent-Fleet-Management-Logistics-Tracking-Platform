"""Reports & Export Module: Preview + Real PDF & Excel (.xlsx) Export."""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_roles
from app.models import User
from app.services.report_generator import (
    build_report_dataset,
    export_report_excel,
    export_report_pdf,
)

router = APIRouter(prefix="/reports", tags=["Reports & Export"])

REPORT_TYPES = {
    "fleet_utilization": "Fleet Utilization Report",
    "fuel_consumption": "Fuel Consumption Report",
    "driver_performance": "Driver Performance Report",
    "delivery_performance": "Delivery Performance Report",
    "maintenance": "Vehicle Maintenance Report",
}

FLEET_MANAGER_REPORTS = {"fleet_utilization", "fuel_consumption", "driver_performance", "maintenance"}


def _validate_report_access(report_type: str, user: User) -> None:
    if report_type not in REPORT_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid report_type. Choose from: {', '.join(REPORT_TYPES)}")
    if user.role == "Fleet Manager" and report_type not in FLEET_MANAGER_REPORTS:
        raise HTTPException(status_code=403, detail="Fleet Manager can only access fleet, fuel, driver, and maintenance reports.")


@router.get("/preview/{report_type}")
def preview_report(
    report_type: str,
    current_user: User = Depends(require_roles("Administrator", "Fleet Manager")),
    db: Session = Depends(get_db),
):
    _validate_report_access(report_type, current_user)
    title, headers, rows, summary = build_report_dataset(db, report_type)
    return {
        "report_type": report_type,
        "title": title,
        "summary": summary,
        "headers": headers,
        "rows": rows,
    }


@router.get("/export/{report_type}/pdf")
def download_pdf_report(
    report_type: str,
    current_user: User = Depends(require_roles("Administrator", "Fleet Manager")),
    db: Session = Depends(get_db),
):
    _validate_report_access(report_type, current_user)
    pdf_bytes = export_report_pdf(db, report_type)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="fleetflow_{report_type}.pdf"'},
    )


@router.get("/export/{report_type}/excel")
def download_excel_report(
    report_type: str,
    current_user: User = Depends(require_roles("Administrator", "Fleet Manager")),
    db: Session = Depends(get_db),
):
    _validate_report_access(report_type, current_user)
    xlsx_bytes = export_report_excel(db, report_type)
    return Response(
        content=xlsx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="fleetflow_{report_type}.xlsx"'},
    )
