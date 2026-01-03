from pathlib import Path

class Config:
    """Application configuration"""
    
    # Server settings
    HOST = "0.0.0.0"
    PORT = 8000
    
    # CORS settings
    CORS_ORIGINS = [
        "http://localhost:3000",
        "http://localhost:5173"
    ]
    
    # VISA settings
    VISA_TIMEOUT = 5000  # milliseconds
    
    # Data storage
    BASE_DIR = Path(__file__).parent
    DATA_DIR = BASE_DIR / "calibration_data"
    SESSIONS_DIR = DATA_DIR / "sessions"
    EXPORTS_DIR = DATA_DIR / "exports"
    
    # Auto-read settings
    AUTO_READ_COUNT = 5
    AUTO_READ_DELAY = 2  # seconds
    
    # Uncertainty calculation
    UNCERTAINTY_K_FACTOR = 2  # k=2 for 95% confidence
    
    @classmethod
    def init_directories(cls):
        """Create necessary directories if they don't exist"""
        cls.DATA_DIR.mkdir(exist_ok=True)
        cls.SESSIONS_DIR.mkdir(exist_ok=True)
        cls.EXPORTS_DIR.mkdir(exist_ok=True)