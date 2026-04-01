"""Loom backend API tests - products, services, orders, bookings"""
import pytest
import requests
import os

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')

@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

# --- Products ---
class TestProducts:
    def test_get_all_products(self, client):
        r = client.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0
        p = data[0]
        assert 'id' in p and 'name' in p and 'price' in p and 'category' in p
        print(f"PASS: Got {len(data)} products")

    def test_get_products_by_category(self, client):
        r = client.get(f"{BASE_URL}/api/products?category=fruits-veggies")
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        assert all(p['category'] == 'fruits-veggies' for p in data)
        print(f"PASS: Got {len(data)} fruits-veggies products")

    def test_get_product_by_id(self, client):
        products = client.get(f"{BASE_URL}/api/products").json()
        pid = products[0]['id']
        r = client.get(f"{BASE_URL}/api/products/{pid}")
        assert r.status_code == 200
        assert r.json()['id'] == pid
        print(f"PASS: Got product by id {pid}")

    def test_invalid_product_id(self, client):
        r = client.get(f"{BASE_URL}/api/products/invalid_id_xxx")
        assert r.status_code in [400, 404]
        print(f"PASS: Invalid product id returns {r.status_code}")

# --- Services ---
class TestServices:
    def test_get_all_services(self, client):
        r = client.get(f"{BASE_URL}/api/services")
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        s = data[0]
        assert 'id' in s and 'name' in s and 'price' in s and 'category' in s
        print(f"PASS: Got {len(data)} services")

    def test_get_services_by_category(self, client):
        r = client.get(f"{BASE_URL}/api/services?category=electrician")
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        assert all(s['category'] == 'electrician' for s in data)
        print(f"PASS: Got {len(data)} electrician services")

    def test_get_service_by_id(self, client):
        services = client.get(f"{BASE_URL}/api/services").json()
        sid = services[0]['id']
        r = client.get(f"{BASE_URL}/api/services/{sid}")
        assert r.status_code == 200
        assert r.json()['id'] == sid
        print(f"PASS: Got service by id {sid}")

# --- Orders ---
class TestOrders:
    created_order_id = None

    def test_create_order(self, client):
        products = client.get(f"{BASE_URL}/api/products").json()
        p = products[0]
        payload = {
            "user_name": "TEST_User",
            "user_phone": "9999999999",
            "address": "TEST_123 Test Street",
            "items": [{"id": p['id'], "name": p['name'], "price": p['price'], "emoji": p['emoji'], "quantity": 2}],
            "total": p['price'] * 2 + 29,
            "payment_method": "cod"
        }
        r = client.post(f"{BASE_URL}/api/orders", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert 'id' in data
        assert data['status'] == 'pending'
        assert data['user_name'] == 'TEST_User'
        TestOrders.created_order_id = data['id']
        print(f"PASS: Created order {data['id']}")

    def test_get_order(self, client):
        if not TestOrders.created_order_id:
            pytest.skip("No order created")
        r = client.get(f"{BASE_URL}/api/orders/{TestOrders.created_order_id}")
        assert r.status_code == 200
        assert r.json()['id'] == TestOrders.created_order_id
        print(f"PASS: Got order {TestOrders.created_order_id}")

    def test_update_order_status(self, client):
        if not TestOrders.created_order_id:
            pytest.skip("No order created")
        r = client.patch(f"{BASE_URL}/api/orders/{TestOrders.created_order_id}/status", json={"status": "confirmed"})
        assert r.status_code == 200
        assert r.json()['status'] == 'confirmed'
        print(f"PASS: Updated order status to confirmed")

    def test_invalid_status(self, client):
        if not TestOrders.created_order_id:
            pytest.skip("No order created")
        r = client.patch(f"{BASE_URL}/api/orders/{TestOrders.created_order_id}/status", json={"status": "invalid_status"})
        assert r.status_code == 400
        print(f"PASS: Invalid status returns 400")

# --- Bookings ---
class TestBookings:
    created_booking_id = None

    def test_create_booking(self, client):
        services = client.get(f"{BASE_URL}/api/services").json()
        s = services[0]
        payload = {
            "user_name": "TEST_Booking_User",
            "user_phone": "8888888888",
            "address": "TEST_456 Test Lane",
            "service_id": s['id'],
            "service_name": s['name'],
            "service_emoji": s['emoji'],
            "category": s['category'],
            "price": s['price'],
            "time_slot": "10:00 AM - 12:00 PM",
            "date": "2026-02-01"
        }
        r = client.post(f"{BASE_URL}/api/bookings", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert 'id' in data
        assert data['status'] == 'pending'
        TestBookings.created_booking_id = data['id']
        print(f"PASS: Created booking {data['id']}")

    def test_get_booking(self, client):
        if not TestBookings.created_booking_id:
            pytest.skip("No booking created")
        r = client.get(f"{BASE_URL}/api/bookings/{TestBookings.created_booking_id}")
        assert r.status_code == 200
        assert r.json()['id'] == TestBookings.created_booking_id
        print(f"PASS: Got booking {TestBookings.created_booking_id}")

    def test_update_booking_status(self, client):
        if not TestBookings.created_booking_id:
            pytest.skip("No booking created")
        r = client.patch(f"{BASE_URL}/api/bookings/{TestBookings.created_booking_id}/status", json={"status": "confirmed"})
        assert r.status_code == 200
        assert r.json()['status'] == 'confirmed'
        print(f"PASS: Updated booking status to confirmed")
