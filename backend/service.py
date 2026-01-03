import time
import statistics
from typing import List, Dict, Optional
from device_manager import VISAManager, Fluke5522A, HP34401A
from models import DeviceInfo, ConnectionStatus, CalibrationPoint
from config import Config

class DeviceService:
    """Service for managing device connections and operations"""
    
    def __init__(self):
        self.visa_manager = VISAManager()
        self.fluke: Optional[Fluke5522A] = None
        self.hp_dmm: Optional[HP34401A] = None
    
    def scan_devices(self) -> List[DeviceInfo]:
        """Scan for available GPIB devices"""
        devices = self.visa_manager.scan_devices()
        return [DeviceInfo(**device) for device in devices]
    
    def connect_devices(self, fluke_addr: str, hp_addr: str) -> Dict:
        """Connect to both devices"""
        # Connect to Fluke
        fluke_resource = self.visa_manager.open_resource(fluke_addr)
        self.fluke = Fluke5522A(fluke_resource)
        fluke_id = self.fluke.identify()
        
        # Connect to HP
        hp_resource = self.visa_manager.open_resource(hp_addr)
        self.hp_dmm = HP34401A(hp_resource)
        hp_id = self.hp_dmm.identify()
        
        return {
            "fluke": {"address": fluke_addr, "identity": fluke_id},
            "hp": {"address": hp_addr, "identity": hp_id}
        }
    
    def get_connection_status(self) -> ConnectionStatus:
        """Get current connection status"""
        return ConnectionStatus(
            fluke_connected=self.fluke is not None,
            hp_connected=self.hp_dmm is not None,
            fluke_address=self.fluke.address if self.fluke else None,
            hp_address=self.hp_dmm.address if self.hp_dmm else None,
            fluke_identity=self.fluke.identity if self.fluke else None,
            hp_identity=self.hp_dmm.identity if self.hp_dmm else None
        )
    
    def disconnect_devices(self):
        """Disconnect all devices"""
        if self.fluke:
            self.fluke.close()
            self.fluke = None
        if self.hp_dmm:
            self.hp_dmm.close()
            self.hp_dmm = None


class CalibrationService:
    """Service for calibration operations"""
    
    def __init__(self, device_service: DeviceService):
        self.device_service = device_service
    
    def _ensure_devices_connected(self):
        """Ensure both devices are connected"""
        if not self.device_service.fluke:
            raise Exception("Fluke not connected")
        if not self.device_service.hp_dmm:
            raise Exception("HP DMM not connected")
    
    def set_fluke_operate(self) -> Dict:
        """Set Fluke to operate mode"""
        self._ensure_devices_connected()
        self.device_service.fluke.set_operate()
        return {"status": "operate", "command": "OPER"}
    
    def set_fluke_standby(self) -> Dict:
        """Set Fluke to standby mode"""
        self._ensure_devices_connected()
        self.device_service.fluke.set_standby()
        return {"status": "standby", "command": "STBY"}
    
    def apply_value(self, function: str, value: float, frequency: Optional[float] = None) -> Dict:
        """Apply voltage to Fluke"""
        self._ensure_devices_connected()
        
        if function == "DCV":
            command = self.device_service.fluke.apply_dc_voltage(value)
        elif function == "ACV":
            if frequency is None:
                raise Exception("Frequency required for AC voltage")
            command = self.device_service.fluke.apply_ac_voltage(value, frequency)
        else:
            raise Exception("Invalid function type")
        
        return {
            "status": "applied",
            "command": command,
            "function": function,
            "value": value,
            "frequency": frequency
        }
    
    def configure_hp(self, function: str, range_val: Optional[str] = None) -> Dict:
        """Configure HP DMM for measurement"""
        self._ensure_devices_connected()
        
        if function == "DCV":
            command = self.device_service.hp_dmm.configure_dc_voltage(range_val)
        elif function == "ACV":
            command = self.device_service.hp_dmm.configure_ac_voltage(range_val)
        else:
            raise Exception("Invalid function")
        
        return {"status": "configured", "command": command}
    
    def read_single(self) -> Dict:
        """Read single measurement from HP"""
        self._ensure_devices_connected()
        reading = self.device_service.hp_dmm.read_measurement()
        return {"reading": reading, "command": "READ?"}
    
    def auto_read(self) -> Dict:
        """Automatically take multiple readings with delays"""
        self._ensure_devices_connected()
        
        readings = []
        for i in range(Config.AUTO_READ_COUNT):
            if i > 0:
                time.sleep(Config.AUTO_READ_DELAY)
            reading = self.device_service.hp_dmm.read_measurement()
            readings.append(reading)
        
        # Calculate statistics
        avg = statistics.mean(readings)
        std_dev = statistics.stdev(readings) if len(readings) > 1 else 0.0
        uncertainty = Config.UNCERTAINTY_K_FACTOR * std_dev
        
        return {
            "readings": readings,
            "average": avg,
            "std_dev": std_dev,
            "uncertainty": uncertainty,
            "command": f"READ? ({Config.AUTO_READ_COUNT}x with {Config.AUTO_READ_DELAY}s delay)"
        }
    
    def send_custom_command(self, device: str, command: str) -> Dict:
        """Send custom SCPI command to device"""
        self._ensure_devices_connected()
        
        target_device = self.device_service.fluke if device == "fluke" else self.device_service.hp_dmm
        
        if "?" in command:
            response = target_device.query(command)
        else:
            target_device.write(command)
            response = "Command sent (no response)"
        
        return {
            "command": command,
            "response": response,
            "device": device
        }