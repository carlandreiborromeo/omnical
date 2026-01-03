import React, { useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

function CalibrationTab({ connectionStatus }) {
  const [flukeMode, setFlukeMode] = useState('standby');
  const [functionType, setFunctionType] = useState('DCV');
  const [appliedValue, setAppliedValue] = useState('');
  const [frequency, setFrequency] = useState('60');
  const [rangeSelect, setRangeSelect] = useState('AUTO');
  const [testPoints, setTestPoints] = useState([]);
  const [commandLog, setCommandLog] = useState([]);
  const [customCommand, setCustomCommand] = useState('');
  const [customDevice, setCustomDevice] = useState('fluke');
  
  // Session metadata
  const [sessionData, setSessionData] = useState({
    technician: '',
    temperature: '',
    humidity: '',
    fluke_serial: '',
    hp_serial: ''
  });

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setCommandLog(prev => [...prev, { timestamp, message, type }]);
  };

  const handleOperate = async () => {
    try {
      const response = await axios.post(`${API_BASE}/fluke/operate`);
      setFlukeMode('operate');
      addLog(`→ ${response.data.command}`, 'command');
      addLog(`← Fluke in OPERATE mode`, 'response');
    } catch (error) {
      addLog(`❌ ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const handleStandby = async () => {
    try {
      const response = await axios.post(`${API_BASE}/fluke/standby`);
      setFlukeMode('standby');
      addLog(`→ ${response.data.command}`, 'command');
      addLog(`← Fluke in STANDBY mode`, 'response');
    } catch (error) {
      addLog(`❌ ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const handleApplyValue = async () => {
    if (!appliedValue) {
      addLog('❌ Please enter applied value', 'error');
      return;
    }

    if (functionType === 'ACV' && parseFloat(appliedValue) > 100) {
      const confirmed = window.confirm(
        `⚠️ HIGH VOLTAGE WARNING\n\nYou are about to apply ${appliedValue}V AC.\nPlease ensure all safety precautions are in place.\n\nContinue?`
      );
      if (!confirmed) return;
    }

    try {
      // First configure HP DMM
      await axios.post(`${API_BASE}/hp/configure`, {
        function: functionType,
        range: rangeSelect === 'AUTO' ? null : rangeSelect
      });
      addLog(`→ HP configured for ${functionType} ${rangeSelect}`, 'command');

      // Then apply value to Fluke
      const response = await axios.post(`${API_BASE}/fluke/apply-value`, {
        function: functionType,
        value: parseFloat(appliedValue),
        frequency: functionType === 'ACV' ? parseFloat(frequency) : null
      });
      
      addLog(`→ ${response.data.command}`, 'command');
      addLog(`← Applied ${appliedValue}V ${functionType === 'ACV' ? `@ ${frequency}Hz` : ''}`, 'response');

      // Create new test point
      const newPoint = {
        id: Date.now(),
        applied_value: parseFloat(appliedValue),
        function: functionType,
        frequency: functionType === 'ACV' ? parseFloat(frequency) : null,
        readings: Array(10).fill(null),
        timestamp: new Date().toISOString()
      };
      setTestPoints(prev => [...prev, newPoint]);
    } catch (error) {
      addLog(`❌ ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const handleManualReading = (pointId, index, value) => {
    setTestPoints(prev => prev.map(point => {
      if (point.id === pointId) {
        const newReadings = [...point.readings];
        newReadings[index] = value ? parseFloat(value) : null;
        return { ...point, readings: newReadings };
      }
      return point;
    }));
  };

  const handleAutoRead = async (pointId) => {
    try {
      addLog(`→ Starting auto-read (5 readings, 2s delay)...`, 'command');
      const response = await axios.get(`${API_BASE}/hp/auto-read`);
      
      addLog(`← ${response.data.command}`, 'response');
      response.data.readings.forEach((reading, i) => {
        addLog(`  Reading ${i+1}: ${reading}`, 'response');
      });
      addLog(`  Average: ${response.data.average}`, 'response');
      addLog(`  Std Dev: ${response.data.std_dev}`, 'response');
      addLog(`  Uncertainty (k=2): ${response.data.uncertainty}`, 'response');

      setTestPoints(prev => prev.map(point => {
        if (point.id === pointId) {
          const newReadings = [...point.readings];
          response.data.readings.forEach((reading, i) => {
            newReadings[i] = reading;
          });
          return {
            ...point,
            readings: newReadings,
            average: response.data.average,
            std_dev: response.data.std_dev,
            uncertainty: response.data.uncertainty
          };
        }
        return point;
      }));
    } catch (error) {
      addLog(`❌ ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const handleCustomCommand = async () => {
    if (!customCommand.trim()) return;

    try {
      const response = await axios.post(`${API_BASE}/send-command`, {
        device: customDevice,
        command: customCommand
      });

      addLog(`→ [${customDevice.toUpperCase()}] ${response.data.command}`, 'command');
      addLog(`← ${response.data.response}`, 'response');
      setCustomCommand('');
    } catch (error) {
      addLog(`❌ ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const calculateStatistics = (readings) => {
    const validReadings = readings.filter(r => r !== null);
    if (validReadings.length === 0) return null;

    const sum = validReadings.reduce((a, b) => a + b, 0);
    const avg = sum / validReadings.length;
    
    if (validReadings.length > 1) {
      const variance = validReadings.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / (validReadings.length - 1);
      const stdDev = Math.sqrt(variance);
      const uncertainty = 2 * stdDev;
      return { avg, stdDev, uncertainty };
    }
    
    return { avg, stdDev: 0, uncertainty: 0 };
  };

  const handleSaveSession = async () => {
    if (testPoints.length === 0) {
      alert('No test points to save');
      return;
    }

    const sessionId = Date.now().toString();
    const calibrationPoints = testPoints.map(point => {
      const validReadings = point.readings.filter(r => r !== null);
      const stats = calculateStatistics(point.readings);
      
      return {
        applied_value: point.applied_value,
        function: point.function,
        frequency: point.frequency,
        readings: validReadings,
        timestamp: point.timestamp,
        average: stats?.avg || 0,
        std_dev: stats?.stdDev || 0,
        uncertainty: stats?.uncertainty || 0
      };
    });

    try {
      await axios.post(`${API_BASE}/save-session`, {
        session_id: sessionId,
        date: new Date().toISOString(),
        ...sessionData,
        test_points: calibrationPoints
      });

      addLog(`✅ Session saved: session_${sessionId}.json`, 'success');
      alert(`Session saved successfully!\nSession ID: ${sessionId}`);
    } catch (error) {
      addLog(`❌ Save failed: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const handleLoadSession = async () => {
    try {
      const response = await axios.get(`${API_BASE}/load-sessions`);
      if (response.data.sessions.length === 0) {
        alert('No saved sessions found');
        return;
      }

      // Simple selection (in production, use a proper modal)
      const sessionList = response.data.sessions.map((s, i) => 
        `${i + 1}. ${s.session_id} - ${new Date(s.date).toLocaleString()}`
      ).join('\n');
      
      const selection = prompt(`Select session number:\n\n${sessionList}`);
      if (selection) {
        const index = parseInt(selection) - 1;
        if (index >= 0 && index < response.data.sessions.length) {
          const session = response.data.sessions[index];
          setSessionData({
            technician: session.technician || '',
            temperature: session.temperature || '',
            humidity: session.humidity || '',
            fluke_serial: session.fluke_serial || '',
            hp_serial: session.hp_serial || ''
          });
          
          const loadedPoints = session.test_points.map((point, idx) => ({
            id: Date.now() + idx,
            applied_value: point.applied_value,
            function: point.function,
            frequency: point.frequency,
            readings: [...point.readings, ...Array(10 - point.readings.length).fill(null)],
            timestamp: point.timestamp,
            average: point.average,
            std_dev: point.std_dev,
            uncertainty: point.uncertainty
          }));
          
          setTestPoints(loadedPoints);
          addLog(`✅ Loaded session: ${session.session_id}`, 'success');
        }
      }
    } catch (error) {
      addLog(`❌ Load failed: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const dcvRanges = ['AUTO', '0.1', '1', '10', '100', '1000'];
  const acvRanges = ['AUTO', '0.1', '1', '10', '100', '750'];

  return (
    <div className="calibration-tab">
      {/* Session Metadata */}
      <section className="metadata-section">
        <h2>Session Information</h2>
        <div className="metadata-grid">
          <input
            placeholder="Technician Name"
            value={sessionData.technician}
            onChange={(e) => setSessionData({...sessionData, technician: e.target.value})}
          />
          <input
            placeholder="Temperature (°C)"
            value={sessionData.temperature}
            onChange={(e) => setSessionData({...sessionData, temperature: e.target.value})}
          />
          <input
            placeholder="Humidity (%)"
            value={sessionData.humidity}
            onChange={(e) => setSessionData({...sessionData, humidity: e.target.value})}
          />
          <input
            placeholder="Fluke Serial #"
            value={sessionData.fluke_serial}
            onChange={(e) => setSessionData({...sessionData, fluke_serial: e.target.value})}
          />
          <input
            placeholder="HP Serial #"
            value={sessionData.hp_serial}
            onChange={(e) => setSessionData({...sessionData, hp_serial: e.target.value})}
          />
        </div>
      </section>

      {/* Manual Controls */}
      <section className="controls-section">
        <h2>Fluke 5522A Controls</h2>
        <div className="mode-controls">
          <button 
            onClick={handleOperate}
            className={`mode-button operate ${flukeMode === 'operate' ? 'active' : ''}`}
            disabled={flukeMode === 'operate'}
          >
            ⚡ OPERATE
          </button>
          <button 
            onClick={handleStandby}
            className={`mode-button standby ${flukeMode === 'standby' ? 'active' : ''}`}
            disabled={flukeMode === 'standby'}
          >
            ⏸️ STANDBY
          </button>
        </div>

        <div className="apply-value-section">
          <h3>Apply Value</h3>
          <div className="apply-controls">
            <select 
              value={functionType} 
              onChange={(e) => setFunctionType(e.target.value)}
              className="function-select"
            >
              <option value="DCV">DC Voltage</option>
              <option value="ACV">AC Voltage</option>
            </select>

            <input
              type="number"
              placeholder="Value (V)"
              value={appliedValue}
              onChange={(e) => setAppliedValue(e.target.value)}
              className="value-input"
            />

            {functionType === 'ACV' && (
              <input
                type="number"
                placeholder="Frequency (Hz)"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="freq-input"
              />
            )}

            <select
              value={rangeSelect}
              onChange={(e) => setRangeSelect(e.target.value)}
              className="range-select"
            >
              {(functionType === 'DCV' ? dcvRanges : acvRanges).map(range => (
                <option key={range} value={range}>
                  {range === 'AUTO' ? 'Auto Range' : `${range}V Range`}
                </option>
              ))}
            </select>

            <button onClick={handleApplyValue} className="apply-button">
              📤 Apply to Fluke
            </button>
          </div>
        </div>
      </section>

      {/* Test Points */}
      <section className="test-points-section">
        <h2>Test Points</h2>
        {testPoints.length === 0 ? (
          <p className="no-data">No test points yet. Apply a value to create a test point.</p>
        ) : (
          <div className="test-points-list">
            {testPoints.map((point) => {
              const stats = calculateStatistics(point.readings);
              return (
                <div key={point.id} className="test-point-card">
                  <div className="test-point-header">
                    <h3>
                      {point.function}: {point.applied_value}V
                      {point.frequency && ` @ ${point.frequency}Hz`}
                    </h3>
                    <button 
                      onClick={() => handleAutoRead(point.id)}
                      className="auto-read-button"
                    >
                      🔄 Auto-Read (5x)
                    </button>
                  </div>

                  <div className="readings-grid">
                    {point.readings.map((reading, idx) => (
                      <div key={idx} className="reading-input">
                        <label>R{idx + 1}</label>
                        <input
                          type="number"
                          step="any"
                          value={reading || ''}
                          onChange={(e) => handleManualReading(point.id, idx, e.target.value)}
                          placeholder="—"
                        />
                      </div>
                    ))}
                  </div>

                  {stats && (
                    <div className="statistics">
                      <div className="stat-item">
                        <span>Average:</span>
                        <strong>{stats.avg.toFixed(6)}</strong>
                      </div>
                      <div className="stat-item">
                        <span>Std Dev:</span>
                        <strong>{stats.stdDev.toFixed(6)}</strong>
                      </div>
                      <div className="stat-item">
                        <span>Uncertainty (k=2):</span>
                        <strong>{stats.uncertainty.toFixed(6)}</strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="session-controls">
          <button onClick={handleSaveSession} className="save-button">
            💾 Save Session
          </button>
          <button onClick={handleLoadSession} className="load-button">
            📂 Load Session
          </button>
        </div>
      </section>

      {/* Custom Command Console */}
      <section className="command-console-section">
        <h2>Advanced Command Console</h2>
        <div className="custom-command-input">
          <select 
            value={customDevice}
            onChange={(e) => setCustomDevice(e.target.value)}
            className="device-select"
          >
            <option value="fluke">Fluke 5522A</option>
            <option value="hp">HP 34401A</option>
          </select>
          <input
            type="text"
            placeholder="Enter SCPI command (e.g., *IDN?)"
            value={customCommand}
            onChange={(e) => setCustomCommand(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleCustomCommand()}
          />
          <button onClick={handleCustomCommand}>Send</button>
        </div>

        <div className="command-log">
          {commandLog.map((log, idx) => (
            <div key={idx} className={`log-entry ${log.type}`}>
              <span className="log-time">[{log.timestamp}]</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default CalibrationTab;