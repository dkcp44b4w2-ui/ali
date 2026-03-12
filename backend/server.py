from fastapi import FastAPI, APIRouter, HTTPException, status, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, date, timedelta
import bcrypt
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    password_hash: str
    role: str
    access_code: str
    hourly_rate: Optional[float] = None
    salary_type: Optional[str] = None
    salary_config: Optional[dict] = None

class UserCreate(BaseModel):
    name: str
    email: str
    access_code: str
    role: str = "agent"
    hourly_rate: Optional[float] = None
    salary_type: Optional[str] = None
    salary_config: Optional[dict] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    access_code: Optional[str] = None
    hourly_rate: Optional[float] = None
    salary_type: Optional[str] = None
    salary_config: Optional[dict] = None

class LoginRequest(BaseModel):
    access_code: str

class LoginResponse(BaseModel):
    user_id: str
    name: str
    role: str
    email: str

class Timesheet(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    date: str
    arrival_time: str = "07:00"
    departure_time: str
    pause_duration: int = 0
    machine_ref: str
    status: str = "present"
    hours_worked: float = 0.0
    is_saturday: bool = False
    punches: Optional[List[dict]] = []

class TimesheetCreate(BaseModel):
    user_id: str
    user_name: str
    date: str
    arrival_time: str = "07:00"
    departure_time: str
    pause_duration: int = 0
    machine_ref: str = ""
    status: str = "present"
    punches: Optional[List[dict]] = []

class TimesheetUpdate(BaseModel):
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    pause_duration: Optional[int] = None
    machine_ref: Optional[str] = None
    status: Optional[str] = None
    punches: Optional[List[dict]] = None

class Machine(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ref: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MachineCreate(BaseModel):
    ref: str

class ContactFormRequest(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str
    phone: Optional[str] = None

class ContactFormResponse(BaseModel):
    success: bool
    message: str

def calculate_hours(arrival: str, departure: str, pause: int) -> float:
    try:
        arr_h, arr_m = map(int, arrival.split(':'))
        dep_h, dep_m = map(int, departure.split(':'))
        total_minutes = (dep_h * 60 + dep_m) - (arr_h * 60 + arr_m) - pause
        return round(total_minutes / 60, 2)
    except:
        return 0.0

def is_saturday(date_str: str) -> bool:
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        return dt.weekday() == 5
    except:
        return False

def calculate_salary(user: dict, timesheets: list) -> dict:
    """Calculate salary for a user based on their configuration and timesheets"""
    salary_config = user.get("salary_config", {})
    salary_type = user.get("salary_type", "smic_simple")
    
    # Group timesheets by week and month
    from collections import defaultdict
    from datetime import datetime, timedelta
    
    weekly_hours = defaultdict(float)
    monthly_hours = defaultdict(float)
    total_hours = 0
    saturday_hours = 0
    days_worked = 0
    
    for ts in timesheets:
        if ts["status"] != "present":
            continue
            
        days_worked += 1
        hours = ts["hours_worked"]
        total_hours += hours
        
        # Get date info
        date = datetime.strptime(ts["date"], "%Y-%m-%d")
        year_week = date.strftime("%Y-W%U")  # Year-Week format
        year_month = date.strftime("%Y-%m")
        
        weekly_hours[year_week] += hours
        monthly_hours[year_month] += hours
        
        if ts.get("is_saturday", False):
            saturday_hours += hours
    
    # Calculate based on salary type
    smic_hourly = salary_config.get("smic_hourly", 12.02)
    smic_monthly_hours = salary_config.get("smic_monthly_hours", 151.67)
    
    gross_salary = 0
    breakdown = {}
    
    if salary_type == "smic_plus":  # Omar
        # Base SMIC
        base_salary = smic_hourly * smic_monthly_hours
        
        # Calculate overtime (>35h per week)
        overtime_hours = 0
        overtime_threshold = salary_config.get("overtime_threshold", 35)
        
        for week, week_hours in weekly_hours.items():
            if week_hours > overtime_threshold:
                overtime_hours += (week_hours - overtime_threshold)
        
        overtime_rate = salary_config.get("overtime_rate", 1.25)
        overtime_pay = overtime_hours * smic_hourly * overtime_rate
        
        # Saturday bonus (always 50%)
        saturday_rate = salary_config.get("saturday_rate", 1.5)
        saturday_bonus = saturday_hours * smic_hourly * (saturday_rate - 1)  # Bonus only
        
        # Allowances
        meal_allowance = salary_config.get("meal_allowance", 7) * days_worked
        transport_allowance = salary_config.get("daily_transport", 15) * days_worked
        
        gross_salary = base_salary + overtime_pay + saturday_bonus + meal_allowance + transport_allowance
        
        # Net deduction
        net_deduction_rate = salary_config.get("net_deduction_rate", 0.21)
        net_salary = gross_salary * (1 - net_deduction_rate)
        
        breakdown = {
            "base_salary": round(base_salary, 2),
            "overtime_hours": round(overtime_hours, 2),
            "overtime_pay": round(overtime_pay, 2),
            "saturday_hours": round(saturday_hours, 2),
            "saturday_bonus": round(saturday_bonus, 2),
            "meal_allowance": round(meal_allowance, 2),
            "transport_allowance": round(transport_allowance, 2),
            "gross_salary": round(gross_salary, 2),
            "deduction_rate": f"{int(net_deduction_rate * 100)}%",
            "deduction_amount": round(gross_salary * net_deduction_rate, 2),
            "net_salary": round(net_salary, 2)
        }
        
    elif salary_type == "smic_conditional":  # Amine
        # Base SMIC with monthly deduction
        base_salary = smic_hourly * smic_monthly_hours
        monthly_deduction = salary_config.get("monthly_deduction", 270)
        
        # Get total hours for current month
        current_month = datetime.now().strftime("%Y-%m")
        current_month_hours = monthly_hours.get(current_month, 0)
        
        # Calculate overtime if > 151.67h
        overtime_threshold = salary_config.get("overtime_threshold", 151.67)
        overtime_hours = max(0, current_month_hours - overtime_threshold)
        overtime_rate = salary_config.get("overtime_rate", 10)
        overtime_pay = overtime_hours * overtime_rate
        
        # Net deduction on SMIC portion
        net_deduction_rate = salary_config.get("net_deduction_rate", 0.21)
        smic_net = (base_salary - monthly_deduction) * (1 - net_deduction_rate)
        
        gross_salary = base_salary - monthly_deduction + overtime_pay
        net_salary = smic_net + overtime_pay  # Overtime not subject to deduction
        
        breakdown = {
            "base_smic": round(base_salary, 2),
            "monthly_deduction": round(monthly_deduction, 2),
            "adjusted_base": round(base_salary - monthly_deduction, 2),
            "overtime_hours": round(overtime_hours, 2),
            "overtime_pay": round(overtime_pay, 2),
            "gross_salary": round(gross_salary, 2),
            "deduction_rate": f"{int(net_deduction_rate * 100)}%",
            "deduction_amount": round((base_salary - monthly_deduction) * net_deduction_rate, 2),
            "net_salary": round(net_salary, 2)
        }
        
    elif salary_type == "hourly":  # Abdelillah
        hourly_rate = salary_config.get("hourly_rate", 9)
        daily_deduction = salary_config.get("daily_deduction", 15)
        
        gross_from_hours = total_hours * hourly_rate
        total_deduction = daily_deduction * days_worked
        
        gross_salary = gross_from_hours - total_deduction
        net_salary = gross_salary  # No percentage deduction for hourly
        
        breakdown = {
            "total_hours": round(total_hours, 2),
            "hourly_rate": hourly_rate,
            "gross_from_hours": round(gross_from_hours, 2),
            "days_worked": days_worked,
            "daily_deduction": daily_deduction,
            "total_deduction": round(total_deduction, 2),
            "gross_salary": round(gross_salary, 2),
            "net_salary": round(net_salary, 2)
        }
        
    else:  # smic_simple (Ali or default)
        base_salary = smic_hourly * smic_monthly_hours
        gross_salary = base_salary
        net_salary = base_salary
        
        breakdown = {
            "base_salary": round(base_salary, 2),
            "gross_salary": round(gross_salary, 2),
            "net_salary": round(net_salary, 2)
        }
    
    return {
        "user_id": user["id"],
        "user_name": user["name"],
        "salary_type": salary_type,
        "total_hours": round(total_hours, 2),
        "days_worked": days_worked,
        "breakdown": breakdown
    }

async def send_contact_email(name: str, email: str, subject: str, message: str, phone: Optional[str]):
    try:
        smtp_server = os.getenv("SMTP_SERVER")
        smtp_port = int(os.getenv("SMTP_PORT", "587"))
        smtp_user = os.getenv("SMTP_USER")
        smtp_password = os.getenv("SMTP_PASSWORD")
        sender_email = os.getenv("SENDER_EMAIL", smtp_user)
        recipient_email = os.getenv("RECIPIENT_EMAIL", "info@maintech-pro.fr")
        
        if not all([smtp_server, smtp_user, smtp_password]):
            logger.warning("SMTP not configured, skipping email send")
            return {"success": False, "message": "SMTP not configured"}
        
        email_message = MIMEMultipart("alternative")
        email_message["From"] = sender_email
        email_message["To"] = recipient_email
        email_message["Subject"] = f"Contact MainTech-Pro: {subject}"
        email_message["Reply-To"] = email
        
        body = f"""Nouveau message depuis le site MainTech-Pro\n\nDe: {name} ({email})\n"""
        if phone:
            body += f"Téléphone: {phone}\n"
        body += f"\nSujet: {subject}\n\nMessage:\n{message}"
        
        email_message.attach(MIMEText(body, "plain"))
        
        async with aiosmtplib.SMTP(hostname=smtp_server, port=smtp_port) as server:
            await server.starttls()
            await server.login(smtp_user, smtp_password)
            await server.send_message(email_message)
        
        logger.info(f"Email sent from {email}")
        return {"success": True, "message": "Email sent"}
    except Exception as e:
        logger.error(f"Email error: {str(e)}")
        return {"success": False, "message": str(e)}

@api_router.get("/")
async def root():
    return {"message": "MainTech-Pro API"}

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    user = await db.users.find_one({"access_code": request.access_code}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Code d'accès invalide")
    return LoginResponse(
        user_id=user["id"],
        name=user["name"],
        role=user["role"],
        email=user["email"]
    )

@api_router.get("/users", response_model=List[User])
async def get_users():
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return users

@api_router.post("/users", response_model=User)
async def create_user(input: UserCreate):
    existing = await db.users.find_one({"access_code": input.access_code}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Code d'accès déjà utilisé")
    
    user_dict = input.model_dump()
    password_hash = bcrypt.hashpw(input.access_code.encode(), bcrypt.gensalt()).decode()
    user_obj = User(**user_dict, password_hash=password_hash)
    doc = user_obj.model_dump()
    await db.users.insert_one(doc)
    return user_obj

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, input: UserUpdate):
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Aucune donnée à mettre à jour")
    
    await db.users.update_one({"id": user_id}, {"$set": update_data})
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return User(**user)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return {"message": "Utilisateur supprimé"}

@api_router.get("/timesheets", response_model=List[Timesheet])
async def get_timesheets(user_id: Optional[str] = None, start_date: Optional[str] = None, end_date: Optional[str] = None):
    query = {}
    if user_id:
        query["user_id"] = user_id
    if start_date and end_date:
        query["date"] = {"$gte": start_date, "$lte": end_date}
    
    timesheets = await db.timesheets.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    return timesheets

@api_router.post("/timesheets", response_model=Timesheet)
async def create_timesheet(input: TimesheetCreate):
    existing = await db.timesheets.find_one({"user_id": input.user_id, "date": input.date}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Pointage déjà existant pour cette date")
    
    hours = calculate_hours(input.arrival_time, input.departure_time, input.pause_duration) if input.status == "present" else 0.0
    is_sat = is_saturday(input.date)
    
    timesheet_dict = input.model_dump()
    timesheet_obj = Timesheet(**timesheet_dict, hours_worked=hours, is_saturday=is_sat)
    doc = timesheet_obj.model_dump()
    await db.timesheets.insert_one(doc)
    return timesheet_obj

@api_router.put("/timesheets/{timesheet_id}", response_model=Timesheet)
async def update_timesheet(timesheet_id: str, input: TimesheetUpdate):
    timesheet = await db.timesheets.find_one({"id": timesheet_id}, {"_id": 0})
    if not timesheet:
        raise HTTPException(status_code=404, detail="Pointage non trouvé")
    
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    
    if "arrival_time" in update_data or "departure_time" in update_data or "pause_duration" in update_data or "status" in update_data:
        arrival = update_data.get("arrival_time", timesheet["arrival_time"])
        departure = update_data.get("departure_time", timesheet["departure_time"])
        pause = update_data.get("pause_duration", timesheet["pause_duration"])
        status_val = update_data.get("status", timesheet["status"])
        
        hours = calculate_hours(arrival, departure, pause) if status_val == "present" else 0.0
        update_data["hours_worked"] = hours
    
    await db.timesheets.update_one({"id": timesheet_id}, {"$set": update_data})
    updated = await db.timesheets.find_one({"id": timesheet_id}, {"_id": 0})
    return Timesheet(**updated)

@api_router.delete("/timesheets/{timesheet_id}")
async def delete_timesheet(timesheet_id: str):
    result = await db.timesheets.delete_one({"id": timesheet_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Pointage non trouvé")
    return {"message": "Pointage supprimé"}

@api_router.get("/machines", response_model=List[Machine])
async def get_machines():
    machines = await db.machines.find({}, {"_id": 0}).to_list(1000)
    for machine in machines:
        if isinstance(machine.get('created_at'), str):
            machine['created_at'] = datetime.fromisoformat(machine['created_at'])
    return machines

@api_router.post("/machines", response_model=Machine)
async def create_machine(input: MachineCreate):
    machine_obj = Machine(**input.model_dump())
    doc = machine_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.machines.insert_one(doc)
    return machine_obj

@api_router.delete("/machines/{machine_id}")
async def delete_machine(machine_id: str):
    result = await db.machines.delete_one({"id": machine_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Machine non trouvée")
    return {"message": "Machine supprimée"}

@api_router.post("/contact", response_model=ContactFormResponse)
async def submit_contact(request: ContactFormRequest):
    result = await send_contact_email(
        name=request.name,
        email=request.email,
        subject=request.subject,
        message=request.message,
        phone=request.phone
    )
    
    if result["success"]:
        return ContactFormResponse(
            success=True,
            message="Votre message a été envoyé avec succès. Nous vous répondrons rapidement."
        )
    else:
        logger.warning(f"Email not sent, SMTP config: {result['message']}")
        return ContactFormResponse(
            success=True,
            message="Votre message a été reçu. Nous vous répondrons rapidement."
        )

@api_router.get("/reports/stats")
async def get_stats(user_id: Optional[str] = None, month: Optional[str] = None):
    query = {}
    if user_id:
        query["user_id"] = user_id
    if month:
        query["date"] = {"$regex": f"^{month}"}
    
    timesheets = await db.timesheets.find(query, {"_id": 0}).to_list(10000)
    
    total_hours = sum(t["hours_worked"] for t in timesheets)
    saturday_hours = sum(t["hours_worked"] for t in timesheets if t.get("is_saturday", False))
    regular_hours = total_hours - saturday_hours
    
    return {
        "total_hours": round(total_hours, 2),
        "regular_hours": round(regular_hours, 2),
        "saturday_hours": round(saturday_hours, 2),
        "days_worked": len([t for t in timesheets if t["status"] == "present"]),
        "days_absent": len([t for t in timesheets if t["status"] == "absent"])
    }

@api_router.get("/reports/global-stats")
async def get_global_stats():
    from datetime import datetime, timedelta
    
    now = datetime.now(timezone.utc)
    today_str = now.strftime("%Y-%m-%d")
    
    # Calculer le début de la semaine (lundi)
    today_weekday = now.weekday()
    week_start = (now - timedelta(days=today_weekday)).strftime("%Y-%m-%d")
    
    # Mois et année actuels
    month_str = now.strftime("%Y-%m")
    year_str = now.strftime("%Y")
    
    # Récupérer tous les timesheets
    all_timesheets = await db.timesheets.find({}, {"_id": 0}).to_list(10000)
    
    # Heures journalières (aujourd'hui)
    daily_hours = sum(t["hours_worked"] for t in all_timesheets if t["date"] == today_str)
    
    # Heures hebdomadaires (semaine en cours)
    weekly_hours = sum(t["hours_worked"] for t in all_timesheets if t["date"] >= week_start and t["date"] <= today_str)
    
    # Heures mensuelles (mois en cours)
    monthly_hours = sum(t["hours_worked"] for t in all_timesheets if t["date"].startswith(month_str))
    
    # Heures annuelles (année en cours)
    yearly_hours = sum(t["hours_worked"] for t in all_timesheets if t["date"].startswith(year_str))
    
    return {
        "daily_hours": round(daily_hours, 2),
        "weekly_hours": round(weekly_hours, 2),
        "monthly_hours": round(monthly_hours, 2),
        "yearly_hours": round(yearly_hours, 2)
    }

@api_router.get("/salaries/calculate")
async def calculate_salaries(user_id: Optional[str] = None, month: Optional[str] = None):
    """Calculate salaries for all users or a specific user"""
    query = {}
    if user_id:
        query["id"] = user_id
        
    users = await db.users.find(query, {"_id": 0}).to_list(1000)
    
    results = []
    for user in users:
        if user["role"] != "agent":
            continue
            
        # Get timesheets for this user
        ts_query = {"user_id": user["id"]}
        if month:
            ts_query["date"] = {"$regex": f"^{month}"}
            
        timesheets = await db.timesheets.find(ts_query, {"_id": 0}).to_list(10000)
        
        salary_info = calculate_salary(user, timesheets)
        results.append(salary_info)
    
    return results


@api_router.post("/timesheets/punch")
async def punch_timesheet(input: TimesheetCreate):
    # Vérifier si un pointage existe déjà pour aujourd'hui
    existing = await db.timesheets.find_one({"user_id": input.user_id, "date": input.date}, {"_id": 0})
    
    if existing:
        # Mettre à jour le pointage existant
        update_data = {
            "departure_time": input.departure_time,
            "pause_duration": input.pause_duration
        }
        
        if input.machine_ref:
            update_data["machine_ref"] = input.machine_ref
        
        hours = calculate_hours(existing["arrival_time"], input.departure_time, input.pause_duration)
        update_data["hours_worked"] = hours
        
        await db.timesheets.update_one({"id": existing["id"]}, {"$set": update_data})
        updated = await db.timesheets.find_one({"id": existing["id"]}, {"_id": 0})
        return Timesheet(**updated)
    else:
        # Créer un nouveau pointage
        hours = calculate_hours(input.arrival_time, input.departure_time, input.pause_duration) if input.status == "present" else 0.0
        is_sat = is_saturday(input.date)
        
        timesheet_dict = input.model_dump()
        timesheet_obj = Timesheet(**timesheet_dict, hours_worked=hours, is_saturday=is_sat)
        doc = timesheet_obj.model_dump()
        await db.timesheets.insert_one(doc)
        return timesheet_obj

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    users = await db.users.count_documents({})
    if users == 0:
        logger.info("Initializing default users...")
        default_users = [
            {
                "id": str(uuid.uuid4()),
                "name": "Khattabi Ali",
                "email": "admin@maintech-pro.fr",
                "access_code": "ADMIN2024",
                "password_hash": bcrypt.hashpw("ADMIN2024".encode(), bcrypt.gensalt()).decode(),
                "role": "admin",
                "salary_type": "smic_simple",
                "salary_config": {
                    "base": "smic",
                    "smic_hourly": 12.02,
                    "smic_monthly_hours": 151.67
                }
            },
            {
                "id": str(uuid.uuid4()),
                "name": "OUABDELMOUMEN Omar",
                "email": "omar@maintech-pro.fr",
                "access_code": "OMAR2024",
                "password_hash": bcrypt.hashpw("OMAR2024".encode(), bcrypt.gensalt()).decode(),
                "role": "agent",
                "salary_type": "smic_plus",
                "salary_config": {
                    "base": "smic",
                    "smic_hourly": 12.02,
                    "smic_monthly_hours": 151.67,
                    "overtime_threshold": 35,
                    "overtime_rate": 1.25,
                    "saturday_rate": 1.5,
                    "meal_allowance": 7,
                    "daily_transport": 15,
                    "net_deduction_rate": 0.21
                }
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Lajdel Amine",
                "email": "amine@maintech-pro.fr",
                "access_code": "AMINE2024",
                "password_hash": bcrypt.hashpw("AMINE2024".encode(), bcrypt.gensalt()).decode(),
                "role": "agent",
                "salary_type": "smic_conditional",
                "salary_config": {
                    "base": "smic",
                    "smic_hourly": 12.02,
                    "smic_monthly_hours": 151.67,
                    "monthly_deduction": 270,
                    "overtime_threshold": 151.67,
                    "overtime_rate": 10,
                    "net_deduction_rate": 0.21
                }
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Abdelillah Mallouk",
                "email": "abdelillah@maintech-pro.fr",
                "access_code": "MALLOUK2024",
                "password_hash": bcrypt.hashpw("MALLOUK2024".encode(), bcrypt.gensalt()).decode(),
                "role": "agent",
                "salary_type": "hourly",
                "salary_config": {
                    "hourly_rate": 9,
                    "daily_deduction": 15
                }
            }
        ]
        await db.users.insert_many(default_users)
        logger.info("Default users created")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()