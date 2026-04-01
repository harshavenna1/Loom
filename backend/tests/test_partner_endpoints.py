"""Partner-related API tests - orders (no_partner), accept, stats, bookings"""
import pytest
import requests
import os

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')

@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

@pytest.fixture
def test_order(client):
    """Create a test order and yield its ID, then clean up"""
    products = client.get(f"{BASE_URL}/api/products").json()
    pid = products[0]['id']
    payload = {
        "user_name": "TEST_PartnerUser",
        "user_phone": "9988776655",
        "address": "123 Partner Test Street, Mumbai",
        "items": [{"id": pid, "name": products[0]['name'], "price": products[0]['price'], "emoji": products[0]['emoji'], "quantity": 1}],
        "total": products[0]['price'],
        "payment_method": "cod"
    }
    r = client.post(f"{BASE_URL}/api/orders", json=payload)
    assert r.status_code == 200
    order = r.json()
    yield order
    # no delete endpoint, so we just let it persist


# --- GET /api/orders?no_partner=true&status=pending ---
class TestNoPartnerOrders:
    def test_get_unassigned_orders(self, client, test_order):
        r = client.get(f"{BASE_URL}/api/orders?no_partner=true&status=pending")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        # All returned orders must NOT have delivery_partner_id
        for order in data:
            assert order.get('delivery_partner_id') is None, f"Order {order['id']} has partner_id"
        print(f"PASS: Got {len(data)} unassigned pending orders")

    def test_newly_created_order_appears_in_unassigned(self, client, test_order):
        r = client.get(f"{BASE_URL}/api/orders?no_partner=true&status=pending")
        data = r.json()
        ids = [o['id'] for o in data]
        assert test_order['id'] in ids, "Newly created order not in unassigned list"
        print(f"PASS: New order {test_order['id']} appears in unassigned list")


# --- PATCH /api/orders/{id}/accept ---
class TestAcceptOrder:
    def test_partner_accept_order(self, client, test_order):
        order_id = test_order['id']
        payload = {"partner_id": "TEST_PARTNER_001", "partner_name": "TEST_Ravi Kumar"}
        r = client.patch(f"{BASE_URL}/api/orders/{order_id}/accept", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert data['status'] == 'assigned', f"Expected 'assigned', got '{data['status']}'"
        assert data['delivery_partner_id'] == 'TEST_PARTNER_001'
        assert data['delivery_partner_name'] == 'TEST_Ravi Kumar'
        print(f"PASS: Order {order_id} accepted, status=assigned")

    def test_double_accept_returns_409(self, client, test_order):
        order_id = test_order['id']
        # First accept
        client.patch(f"{BASE_URL}/api/orders/{order_id}/accept", json={"partner_id": "PARTNER_A", "partner_name": "Partner A"})
        # Second accept - should conflict
        r = client.patch(f"{BASE_URL}/api/orders/{order_id}/accept", json={"partner_id": "PARTNER_B", "partner_name": "Partner B"})
        assert r.status_code == 409, f"Expected 409, got {r.status_code}"
        print(f"PASS: Double accept returns 409 conflict")

    def test_accept_invalid_order_returns_404(self, client):
        r = client.patch(f"{BASE_URL}/api/orders/000000000000000000000000/accept", json={"partner_id": "P1", "partner_name": "Test"})
        assert r.status_code == 404
        print(f"PASS: Accept invalid order returns 404")

    def test_accepted_order_not_in_unassigned(self, client, test_order):
        order_id = test_order['id']
        client.patch(f"{BASE_URL}/api/orders/{order_id}/accept", json={"partner_id": "TEST_PARTNER_999", "partner_name": "TEST_Partner"})
        r = client.get(f"{BASE_URL}/api/orders?no_partner=true&status=pending")
        data = r.json()
        ids = [o['id'] for o in data]
        assert order_id not in ids, "Accepted order still appears in unassigned list"
        print(f"PASS: Accepted order removed from unassigned list")


# --- GET /api/partner/stats/{partner_id} ---
class TestPartnerStats:
    def test_stats_returns_correct_fields(self, client):
        r = client.get(f"{BASE_URL}/api/partner/stats/TEST_PARTNER_NO_EXIST")
        assert r.status_code == 200
        data = r.json()
        assert 'today_deliveries' in data
        assert 'total_deliveries' in data
        assert 'active_orders' in data
        assert 'today_earnings' in data
        assert 'total_earnings' in data
        assert 'earnings_per_delivery' in data
        print(f"PASS: Stats returned: {data}")

    def test_stats_zero_for_new_partner(self, client):
        r = client.get(f"{BASE_URL}/api/partner/stats/BRAND_NEW_PARTNER_XYZ")
        data = r.json()
        assert data['total_deliveries'] == 0
        assert data['active_orders'] == 0
        print("PASS: New partner stats all zero")

    def test_stats_counts_active_orders(self, client, test_order):
        # Accept order to make it active
        order_id = test_order['id']
        client.patch(f"{BASE_URL}/api/orders/{order_id}/accept", json={"partner_id": "STATS_TEST_PARTNER", "partner_name": "Stats Partner"})
        r = client.get(f"{BASE_URL}/api/partner/stats/STATS_TEST_PARTNER")
        data = r.json()
        assert data['active_orders'] >= 1
        print(f"PASS: Active orders counted: {data['active_orders']}")


# --- POST /api/bookings ---
class TestCreateBooking:
    def test_create_booking(self, client):
        services = client.get(f"{BASE_URL}/api/services").json()
        sid = services[0]['id']
        payload = {
            "user_name": "TEST_BookUser",
            "user_phone": "9876543210",
            "address": "456 Test Lane, Bangalore",
            "service_id": sid,
            "service_name": services[0]['name'],
            "service_emoji": services[0]['emoji'],
            "category": services[0]['category'],
            "price": services[0]['price'],
            "time_slot": "10:00 AM - 12:00 PM",
            "date": "Today"
        }
        r = client.post(f"{BASE_URL}/api/bookings", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert data['user_name'] == 'TEST_BookUser'
        assert data['status'] == 'pending'
        assert 'id' in data
        print(f"PASS: Booking created id={data['id']}")

    def test_get_booking_by_id(self, client):
        services = client.get(f"{BASE_URL}/api/services").json()
        sid = services[0]['id']
        payload = {
            "user_name": "TEST_BookUser2",
            "user_phone": "9871234560",
            "address": "789 Test Road",
            "service_id": sid,
            "service_name": services[0]['name'],
            "service_emoji": services[0]['emoji'],
            "category": services[0]['category'],
            "price": services[0]['price'],
            "time_slot": "2:00 PM - 4:00 PM",
            "date": "Tomorrow"
        }
        create_r = client.post(f"{BASE_URL}/api/bookings", json=payload)
        booking_id = create_r.json()['id']
        r = client.get(f"{BASE_URL}/api/bookings/{booking_id}")
        assert r.status_code == 200
        assert r.json()['id'] == booking_id
        print(f"PASS: Booking retrieved by id {booking_id}")
