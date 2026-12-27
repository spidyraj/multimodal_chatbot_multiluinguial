import os
from db.models import Base
from db.session import engine
from db.mongo import init_mongo, get_mongo_status
from db.redis_store import init_redis, get_redis_status
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Query Vault 2.0 API", version="2.0.0")

@app.on_event("startup")
def startup_event():
    # Automatically create database tables on startup
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    print("Database tables initialized!")
    init_mongo()
    init_redis()

# Ensure static directories exist
os.makedirs("static/audio", exist_ok=True)
os.makedirs("static/generated", exist_ok=True)
os.makedirs("static/uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

# OWASP Cyber Security Headers Middleware
@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    if not (
        request.url.path.startswith("/static/generated/")
        or request.url.path.startswith("/static/uploads/")
    ):
        response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

# CORS Configuration
frontend_url = os.getenv("FRONTEND_URL", "").strip().replace("'", "").replace('"', "")
if frontend_url.endswith("/"):
    frontend_url = frontend_url[:-1]

origins = [
    "http://localhost:3000",
    "http://localhost:8000",
]
if frontend_url:
    origins.append(frontend_url)
else:
    origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,  # JWT in headers, no cookies needed
    allow_methods=["*"],
    allow_headers=["*"],
)

from routers.auth import router as auth_router
from routers.documents import router as doc_router
from routers.audio import router as audio_router
from routers.conversations import router as conv_router
from routers.projects import router as project_router
from routers.tools import router as tools_router

app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
# Mount doc_router at root so /upload and /chat work, and at /docs for backward compatibility
app.include_router(doc_router, tags=["Documents & RAG"])
app.include_router(doc_router, prefix="/docs", tags=["Documents & RAG"])
app.include_router(audio_router, prefix="/audio", tags=["Audio Agent"])
app.include_router(conv_router, prefix="/conversations", tags=["Chat History"])
app.include_router(project_router, prefix="/projects", tags=["Projects"])
app.include_router(tools_router, prefix="/tools", tags=["AI Generation & Code Tools"])

@app.get("/")
async def root():
    return {"message": "Welcome to Query Vault 2.0 API", "status": "running", "version": "2.0.0"}

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "query-vault-api",
        "mongodb": get_mongo_status(),
        "redis": get_redis_status(),
    }
