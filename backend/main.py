from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict
import uvicorn

from config import Config
from models import (
    DeviceAddress, CommandRequest, AppliedValue, 
    CalibrationSession, SessionMetadata
)
from service import DeviceService, CalibrationService
from storage_service import StorageService
from export_service import ExportService

# Initialize FastAPI app
app = FastAPI(title="OmniCal Calibration Suite API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
device_service = DeviceService()
calibration_service = CalibrationService(device_service)
storage_service = StorageService()
export_service = ExportService()


@app.on_event("startup")
async def startup_event():
    """Initialize application on startup"""
    Config.init_directories()


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "OmniCal Calibration Suite API",
        "version": "1.0.0",
        "status": "running"
    }


# Device Management Endpoints
@app.get("/scan-devices")
async def scan_devices():
    """Scan GPIB bus for connected devices"""
    try:
        devices = device_service.scan_devices()
        return {
            "devices": [d.dict() for d in devices],
            "count": len(devices)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/connect-devices")
async def connect_devices(addresses: DeviceAddress):
    """Connect to Fluke 5522A and HP 34401A"""
    try:
        result = device_service.connect_devices(addresses.fluke_addr, addresses.hp_addr)
        return {"status": "connected", **result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/connection-status")
async def connection_status():
    """Get current connection status"""
    try:
        status = device_service.get_connection_status()
        return status.dict()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/disconnect-devices")
async def disconnect_devices():
    """Disconnect all devices"""
    try:
        device_service.disconnect_devices()
        return {"status": "disconnected"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Fluke Control Endpoints
@app.post("/fluke/operate")
async def fluke_operate():
    """Set Fluke to Operate mode"""
    try:
        result = calibration_service.set_fluke_operate()
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/fluke/standby")
async def fluke_standby():
    """Set Fluke to Standby mode"""
    try:
        result = calibration_service.set_fluke_standby()
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/fluke/apply-value")
async def apply_value(applied: AppliedValue):
    """Apply voltage/current to Fluke"""
    try:
        result = calibration_service.apply_value(
            applied.function,
            applied.value,
            applied.frequency
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# HP DMM Control Endpoints
@app.post("/hp/configure")
async def configure_hp(config: Dict):
    """Configure HP 34401A measurement settings"""
    try:
        result = calibration_service.configure_hp(
            config.get("function"),
            config.get("range")
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/hp/read")
async def read_hp():
    """Read single measurement from HP 34401A"""
    try:
        result = calibration_service.read_single()
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/hp/auto-read")
async def auto_read_hp():
    """Automatically take 5 readings with 2-second delays"""
    try:
        result = calibration_service.auto_read()
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Custom Command Endpoint
@app.post("/send-command")
async def send_custom_command(cmd: CommandRequest):
    """Send custom SCPI command to device"""
    try:
        result = calibration_service.send_custom_command(cmd.device, cmd.command)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Storage Endpoints
@app.post("/save-session")
async def save_session(session: CalibrationSession):
    """Save calibration session to JSON"""
    try:
        result = storage_service.save_session(session)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/load-sessions")
async def load_sessions():
    """Load all calibration sessions"""
    try:
        sessions = storage_service.load_all_sessions()
        return {
            "sessions": [s.dict() for s in sessions],
            "count": len(sessions)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/load-session/{session_id}")
async def load_session(session_id: str):
    """Load specific calibration session"""
    try:
        session = storage_service.load_session(session_id)
        return session.dict()
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Session not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/session-list")
async def get_session_list():
    """Get list of all sessions with metadata"""
    try:
        session_list = storage_service.get_session_list()
        return {"sessions": session_list, "count": len(session_list)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/delete-session/{session_id}")
async def delete_session(session_id: str):
    """Delete a calibration session"""
    try:
        result = storage_service.delete_session(session_id)
        return result
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Session not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Export Endpoints
@app.post("/export/excel/{session_id}")
async def export_excel(session_id: str):
    """Export session to Excel"""
    try:
        session = storage_service.load_session(session_id)
        result = export_service.export_to_excel(session)
        return result
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Session not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/export/pdf/{session_id}")
async def export_pdf(session_id: str):
    """Export session to PDF"""
    try:
        session = storage_service.load_session(session_id)
        result = export_service.export_to_pdf(session)
        return result
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Session not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run(app, host=Config.HOST, port=Config.PORT)