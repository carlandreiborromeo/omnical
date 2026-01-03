import json
from pathlib import Path
from typing import List, Dict
from datetime import datetime
from models import CalibrationSession
from config import Config

class StorageService:
    """Service for managing calibration data storage"""
    
    def __init__(self):
        Config.init_directories()
    
    def save_session(self, session: CalibrationSession) -> Dict:
        """Save calibration session to individual JSON file"""
        filename = Config.SESSIONS_DIR / f"session_{session.session_id}.json"
        
        with open(filename, 'w') as f:
            json.dump(session.dict(), f, indent=2)
        
        return {
            "status": "saved",
            "filename": str(filename),
            "session_id": session.session_id
        }
    
    def load_session(self, session_id: str) -> CalibrationSession:
        """Load specific calibration session"""
        filename = Config.SESSIONS_DIR / f"session_{session_id}.json"
        
        if not filename.exists():
            raise FileNotFoundError(f"Session {session_id} not found")
        
        with open(filename, 'r') as f:
            data = json.load(f)
        
        return CalibrationSession(**data)
    
    def load_all_sessions(self) -> List[CalibrationSession]:
        """Load all calibration sessions"""
        sessions = []
        
        for file in Config.SESSIONS_DIR.glob("session_*.json"):
            try:
                with open(file, 'r') as f:
                    data = json.load(f)
                    sessions.append(CalibrationSession(**data))
            except Exception as e:
                print(f"Error loading {file}: {e}")
        
        # Sort by date, newest first
        sessions.sort(key=lambda x: x.date, reverse=True)
        return sessions
    
    def delete_session(self, session_id: str) -> Dict:
        """Delete a calibration session"""
        filename = Config.SESSIONS_DIR / f"session_{session_id}.json"
        
        if not filename.exists():
            raise FileNotFoundError(f"Session {session_id} not found")
        
        filename.unlink()
        
        return {
            "status": "deleted",
            "session_id": session_id
        }
    
    def get_session_list(self) -> List[Dict]:
        """Get list of all sessions with metadata"""
        session_list = []
        
        for file in Config.SESSIONS_DIR.glob("session_*.json"):
            try:
                with open(file, 'r') as f:
                    data = json.load(f)
                    session_list.append({
                        "session_id": data.get("session_id"),
                        "date": data.get("date"),
                        "technician": data.get("metadata", {}).get("technician", ""),
                        "test_points_count": len(data.get("test_points", []))
                    })
            except Exception as e:
                print(f"Error reading {file}: {e}")
        
        session_list.sort(key=lambda x: x["date"], reverse=True)
        return session_list