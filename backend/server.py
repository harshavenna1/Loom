from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, BeforeValidator, ConfigDict
from bson import ObjectId
from typing import Annotated, Optional, List
import os
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv
import logging

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

def validate_object_id(v):
    if isinstance(v, ObjectId):
        return str(v)
    if isinstance(v, str) and ObjectId.is_valid(v):
        return str(ObjectId(v))
    return str(v)

PyObjectId = Annotated[str, BeforeValidator(validate_object_id)]

class BaseDocument(BaseModel):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    model_config = ConfigDict(populate_by_name=True)

    @classmethod
    def from_mongo(cls, data: dict):
        if data is None:
            return None
        data = {**data}
        if "_id" in data:
            data["_id"] = str(data["_id"])
        return cls(**data)

    def to_mongo(self) -> dict:
        return self.model_dump(by_alias=False, exclude={"id"}, exclude_none=True)

class Product(BaseDocument):
    name: str
    category: str
    price: float
    unit: str
    stock: int
    emoji: str
    description: str

class Service(BaseDocument):
    name: str
    category: str
    price: float
    duration: str
    emoji: str
    description: str
    rating: float

class OrderItem(BaseModel):
    id: str
    name: str
    price: float
    emoji: str
    quantity: int

class Order(BaseDocument):
    user_name: str
    user_phone: str
    address: str
    items: List[OrderItem]
    total: float
    payment_method: str
    status: str = "pending"
    delivery_partner_id: Optional[str] = None
    delivery_partner_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Booking(BaseDocument):
    user_name: str
    user_phone: str
    address: str
    service_id: str
    service_name: str
    service_emoji: str
    category: str
    price: float
    time_slot: str
    date: str
    status: str = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CreateOrderRequest(BaseModel):
    user_name: str
    user_phone: str
    address: str
    items: List[OrderItem]
    total: float
    payment_method: str

class CreateBookingRequest(BaseModel):
    user_name: str
    user_phone: str
    address: str
    service_id: str
    service_name: str
    service_emoji: str
    category: str
    price: float
    time_slot: str
    date: str

class StatusUpdate(BaseModel):
    status: str

class AcceptOrderRequest(BaseModel):
    partner_id: str
    partner_name: str

@api_router.get("/orders")
async def list_orders(
    status: Optional[str] = None,
    partner_id: Optional[str] = None,
    no_partner: bool = False,
    limit: int = 50
):
    query: dict = {}
    if status:
        statuses = [s.strip() for s in status.split(",")]
        query["status"] = {"$in": statuses}
    if no_partner:
        query["$or"] = [{"delivery_partner_id": {"$exists": False}}, {"delivery_partner_id": None}]
    elif partner_id:
        query["delivery_partner_id"] = partner_id
    docs = await db.orders.find(query).sort("created_at", -1).limit(limit).to_list(limit)
    return [Order.from_mongo(doc).model_dump() for doc in docs]

@api_router.get("/products")
async def get_products(category: Optional[str] = None, limit: int = 20):
    query = {} if not category else {"category": category}
    docs = await db.products.find(query).limit(limit).to_list(limit)
    return [Product.from_mongo(doc).model_dump() for doc in docs]

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    try:
        doc = await db.products.find_one({"_id": ObjectId(product_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid product ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Product not found")
    return Product.from_mongo(doc).model_dump()

@api_router.get("/services")
async def get_services(category: Optional[str] = None, limit: int = 20):
    query = {} if not category else {"category": category}
    docs = await db.services.find(query).limit(limit).to_list(limit)
    return [Service.from_mongo(doc).model_dump() for doc in docs]

@api_router.get("/services/{service_id}")
async def get_service(service_id: str):
    try:
        doc = await db.services.find_one({"_id": ObjectId(service_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid service ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Service not found")
    return Service.from_mongo(doc).model_dump()

@api_router.post("/orders")
async def create_order(req: CreateOrderRequest):
    order = Order(**req.model_dump())
    result = await db.orders.insert_one(order.to_mongo())
    doc = await db.orders.find_one({"_id": result.inserted_id})
    return Order.from_mongo(doc).model_dump()

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str):
    try:
        doc = await db.orders.find_one({"_id": ObjectId(order_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid order ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Order not found")
    return Order.from_mongo(doc).model_dump()

@api_router.patch("/orders/{order_id}/status")
async def update_order_status(order_id: str, body: StatusUpdate):
    VALID = ["pending", "confirmed", "preparing", "assigned", "out_for_delivery", "delivered"]
    if body.status not in VALID:
        raise HTTPException(status_code=400, detail="Invalid status")
    try:
        await db.orders.update_one({"_id": ObjectId(order_id)}, {"$set": {"status": body.status}})
        doc = await db.orders.find_one({"_id": ObjectId(order_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid order ID")
    return Order.from_mongo(doc).model_dump()

@api_router.patch("/orders/{order_id}/accept")
async def accept_order(order_id: str, body: AcceptOrderRequest):
    try:
        doc = await db.orders.find_one({"_id": ObjectId(order_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid order ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Order not found")
    if doc.get("delivery_partner_id"):
        raise HTTPException(status_code=409, detail="Order already accepted by another partner")
    if doc.get("status") not in ["pending", "confirmed", "preparing"]:
        raise HTTPException(status_code=400, detail="Order not available for acceptance")
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": "assigned", "delivery_partner_id": body.partner_id, "delivery_partner_name": body.partner_name}}
    )
    doc = await db.orders.find_one({"_id": ObjectId(order_id)})
    return Order.from_mongo(doc).model_dump()

@api_router.get("/partner/stats/{partner_id}")
async def get_partner_stats(partner_id: str):
    total = await db.orders.count_documents({"delivery_partner_id": partner_id, "status": "delivered"})
    active = await db.orders.count_documents({"delivery_partner_id": partner_id, "status": {"$in": ["assigned", "out_for_delivery"]}})
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_count = await db.orders.count_documents({"delivery_partner_id": partner_id, "status": "delivered", "created_at": {"$gte": today_start}})
    return {
        "total_deliveries": total,
        "total_earnings": total * 50.0,
        "active_orders": active,
        "today_deliveries": today_count,
        "today_earnings": today_count * 50.0,
        "earnings_per_delivery": 50.0,
    }


@api_router.post("/bookings")
async def create_booking(req: CreateBookingRequest):
    booking = Booking(**req.model_dump())
    result = await db.bookings.insert_one(booking.to_mongo())
    doc = await db.bookings.find_one({"_id": result.inserted_id})
    return Booking.from_mongo(doc).model_dump()

@api_router.get("/bookings/{booking_id}")
async def get_booking(booking_id: str):
    try:
        doc = await db.bookings.find_one({"_id": ObjectId(booking_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid booking ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Booking not found")
    return Booking.from_mongo(doc).model_dump()

@api_router.patch("/bookings/{booking_id}/status")
async def update_booking_status(booking_id: str, body: StatusUpdate):
    VALID = ["pending", "confirmed", "en_route", "in_progress", "completed"]
    if body.status not in VALID:
        raise HTTPException(status_code=400, detail="Invalid status")
    try:
        await db.bookings.update_one({"_id": ObjectId(booking_id)}, {"$set": {"status": body.status}})
        doc = await db.bookings.find_one({"_id": ObjectId(booking_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid booking ID")
    return Booking.from_mongo(doc).model_dump()

app.include_router(api_router)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

PRODUCTS = [
    {"name": "Fresh Tomatoes", "category": "fruits-veggies", "price": 30, "unit": "500g", "stock": 100, "emoji": "🍅", "description": "Farm-fresh tomatoes, perfect for cooking and salads"},
    {"name": "Red Onions", "category": "fruits-veggies", "price": 25, "unit": "500g", "stock": 150, "emoji": "🧅", "description": "Crisp red onions, an essential kitchen staple"},
    {"name": "Bananas", "category": "fruits-veggies", "price": 40, "unit": "6 pcs", "stock": 80, "emoji": "🍌", "description": "Sweet ripe bananas, rich in potassium and energy"},
    {"name": "Red Apples", "category": "fruits-veggies", "price": 90, "unit": "4 pcs", "stock": 60, "emoji": "🍎", "description": "Crispy red apples, rich in fibre and vitamins"},
    {"name": "Baby Spinach", "category": "fruits-veggies", "price": 20, "unit": "250g", "stock": 70, "emoji": "🥬", "description": "Tender baby spinach leaves, washed and ready to use"},
    {"name": "Potatoes", "category": "fruits-veggies", "price": 35, "unit": "1kg", "stock": 120, "emoji": "🥔", "description": "Freshly harvested farm potatoes"},
    {"name": "Carrots", "category": "fruits-veggies", "price": 30, "unit": "500g", "stock": 90, "emoji": "🥕", "description": "Crunchy sweet carrots, great for cooking and snacking"},
    {"name": "Green Capsicum", "category": "fruits-veggies", "price": 40, "unit": "250g", "stock": 70, "emoji": "🫑", "description": "Fresh green bell peppers, perfect for stir-fry"},
    {"name": "Full Cream Milk", "category": "dairy-eggs", "price": 52, "unit": "1L", "stock": 200, "emoji": "🥛", "description": "Rich full cream fresh milk, delivered daily"},
    {"name": "Farm Eggs", "category": "dairy-eggs", "price": 72, "unit": "12 pcs", "stock": 150, "emoji": "🥚", "description": "Fresh farm-laid eggs, high in protein"},
    {"name": "Butter", "category": "dairy-eggs", "price": 55, "unit": "100g", "stock": 100, "emoji": "🧈", "description": "Creamy salted butter, perfect for cooking and spreading"},
    {"name": "Natural Curd", "category": "dairy-eggs", "price": 40, "unit": "400g", "stock": 90, "emoji": "🥣", "description": "Thick natural set curd, made from fresh milk"},
    {"name": "Fresh Paneer", "category": "dairy-eggs", "price": 80, "unit": "200g", "stock": 60, "emoji": "🧀", "description": "Soft fresh paneer, made from whole milk"},
    {"name": "Lays Classic", "category": "snacks", "price": 20, "unit": "52g", "stock": 200, "emoji": "🥔", "description": "Classic salted potato chips, crispy and delicious"},
    {"name": "Kurkure Masala", "category": "snacks", "price": 20, "unit": "70g", "stock": 180, "emoji": "🌽", "description": "Spicy masala puffed snack, a popular favourite"},
    {"name": "Maggi Noodles", "category": "snacks", "price": 14, "unit": "70g", "stock": 300, "emoji": "🍜", "description": "Quick 2-minute masala noodles"},
    {"name": "Oreo Cookies", "category": "snacks", "price": 20, "unit": "120g", "stock": 150, "emoji": "🍪", "description": "Classic cream-filled sandwich cookies"},
    {"name": "Tea Biscuits", "category": "snacks", "price": 15, "unit": "100g", "stock": 200, "emoji": "🍘", "description": "Crispy light biscuits, perfect with tea"},
    {"name": "Mineral Water", "category": "beverages", "price": 20, "unit": "1L", "stock": 300, "emoji": "💧", "description": "Pure mineral water, naturally filtered"},
    {"name": "Coca-Cola", "category": "beverages", "price": 40, "unit": "750ml", "stock": 150, "emoji": "🥤", "description": "Refreshing fizzy cola drink"},
    {"name": "Orange Juice", "category": "beverages", "price": 55, "unit": "1L", "stock": 100, "emoji": "🍊", "description": "100% real fruit juice, no added sugar"},
    {"name": "Instant Coffee", "category": "beverages", "price": 80, "unit": "100g", "stock": 70, "emoji": "☕", "description": "Rich aromatic instant coffee granules"},
    {"name": "Green Tea", "category": "beverages", "price": 99, "unit": "25 bags", "stock": 80, "emoji": "🍵", "description": "Premium green tea, rich in antioxidants"},
    {"name": "Sandwich Bread", "category": "bakery", "price": 35, "unit": "400g", "stock": 100, "emoji": "🍞", "description": "Soft multigrain sandwich bread loaf"},
    {"name": "Pav Buns", "category": "bakery", "price": 30, "unit": "6 pcs", "stock": 80, "emoji": "🥖", "description": "Soft dinner pav buns, freshly baked"},
    {"name": "Rusk", "category": "bakery", "price": 40, "unit": "200g", "stock": 90, "emoji": "🥐", "description": "Crispy toasted rusk, great for dunking"},
    {"name": "Dishwash Bar", "category": "cleaning", "price": 25, "unit": "200g", "stock": 200, "emoji": "🧼", "description": "Powerful grease-cutting dishwash bar"},
    {"name": "Floor Cleaner", "category": "cleaning", "price": 95, "unit": "500ml", "stock": 100, "emoji": "🧹", "description": "Disinfectant floor cleaner, kills 99.9% germs"},
    {"name": "Glass Cleaner", "category": "cleaning", "price": 75, "unit": "500ml", "stock": 90, "emoji": "🪟", "description": "Streak-free glass and surface cleaner"},
    {"name": "Laundry Detergent", "category": "cleaning", "price": 85, "unit": "500g", "stock": 120, "emoji": "🫧", "description": "Powerful laundry detergent powder"},
]

SERVICES = [
    {"name": "Wiring & Repair", "category": "electrician", "price": 299, "duration": "1-2 hrs", "emoji": "⚡", "description": "Complete electrical wiring inspection and repair by a certified electrician. Covers short circuits, wire replacement, and safety checks.", "rating": 4.8},
    {"name": "Fan Installation", "category": "electrician", "price": 199, "duration": "30 min", "emoji": "💨", "description": "Professional ceiling fan installation with balancing and speed-control configuration.", "rating": 4.7},
    {"name": "Switch Board Repair", "category": "electrician", "price": 149, "duration": "30 min", "emoji": "🔌", "description": "Faulty switch, socket, and switchboard repair and replacement.", "rating": 4.6},
    {"name": "Light Fixture Setup", "category": "electrician", "price": 249, "duration": "1 hr", "emoji": "💡", "description": "Install and configure light fixtures, LED panels, and decorative lighting.", "rating": 4.5},
    {"name": "Pipe Leak Fix", "category": "plumber", "price": 249, "duration": "1-2 hrs", "emoji": "🔧", "description": "Expert detection and repair of all types of pipe leaks, including hidden leaks.", "rating": 4.7},
    {"name": "Tap Replacement", "category": "plumber", "price": 199, "duration": "1 hr", "emoji": "🚿", "description": "Worn or dripping tap replacement and new tap installation.", "rating": 4.8},
    {"name": "Drain Unclogging", "category": "plumber", "price": 299, "duration": "1-2 hrs", "emoji": "🪣", "description": "Professionally clear blocked drains, pipes, and sewage lines.", "rating": 4.6},
    {"name": "Geyser Installation", "category": "plumber", "price": 399, "duration": "1-2 hrs", "emoji": "🌡️", "description": "Safe geyser and water heater installation with pressure testing.", "rating": 4.9},
    {"name": "Home Deep Clean", "category": "cleaning", "price": 799, "duration": "3-4 hrs", "emoji": "🧹", "description": "Complete home deep cleaning including floors, walls, kitchen, and bathrooms. Trained and verified professionals.", "rating": 4.8},
    {"name": "Kitchen Cleaning", "category": "cleaning", "price": 399, "duration": "1-2 hrs", "emoji": "🍳", "description": "Thorough kitchen deep cleaning — stove, chimney, tiles, and countertops.", "rating": 4.7},
    {"name": "Bathroom Cleaning", "category": "cleaning", "price": 299, "duration": "1 hr", "emoji": "🛁", "description": "Deep scrubbing, descaling, and disinfection of your bathroom.", "rating": 4.6},
    {"name": "Sofa Shampooing", "category": "cleaning", "price": 499, "duration": "2-3 hrs", "emoji": "🛋️", "description": "Professional sofa and upholstery shampooing to remove stains and odour.", "rating": 4.9},
    {"name": "AC Service & Clean", "category": "ac-repair", "price": 499, "duration": "2-3 hrs", "emoji": "❄️", "description": "Complete AC servicing with filter cleaning, coil wash, and performance check.", "rating": 4.8},
    {"name": "Gas Refilling", "category": "ac-repair", "price": 1299, "duration": "1-2 hrs", "emoji": "🌡️", "description": "AC refrigerant gas refilling with leak check and pressure test.", "rating": 4.7},
    {"name": "AC Installation", "category": "ac-repair", "price": 799, "duration": "2-3 hrs", "emoji": "🔧", "description": "Professional AC unit installation with copper piping and electrical work.", "rating": 4.9},
    {"name": "Room Painting", "category": "painting", "price": 1999, "duration": "1 day", "emoji": "🎨", "description": "Single room interior painting with premium paint (up to 120 sqft). Includes wall preparation and 2 coats.", "rating": 4.7},
    {"name": "Full Home Paint", "category": "painting", "price": 4999, "duration": "3-4 days", "emoji": "🏠", "description": "Complete home interior painting (up to 600 sqft) with premium quality paint.", "rating": 4.8},
    {"name": "Door Repair", "category": "carpentry", "price": 249, "duration": "1-2 hrs", "emoji": "🚪", "description": "Wooden door alignment, hinge replacement, and lock fixing.", "rating": 4.6},
    {"name": "Furniture Assembly", "category": "carpentry", "price": 299, "duration": "1-3 hrs", "emoji": "🪑", "description": "Flat-pack furniture assembly and installation for all brands.", "rating": 4.7},
    {"name": "Window Repair", "category": "carpentry", "price": 199, "duration": "1 hr", "emoji": "🪟", "description": "Window frame alignment, latch repair, and glass replacement.", "rating": 4.5},
]

@app.on_event("startup")
async def seed_data():
    try:
        if await db.products.count_documents({}) == 0:
            await db.products.insert_many(PRODUCTS)
            logger.info(f"Seeded {len(PRODUCTS)} products")
        if await db.services.count_documents({}) == 0:
            await db.services.insert_many(SERVICES)
            logger.info(f"Seeded {len(SERVICES)} services")
    except Exception as e:
        logger.error(f"Seed error: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
