from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class DeviceAddress(BaseModel):
    """Device address configuration"""
    fluke_addr: str
    hp_addr: str

class CommandRequest(BaseModel):
    """Custom SCPI command request"""
    device: str  # "fluke" or "hp"
    command: str

class AppliedValue(BaseModel):
    """Applied value configuration for calibration"""
    function: str  # "DCV" or "ACV"
    value: float
    frequency: Optional[float] = None
    range_setting: Optional[str] = None

class CalibrationPoint(BaseModel):
    """Single calibration test point"""
    applied_value: float
    function: str
    frequency: Optional[float]
    readings: List[float]
    timestamp: str
    average: float
    std_dev: float
    uncertainty: float
    instrument_range: Optional[str] = ""  # NEW: User-defined instrument range

class SessionMetadata(BaseModel):
    """Calibration session metadata"""
    technician: Optional[str] = ""
    temperature: Optional[str] = ""
    humidity: Optional[str] = ""
    fluke_serial: Optional[str] = ""
    hp_serial: Optional[str] = ""

class CalibrationSession(BaseModel):
    """Complete calibration session"""
    session_id: str
    date: str
    metadata: SessionMetadata
    test_points: List[CalibrationPoint]

class DeviceInfo(BaseModel):
    """Device information response"""
    address: str
    identity: str

class ConnectionStatus(BaseModel):
    """Connection status response"""
    fluke_connected: bool
    hp_connected: bool
    fluke_address: Optional[str] = None
    hp_address: Optional[str] = None
    fluke_identity: Optional[str] = None
    hp_identity: Optional[str] = None