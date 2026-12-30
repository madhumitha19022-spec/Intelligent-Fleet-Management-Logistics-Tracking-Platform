"""Comprehensive Role-Based Access Control (RBAC) & Role Dashboard Integration Tests."""

import os
import tempfile
import pytest
from fastapi.testclient import TestClient

_tmp_db = os.path.join(tempfile.gettempdir(), "fleetflow_rbac_test.db")
if os.path.exists(_tmp_db):
    os.remove(_tmp_db)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db}"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login(client, email, password):
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_unauthenticated_access_rejected(client):
    for method, path in [
        ("GET", "/api/v1/dashboards/admin"),
        ("GET", "/api/v1/dashboards/fleet-manager"),
        ("GET", "/api/v1/dashboards/dispatcher"),
        ("GET", "/api/v1/dashboards/driver"),
        ("GET", "/api/v1/users"),
        ("GET", "/api/v1/fleet/vehicles"),
        ("GET", "/api/v1/shipments"),
    ]:
        res = client.request(method, path)
        assert res.status_code == 401, f"Expected 401 for {path}, got {res.status_code}"


def test_role_permissions_and_dashboard_redirection_targets(client):
    expected_routes = [
        ("admin@fleetflow.in", "Admin@123", "Administrator", "/admin/dashboard"),
        ("manager@fleetflow.in", "Manager@123", "Fleet Manager", "/fleet-manager/dashboard"),
        ("dispatcher@fleetflow.in", "Dispatch@123", "Dispatcher", "/dispatcher/dashboard"),
        ("driver@fleetflow.in", "Driver@123", "Driver", "/driver/dashboard"),
    ]
    for email, pwd, role, expected_path in expected_routes:
        token = _login(client, email, pwd)
        perm = client.get("/api/v1/dashboards/permissions", headers=_headers(token))
        assert perm.status_code == 200
        assert perm.json()["role"] == role
        assert perm.json()["dashboard_route"] == expected_path

        # Logout works cleanly
        out = client.post("/api/v1/auth/logout", headers=_headers(token))
        assert out.status_code == 200


def test_administrator_full_access(client):
    h = _headers(_login(client, "admin@fleetflow.in", "Admin@123"))

    assert client.get("/api/v1/dashboards/admin", headers=h).status_code == 200
    assert client.get("/api/v1/dashboards/fleet-manager", headers=h).status_code == 200
    assert client.get("/api/v1/dashboards/dispatcher", headers=h).status_code == 200
    assert client.get("/api/v1/users", headers=h).status_code == 200
    assert client.get("/api/v1/users/roles-permissions", headers=h).status_code == 200
    assert client.get("/api/v1/analytics/admin-dashboard", headers=h).status_code == 200
    assert client.get("/api/v1/maintenance", headers=h).status_code == 200
    assert client.get("/api/v1/reports/preview/delivery_performance", headers=h).status_code == 200
    assert client.get("/api/v1/tasks/worker-health", headers=h).status_code == 200


def test_fleet_manager_rbac_and_admin_blocking(client):
    h = _headers(_login(client, "manager@fleetflow.in", "Manager@123"))

    # Allowed Fleet Manager endpoints
    assert client.get("/api/v1/dashboards/fleet-manager", headers=h).status_code == 200
    assert client.get("/api/v1/fleet/vehicles", headers=h).status_code == 200
    assert client.get("/api/v1/drivers", headers=h).status_code == 200
    assert client.get("/api/v1/maintenance", headers=h).status_code == 200
    assert client.get("/api/v1/analytics/fleet-dashboard", headers=h).status_code == 200
    assert client.get("/api/v1/reports/preview/fleet_utilization", headers=h).status_code == 200

    # Forbidden Admin / Dispatcher / Driver endpoints
    assert client.get("/api/v1/dashboards/admin", headers=h).status_code == 403
    assert client.get("/api/v1/dashboards/dispatcher", headers=h).status_code == 403
    assert client.get("/api/v1/dashboards/driver", headers=h).status_code == 403
    assert client.get("/api/v1/users", headers=h).status_code == 403
    assert client.get("/api/v1/users/roles-permissions", headers=h).status_code == 403
    assert client.get("/api/v1/analytics/admin-dashboard", headers=h).status_code == 403
    assert client.get("/api/v1/analytics/logistics-dashboard", headers=h).status_code == 403
    assert client.get("/api/v1/tasks/worker-health", headers=h).status_code == 403
    assert client.get("/api/v1/reports/preview/delivery_performance", headers=h).status_code == 403
    assert client.get("/api/v1/shipments", headers=h).status_code == 403
    assert client.delete("/api/v1/fleet/vehicles/1", headers=h).status_code == 403


def test_dispatcher_rbac_and_fleet_admin_blocking(client):
    h = _headers(_login(client, "dispatcher@fleetflow.in", "Dispatch@123"))

    # Allowed Dispatcher endpoints
    assert client.get("/api/v1/dashboards/dispatcher", headers=h).status_code == 200
    assert client.get("/api/v1/shipments", headers=h).status_code == 200
    assert client.get("/api/v1/fleet/trips", headers=h).status_code == 200
    assert client.get("/api/v1/analytics/logistics-dashboard", headers=h).status_code == 200
    assert client.post(
        "/api/v1/routes/optimize",
        headers=h,
        json={"origin_city": "Chennai", "destination_city": "Bengaluru"},
    ).status_code == 200

    # Forbidden Admin / Fleet Manager / Driver endpoints
    assert client.get("/api/v1/dashboards/admin", headers=h).status_code == 403
    assert client.get("/api/v1/dashboards/fleet-manager", headers=h).status_code == 403
    assert client.get("/api/v1/dashboards/driver", headers=h).status_code == 403
    assert client.get("/api/v1/users", headers=h).status_code == 403
    assert client.get("/api/v1/maintenance", headers=h).status_code == 403
    assert client.get("/api/v1/analytics/fleet-dashboard", headers=h).status_code == 403
    assert client.get("/api/v1/analytics/admin-dashboard", headers=h).status_code == 403
    assert client.get("/api/v1/fleet/fuel-logs", headers=h).status_code == 403
    assert client.get("/api/v1/reports/preview/fleet_utilization", headers=h).status_code == 403
    assert client.get("/api/v1/tasks/worker-health", headers=h).status_code == 403
    assert client.post(
        "/api/v1/fleet/vehicles",
        headers=h,
        json={
            "registration_number": "TN-99-XX-0001",
            "vehicle_type": "Heavy Truck",
            "capacity_kg": 15000,
            "fuel_type": "Diesel",
        },
    ).status_code == 403
    assert client.patch("/api/v1/fleet/vehicles/1", headers=h, json={"current_status": "Idle"}).status_code == 403


def test_driver_rbac_and_strict_data_isolation(client):
    h = _headers(_login(client, "driver@fleetflow.in", "Driver@123"))

    # 1. Allowed Driver endpoints (only own data)
    drv_dash = client.get("/api/v1/dashboards/driver", headers=h)
    assert drv_dash.status_code == 200
    body = drv_dash.json()
    assert body["profile_linked"] is True
    my_driver_id = body["driver"]["id"]
    my_vehicle_id = body["assigned_vehicle"]["id"]
    my_shipment_ids = {s["id"] for s in body["my_shipments"]}
    assert my_driver_id == 1
    assert len(my_shipment_ids) >= 1

    # /drivers returns ONLY own profile
    drv_list = client.get("/api/v1/drivers", headers=h)
    assert drv_list.status_code == 200
    assert drv_list.json()["total"] == 1
    assert drv_list.json()["items"][0]["id"] == my_driver_id

    # /fleet/vehicles returns ONLY own assigned vehicle
    veh_list = client.get("/api/v1/fleet/vehicles", headers=h)
    assert veh_list.status_code == 200
    assert veh_list.json()["total"] == 1
    assert veh_list.json()["items"][0]["id"] == my_vehicle_id

    # /tracking/live returns ONLY own assigned vehicle
    live = client.get("/api/v1/tracking/live", headers=h)
    assert live.status_code == 200
    assert len(live.json()["vehicles"]) == 1
    assert live.json()["vehicles"][0]["vehicle_id"] == my_vehicle_id

    # /shipments returns ONLY own shipments
    ship_list = client.get("/api/v1/shipments", headers=h)
    assert ship_list.status_code == 200
    assert all(s["driver_id"] == my_driver_id for s in ship_list.json()["items"])

    # Own attendance works
    att_ok = client.post(
        f"/api/v1/drivers/{my_driver_id}/attendance",
        headers=h,
        json={"action": "CHECK_IN", "city": "Chennai"},
    )
    assert att_ok.status_code == 200

    # 2. Cannot access OTHER drivers' restricted info or shipments
    assert client.get("/api/v1/drivers/2/activity", headers=h).status_code == 403
    assert client.post(
        "/api/v1/drivers/2/attendance",
        headers=h,
        json={"action": "CHECK_OUT", "city": "Erode"},
    ).status_code == 403
    assert client.get("/api/v1/shipments/2", headers=h).status_code == 403
    assert client.patch(
        "/api/v1/shipments/2/status",
        headers=h,
        json={"status": "Delivered"},
    ).status_code == 403
    assert client.post(
        "/api/v1/fleet/fuel-logs",
        headers=h,
        json={"vehicle_id": 2, "liters": 50, "cost_inr": 4500, "odometer_km": 112500},
    ).status_code == 403

    # 3. Forbidden Admin / Fleet Manager / Dispatcher endpoints
    for path in (
        "/api/v1/dashboards/admin",
        "/api/v1/dashboards/fleet-manager",
        "/api/v1/dashboards/dispatcher",
        "/api/v1/users",
        "/api/v1/maintenance",
        "/api/v1/analytics/fleet-dashboard",
        "/api/v1/analytics/logistics-dashboard",
        "/api/v1/analytics/admin-dashboard",
        "/api/v1/intelligence/overview",
        "/api/v1/reports/preview/fleet_utilization",
        "/api/v1/routes/plans",
        "/api/v1/tasks/worker-health",
    ):
        r = client.get(path, headers=h)
        assert r.status_code == 403, f"Driver unexpectedly accessed {path} ({r.status_code})"

    # 4. Voice assistant for Driver does NOT leak other vehicles
    v_res = client.post(
        "/api/v1/voice-assistant/query",
        headers=h,
        json={"message": "What is the status of vehicle TN-33-AX-9014?"},
    )
    assert v_res.status_code == 200
    assert v_res.json()["intent"] == "vehicle_not_found"
