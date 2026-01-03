import pyvisa
from typing import Optional, List, Dict
from config import Config

class VISAManager:
    """Manages VISA resource manager and connections"""
    
    def __init__(self):
        self.rm: Optional[pyvisa.ResourceManager] = None
        self._initialize()
    
    def _initialize(self):
        """Initialize VISA resource manager"""
        try:
            self.rm = pyvisa.ResourceManager()
        except Exception as e:
            print(f"Warning: Could not initialize VISA Resource Manager: {e}")
    
    def scan_devices(self) -> List[Dict[str, str]]:
        """Scan GPIB bus for devices"""
        if self.rm is None:
            raise Exception("VISA Resource Manager not initialized")
        
        resources = self.rm.list_resources()
        gpib_devices = [r for r in resources if "GPIB" in r]
        
        device_info = []
        for addr in gpib_devices:
            try:
                inst = self.rm.open_resource(addr)
                inst.timeout = Config.VISA_TIMEOUT
                idn = inst.query("*IDN?").strip()
                device_info.append({
                    "address": addr,
                    "identity": idn
                })
                inst.close()
            except Exception as e:
                device_info.append({
                    "address": addr,
                    "identity": f"Unknown (Error: {str(e)})"
                })
        
        return device_info
    
    def open_resource(self, address: str):
        """Open a VISA resource"""
        if self.rm is None:
            raise Exception("VISA Resource Manager not initialized")
        
        resource = self.rm.open_resource(address)
        resource.timeout = Config.VISA_TIMEOUT
        return resource


class DeviceConnection:
    """Base class for device connections"""
    
    def __init__(self, resource):
        self.resource = resource
        self.address = resource.resource_name
        self.identity = None
    
    def identify(self) -> str:
        """Get device identification"""
        self.identity = self.resource.query("*IDN?").strip()
        return self.identity
    
    def write(self, command: str):
        """Write command to device"""
        self.resource.write(command)
    
    def query(self, command: str) -> str:
        """Query device and return response"""
        return self.resource.query(command).strip()
    
    def close(self):
        """Close device connection"""
        if self.resource:
            self.resource.close()


class Fluke5522A(DeviceConnection):
    """Fluke 5522A Calibrator interface"""
    
    def set_operate(self):
        """Set to operate mode"""
        self.write("OPER")
    
    def set_standby(self):
        """Set to standby mode"""
        self.write("STBY")
    
    def apply_dc_voltage(self, value: float):
        """Apply DC voltage"""
        command = f"OUT {value}V,0HZ"
        self.write(command)
        return command
    
    def apply_ac_voltage(self, value: float, frequency: float):
        """Apply AC voltage at specified frequency"""
        command = f"OUT {value}V,{frequency}HZ"
        self.write(command)
        return command
    
    def query_output(self) -> str:
        """Query current output setting"""
        return self.query("OUT?")
    
    def query_status(self) -> str:
        """Query operate/standby status"""
        return self.query("OPER?")


class HP34401A(DeviceConnection):
    """HP 34401A Multimeter interface"""
    
    def configure_dc_voltage(self, range_val: Optional[str] = None):
        """Configure for DC voltage measurement"""
        if range_val and range_val != "AUTO":
            command = f"CONF:VOLT:DC {range_val}"
        else:
            command = "CONF:VOLT:DC AUTO"
        self.write(command)
        return command
    
    def configure_ac_voltage(self, range_val: Optional[str] = None):
        """Configure for AC voltage measurement"""
        if range_val and range_val != "AUTO":
            command = f"CONF:VOLT:AC {range_val}"
        else:
            command = "CONF:VOLT:AC AUTO"
        self.write(command)
        return command
    
    def read_measurement(self) -> float:
        """Read single measurement"""
        reading = self.query("READ?")
        return float(reading)
    
    def fetch_measurement(self) -> float:
        """Fetch last measurement without triggering"""
        reading = self.query("FETCH?")
        return float(reading)