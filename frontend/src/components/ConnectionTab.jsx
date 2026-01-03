import React, { useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

function ConnectionTab({ connectionStatus, setConnectionStatus }) {
  const [devices, setDevices] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [flukeAddr, setFlukeAddr] = useState('');
  const [hpAddr, setHpAddr] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [commandLog, setCommandLog] = useState([]);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setCommandLog(prev => [...prev, { timestamp, message, type }]);
  };

  const handleScanDevices = async () => {
    setScanning(true);
    addLog('Scanning GPIB bus...', 'info');
    
    try {
      const response = await axios.get(`${API_BASE}/scan-devices`);
      setDevices(response.data.devices);
      addLog(`Found ${response.data.count} device(s)`, 'success');
    } catch (error) {
      addLog(`Scan failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleConnect = async () => {
    if (!flukeAddr || !hpAddr) {
      addLog('Please enter both device addresses', 'error');
      return;
    }

    setConnecting(true);

    try {
      const response = await axios.post(`${API_BASE}/connect-devices`, {
        fluke_addr: flukeAddr,
        hp_addr: hpAddr
      });

      setConnectionStatus({
        fluke_connected: true,
        hp_connected: true,
        fluke_address: flukeAddr,
        hp_address: hpAddr,
        fluke_identity: response.data.fluke.identity,
        hp_identity: response.data.hp.identity
      });

      addLog('Successfully connected to both devices', 'success');
    } catch (error) {
      addLog(`Connection failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Instrument Connection</h2>

        {/* Scan Button */}
        <div className="mb-6">
          <button
            onClick={handleScanDevices}
            disabled={scanning}
            className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {scanning ? 'Scanning...' : 'Scan for Devices'}
          </button>
        </div>

        {/* Display Found Devices */}
        {devices.length > 0 && (
          <div className="mb-6 bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="font-semibold text-gray-700 mb-3">Found Devices:</h3>
            <div className="space-y-2">
              {devices.map((device, index) => (
                <div key={index} className="bg-white p-3 rounded border border-gray-300">
                  <div className="font-mono text-blue-600 font-bold text-sm mb-1">
                    {device.address}
                  </div>
                  <p className="text-gray-600 text-sm">{device.identity}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Calibrator Section */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Calibrator</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Model</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option>Fluke 5522A</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">GPIB Address</label>
              <input
                type="text"
                placeholder="GPIB0::1::INSTR"
                value={flukeAddr}
                onChange={(e) => setFlukeAddr(e.target.value)}
                disabled={connectionStatus.fluke_connected}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Device Under Test Section */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Device Under Test (DUT)</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Type</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option>DMM (Multimeter)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Model</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option>HP 34401A</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">GPIB Address</label>
              <input
                type="text"
                placeholder="GPIB0::22::INSTR"
                value={hpAddr}
                onChange={(e) => setHpAddr(e.target.value)}
                disabled={connectionStatus.hp_connected}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleConnect}
            disabled={connecting || (connectionStatus.fluke_connected && connectionStatus.hp_connected)}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {connecting ? 'Connecting...' : 'Connect'}
          </button>
          <button
            disabled
            className="px-6 py-2 bg-gray-300 text-gray-500 rounded-md cursor-not-allowed"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Command Monitor */}
      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Command Monitor</h3>
        <div className="bg-gray-900 rounded-lg p-4 h-64 overflow-y-auto font-mono text-sm">
          {commandLog.length === 0 ? (
            <p className="text-gray-500 text-center py-20">Waiting for GPIB commands...</p>
          ) : (
            commandLog.map((log, idx) => (
              <div
                key={idx}
                className={`mb-2 ${
                  log.type === 'command' ? 'text-green-400' :
                  log.type === 'response' ? 'text-blue-400' :
                  log.type === 'error' ? 'text-red-400' :
                  log.type === 'success' ? 'text-green-300' :
                  'text-gray-400'
                }`}
              >
                <span className="text-gray-600">[{log.timestamp}]</span> {log.message}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default ConnectionTab;