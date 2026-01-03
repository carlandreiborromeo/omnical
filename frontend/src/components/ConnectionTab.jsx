import React, { useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

function ConnectionTab({ connectionStatus, setConnectionStatus }) {
  const [devices, setDevices] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [flukeAddr, setFlukeAddr] = useState('');
  const [hpAddr, setHpAddr] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState('');

  const handleScanDevices = async () => {
    setScanning(true);
    setMessage('');
    
    try {
      const response = await axios.get(`${API_BASE}/scan-devices`);
      setDevices(response.data.devices);
      setMessage(`Found ${response.data.count} device(s)`);
    } catch (error) {
      setMessage(`Scan failed: ${error.response?.data?.detail || error.message}`);
    } finally {
      setScanning(false);
    }
  };

  const handleConnect = async () => {
    if (!flukeAddr || !hpAddr) {
      setMessage('Please enter both device addresses');
      return;
    }

    setConnecting(true);
    setMessage('');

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

      setMessage('✅ Successfully connected to both devices!');
    } catch (error) {
      setMessage(`❌ Connection failed: ${error.response?.data?.detail || error.message}`);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="connection-tab">
      <section className="scan-section">
        <h2>1. Scan for Devices</h2>
        <button 
          onClick={handleScanDevices} 
          disabled={scanning}
          className="scan-button"
        >
          {scanning ? '🔍 Scanning...' : '🔍 Search GPIB Bus'}
        </button>

        {devices.length > 0 && (
          <div className="device-list">
            <h3>Found Devices:</h3>
            {devices.map((device, index) => (
              <div key={index} className="device-item">
                <strong>{device.address}</strong>
                <p>{device.identity}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="address-section">
        <h2>2. Assign Device Addresses</h2>
        <div className="address-inputs">
          <div className="input-group">
            <label htmlFor="fluke-addr">Fluke 5522A Address:</label>
            <input
              id="fluke-addr"
              type="text"
              placeholder="e.g., GPIB0::9::INSTR"
              value={flukeAddr}
              onChange={(e) => setFlukeAddr(e.target.value)}
              disabled={connectionStatus.fluke_connected}
            />
          </div>

          <div className="input-group">
            <label htmlFor="hp-addr">HP 34401A Address:</label>
            <input
              id="hp-addr"
              type="text"
              placeholder="e.g., GPIB0::22::INSTR"
              value={hpAddr}
              onChange={(e) => setHpAddr(e.target.value)}
              disabled={connectionStatus.hp_connected}
            />
          </div>
        </div>

        <button 
          onClick={handleConnect} 
          disabled={connecting || (connectionStatus.fluke_connected && connectionStatus.hp_connected)}
          className="connect-button"
        >
          {connecting ? '⏳ Connecting...' : '🔌 Connect Devices'}
        </button>
      </section>

      <section className="status-section">
        <h2>3. Connection Status</h2>
        <div className="status-indicators">
          <div className={`status-indicator ${connectionStatus.fluke_connected ? 'connected' : 'disconnected'}`}>
            <span className="status-light"></span>
            <div className="status-info">
              <strong>Fluke 5522A</strong>
              <p>{connectionStatus.fluke_connected ? `Connected: ${connectionStatus.fluke_address}` : 'Not Connected'}</p>
              {connectionStatus.fluke_identity && (
                <p className="device-id">{connectionStatus.fluke_identity}</p>
              )}
            </div>
          </div>

          <div className={`status-indicator ${connectionStatus.hp_connected ? 'connected' : 'disconnected'}`}>
            <span className="status-light"></span>
            <div className="status-info">
              <strong>HP 34401A</strong>
              <p>{connectionStatus.hp_connected ? `Connected: ${connectionStatus.hp_address}` : 'Not Connected'}</p>
              {connectionStatus.hp_identity && (
                <p className="device-id">{connectionStatus.hp_identity}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className={`message ${message.includes('✅') ? 'success' : message.includes('❌') ? 'error' : 'info'}`}>
          {message}
        </div>
      )}
    </div>
  );
}

export default ConnectionTab;