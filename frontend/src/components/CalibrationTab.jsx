import React, { useState } from 'react';
import axios from 'axios';
import { Play, Pause, Upload, Download, Save, FolderOpen, FileSpreadsheet, FileText } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

// Known SCPI commands for validation
const VALID_FLUKE_COMMANDS = [
  'OPER', 'STBY', '*RST', '*IDN?', '*CLS', 'OUT?', 'OPER?', 'SYST:ERR?'
];

const VALID_HP_COMMANDS = [
  'READ?', 'FETCH?', 'MEAS:VOLT:DC?', 'MEAS:VOLT:AC?', '*IDN?', '*RST',
  'SYST:REM', 'SYST:LOC', 'SYST:ERR?', 'CONF:VOLT:DC', 'CONF:VOLT:AC'
];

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
  
  // Loading states for button disabling
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingOperation, setProcessingOperation] = useState('');
  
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

  // Validate voltage input
  const validateVoltage = (value, functionType) => {
    const voltage = parseFloat(value);
    
    if (isNaN(voltage)) {
      return { valid: false, error: 'Invalid voltage value' };
    }
    
    if (voltage < 0) {
      return { valid: false, error: 'Negative voltage not allowed', needsConfirmation: true };
    }
    
    if (voltage > 1100) {
      return { valid: false, error: 'Voltage exceeds Fluke 5522A maximum (1100V)' };
    }
    
    if (functionType === 'ACV' && voltage > 100) {
      return { valid: true, needsConfirmation: true, warning: 'High AC voltage' };
    }
    
    return { valid: true };
  };

  // Validate frequency input
  const validateFrequency = (value) => {
    const freq = parseFloat(value);
    
    if (isNaN(freq)) {
      return { valid: false, error: 'Invalid frequency value' };
    }
    
    if (freq < 1) {
      return { valid: false, error: 'Frequency must be at least 1Hz' };
    }
    
    if (freq > 1000000) {
      return { valid: false, error: 'Frequency exceeds maximum (1MHz = 1,000,000Hz)' };
    }
    
    if (freq >= 1000) {
      return { valid: true, needsConfirmation: true, warning: 'High frequency (>1kHz)' };
    }
    
    return { valid: true };
  };

  // Validate custom SCPI command
  const validateCommand = (command, device) => {
    const cmd = command.trim().toUpperCase();
    const validCommands = device === 'fluke' ? VALID_FLUKE_COMMANDS : VALID_HP_COMMANDS;
    
    const isValid = validCommands.some(valid => 
      cmd === valid || 
      cmd.startsWith(valid.split(' ')[0]) ||
      (valid.includes(':') && cmd.startsWith(valid.split(':')[0]))
    );
    
    if (!isValid) {
      return { 
        valid: false, 
        needsConfirmation: true,
        warning: `"${command}" is not a recognized command. Send anyway?` 
      };
    }
    
    return { valid: true };
  };

  const handleOperate = async () => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    setProcessingOperation('operate');
    
    try {
      const response = await axios.post(`${API_BASE}/fluke/operate`);
      setFlukeMode('operate');
      addLog(`${response.data.command}`, 'command');
      addLog(`Fluke in OPERATE mode`, 'response');
    } catch (error) {
      addLog(`${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const handleStandby = async () => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    setProcessingOperation('standby');
    
    try {
      const response = await axios.post(`${API_BASE}/fluke/standby`);
      setFlukeMode('standby');
      addLog(`${response.data.command}`, 'command');
      addLog(`Fluke in STANDBY mode`, 'response');
    } catch (error) {
      addLog(`${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const handleApplyValue = async () => {
    if (isProcessing) return;
    
    if (!appliedValue) {
      addLog('Please enter applied value', 'error');
      return;
    }

    // Validate voltage
    const voltageValidation = validateVoltage(appliedValue, functionType);
    if (!voltageValidation.valid) {
      if (voltageValidation.needsConfirmation) {
        const confirmed = window.confirm(`⚠️ WARNING\n\n${voltageValidation.error}\n\nDo you want to continue?`);
        if (!confirmed) return;
      } else {
        addLog(voltageValidation.error, 'error');
        alert(voltageValidation.error);
        return;
      }
    }

    // Validate frequency for AC
    if (functionType === 'ACV') {
      const freqValidation = validateFrequency(frequency);
      if (!freqValidation.valid) {
        addLog(freqValidation.error, 'error');
        alert(freqValidation.error);
        return;
      }
      
      if (freqValidation.needsConfirmation) {
        const confirmed = window.confirm(`⚠️ WARNING\n\n${freqValidation.warning}: ${frequency}Hz\n\nContinue?`);
        if (!confirmed) return;
      }
    }

    // High voltage confirmation
    if (voltageValidation.needsConfirmation && voltageValidation.warning) {
      const confirmed = window.confirm(
        `⚠️ HIGH VOLTAGE WARNING\n\nYou are about to apply ${appliedValue}V AC.\nPlease ensure all safety precautions are in place.\n\nContinue?`
      );
      if (!confirmed) return;
    }

    setIsProcessing(true);
    setProcessingOperation('apply');

    try {
      await axios.post(`${API_BASE}/hp/configure`, {
        function: functionType,
        range: rangeSelect === 'AUTO' ? null : rangeSelect
      });
      addLog(`HP configured for ${functionType} ${rangeSelect}`, 'command');

      const response = await axios.post(`${API_BASE}/fluke/apply-value`, {
        function: functionType,
        value: parseFloat(appliedValue),
        frequency: functionType === 'ACV' ? parseFloat(frequency) : null
      });
      
      addLog(`${response.data.command}`, 'command');
      addLog(`Applied ${appliedValue}V ${functionType === 'ACV' ? `@ ${frequency}Hz` : ''}`, 'response');

      const newPoint = {
        id: Date.now(),
        applied_value: parseFloat(appliedValue),
        function: functionType,
        frequency: functionType === 'ACV' ? parseFloat(frequency) : null,
        readings: Array(10).fill(null),
        timestamp: new Date().toISOString(),
        instrument_range: ''  // User will input this
      };
      setTestPoints(prev => [...prev, newPoint]);
    } catch (error) {
      addLog(`${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  // Handle single reading for specific slot
  const handleSingleRead = async (pointId, index) => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    setProcessingOperation(`read-${pointId}-${index}`);
    
    try {
      addLog(`Reading from HP DMM for R${index + 1}...`, 'command');
      const response = await axios.get(`${API_BASE}/hp/read`);
      
      addLog(`${response.data.command}`, 'command');
      addLog(`R${index + 1}: ${response.data.reading}`, 'response');
      
      setTestPoints(prev => prev.map(point => {
        if (point.id === pointId) {
          const newReadings = [...point.readings];
          newReadings[index] = response.data.reading;
          return { ...point, readings: newReadings };
        }
        return point;
      }));
    } catch (error) {
      addLog(`Read failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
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

  const handleInstrumentRangeChange = (pointId, value) => {
    setTestPoints(prev => prev.map(point => {
      if (point.id === pointId) {
        return { ...point, instrument_range: value };
      }
      return point;
    }));
  };

  const handleAutoRead = async (pointId) => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    setProcessingOperation(`autoread-${pointId}`);
    
    try {
      addLog('Starting auto-read (5 readings, 2s delay)...', 'command');
      const response = await axios.get(`${API_BASE}/hp/auto-read`);
      
      addLog(`${response.data.command}`, 'response');
      response.data.readings.forEach((reading, i) => {
        addLog(`Reading ${i+1}: ${reading}`, 'response');
      });
      addLog(`Average: ${response.data.average}`, 'response');
      addLog(`Std Dev: ${response.data.std_dev}`, 'response');
      addLog(`Uncertainty (k=2): ${response.data.uncertainty}`, 'response');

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
      addLog(`${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const handleCustomCommand = async () => {
    if (!customCommand.trim() || isProcessing) return;

    const validation = validateCommand(customCommand, customDevice);
    if (!validation.valid && validation.needsConfirmation) {
      const confirmed = window.confirm(`⚠️ UNKNOWN COMMAND\n\n${validation.warning}`);
      if (!confirmed) return;
    }

    setIsProcessing(true);
    setProcessingOperation('custom');

    try {
      const response = await axios.post(`${API_BASE}/send-command`, {
        device: customDevice,
        command: customCommand
      });

      addLog(`[${customDevice.toUpperCase()}] ${response.data.command}`, 'command');
      addLog(`${response.data.response}`, 'response');
      setCustomCommand('');
    } catch (error) {
      addLog(`${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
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

    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingOperation('save');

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
        uncertainty: stats?.uncertainty || 0,
        instrument_range: point.instrument_range || ''
      };
    });

    try {
      await axios.post(`${API_BASE}/save-session`, {
        session_id: sessionId,
        date: new Date().toISOString(),
        metadata: sessionData,
        test_points: calibrationPoints
      });

      addLog(`Session saved: session_${sessionId}.json`, 'success');
      alert(`Session saved successfully!\nSession ID: ${sessionId}`);
    } catch (error) {
      addLog(`Save failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const handleLoadSession = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingOperation('load');

    try {
      const response = await axios.get(`${API_BASE}/load-sessions`);
      if (response.data.sessions.length === 0) {
        alert('No saved sessions found');
        return;
      }

      const sessionList = response.data.sessions.map((s, i) => 
        `${i + 1}. ${s.session_id} - ${new Date(s.date).toLocaleString()}`
      ).join('\n');
      
      const selection = prompt(`Select session number:\n\n${sessionList}`);
      if (selection) {
        const index = parseInt(selection) - 1;
        if (index >= 0 && index < response.data.sessions.length) {
          const session = response.data.sessions[index];
          setSessionData(session.metadata || {
            technician: '',
            temperature: '',
            humidity: '',
            fluke_serial: '',
            hp_serial: ''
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
            uncertainty: point.uncertainty,
            instrument_range: point.instrument_range || ''
          }));
          
          setTestPoints(loadedPoints);
          addLog(`Loaded session: ${session.session_id}`, 'success');
        }
      }
    } catch (error) {
      addLog(`Load failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const handleExportExcel = async () => {
    if (testPoints.length === 0) {
      alert('No test points to export');
      return;
    }

    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingOperation('export-excel');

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
        uncertainty: stats?.uncertainty || 0,
        instrument_range: point.instrument_range || ''
      };
    });

    try {
      await axios.post(`${API_BASE}/save-session`, {
        session_id: sessionId,
        date: new Date().toISOString(),
        metadata: sessionData,
        test_points: calibrationPoints
      });

      const exportResponse = await axios.post(`${API_BASE}/export/excel/${sessionId}`);
      addLog(`Excel exported: ${exportResponse.data.filename}`, 'success');
      alert(`Excel file created successfully!\n${exportResponse.data.filename}`);
    } catch (error) {
      addLog(`Export failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const handleExportPDF = async () => {
    if (testPoints.length === 0) {
      alert('No test points to export');
      return;
    }

    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingOperation('export-pdf');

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
        uncertainty: stats?.uncertainty || 0,
        instrument_range: point.instrument_range || ''
      };
    });

    try {
      await axios.post(`${API_BASE}/save-session`, {
        session_id: sessionId,
        date: new Date().toISOString(),
        metadata: sessionData,
        test_points: calibrationPoints
      });

      const exportResponse = await axios.post(`${API_BASE}/export/pdf/${sessionId}`);
      addLog(`PDF exported: ${exportResponse.data.filename}`, 'success');
      alert(`PDF file created successfully!\n${exportResponse.data.filename}`);
    } catch (error) {
      addLog(`Export failed: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingOperation('');
    }
  };

  const dcvRanges = ['AUTO', '0.1', '1', '10', '100', '1000'];
  const acvRanges = ['AUTO', '0.1', '1', '10', '100', '750'];

  return (
    <div className="space-y-6">
      {/* Session Metadata */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <h3 className="font-semibold text-gray-700 mb-3">Session Information</h3>
        <div className="grid grid-cols-5 gap-3">
          <input
            placeholder="Technician"
            value={sessionData.technician}
            onChange={(e) => setSessionData({...sessionData, technician: e.target.value})}
            disabled={isProcessing}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
          <input
            placeholder="Temperature"
            value={sessionData.temperature}
            onChange={(e) => setSessionData({...sessionData, temperature: e.target.value})}
            disabled={isProcessing}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
          <input
            placeholder="Humidity"
            value={sessionData.humidity}
            onChange={(e) => setSessionData({...sessionData, humidity: e.target.value})}
            disabled={isProcessing}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
          <input
            placeholder="Fluke Serial"
            value={sessionData.fluke_serial}
            onChange={(e) => setSessionData({...sessionData, fluke_serial: e.target.value})}
            disabled={isProcessing}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
          <input
            placeholder="HP Serial"
            value={sessionData.hp_serial}
            onChange={(e) => setSessionData({...sessionData, hp_serial: e.target.value})}
            disabled={isProcessing}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
        </div>
      </div>

      {/* Fluke Controls */}
      <div>
        <h3 className="font-semibold text-gray-700 mb-3">Calibrator Control</h3>
        <div className="flex gap-3 mb-4">
          <button
            onClick={handleOperate}
            disabled={flukeMode === 'operate' || isProcessing}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-md font-medium transition-colors ${
              flukeMode === 'operate'
                ? 'bg-green-600 text-white'
                : 'bg-white text-green-600 border-2 border-green-600 hover:bg-green-50'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Play className="w-5 h-5" />
            {processingOperation === 'operate' ? 'Processing...' : 'OPERATE'}
          </button>
          <button
            onClick={handleStandby}
            disabled={flukeMode === 'standby' || isProcessing}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-md font-medium transition-colors ${
              flukeMode === 'standby'
                ? 'bg-red-600 text-white'
                : 'bg-white text-red-600 border-2 border-red-600 hover:bg-red-50'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Pause className="w-5 h-5" />
            {processingOperation === 'standby' ? 'Processing...' : 'STANDBY'}
          </button>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <div className="grid grid-cols-6 gap-3">
            <select
              value={functionType}
              onChange={(e) => setFunctionType(e.target.value)}
              disabled={isProcessing}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            >
              <option value="DCV">DC Voltage</option>
              <option value="ACV">AC Voltage</option>
            </select>

            <input
              type="number"
              placeholder="Value (V)"
              value={appliedValue}
              onChange={(e) => setAppliedValue(e.target.value)}
              disabled={isProcessing}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />

            {functionType === 'ACV' && (
              <input
                type="number"
                placeholder="Frequency (Hz)"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                disabled={isProcessing}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
            )}

            <select
              value={rangeSelect}
              onChange={(e) => setRangeSelect(e.target.value)}
              disabled={isProcessing}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            >
              {(functionType === 'DCV' ? dcvRanges : acvRanges).map(range => (
                <option key={range} value={range}>
                  {range === 'AUTO' ? 'Auto Range' : `${range}V`}
                </option>
              ))}
            </select>

            <button
              onClick={handleApplyValue}
              disabled={isProcessing}
              className="col-span-2 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <Upload className="w-4 h-4" />
              {processingOperation === 'apply' ? 'Applying...' : 'Apply Value'}
            </button>
          </div>
        </div>
      </div>

      {/* Test Points */}
      <div>
        <h3 className="font-semibold text-gray-700 mb-3">Test Points</h3>
        {testPoints.length === 0 ? (
          <p className="text-center text-gray-500 py-12 italic bg-gray-50 rounded-lg">
            No test points yet. Apply a value to create a test point.
          </p>
        ) : (
          <div className="space-y-4">
            {testPoints.map((point) => {
              const stats = calculateStatistics(point.readings);
              const isAutoReading = processingOperation === `autoread-${point.id}`;
              
              return (
                <div key={point.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-semibold text-gray-800">
                      {point.function}: {point.applied_value}V
                      {point.frequency && ` ${point.frequency}Hz`}
                    </h4>
                    <button
                      onClick={() => handleAutoRead(point.id)}
                      disabled={isProcessing}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      <Download className="w-4 h-4" />
                      {isAutoReading ? 'Reading...' : 'Auto-Read (5x)'}
                    </button>
                  </div>

                  {/* Instrument Range Input */}
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Instrument Range (e.g., "200 mV", "20 V")
                    </label>
                    <input
                      type="text"
                      placeholder="Enter instrument range"
                      value={point.instrument_range}
                      onChange={(e) => handleInstrumentRangeChange(point.id, e.target.value)}
                      disabled={isProcessing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    />
                  </div>

                 {/* Manual Read Mode - Each field has Read button */}
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    {point.readings.map((reading, idx) => {
                      const isReadingThis = processingOperation === `read-${point.id}-${idx}`;
                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <label className="text-xs text-gray-600 font-medium w-8">R{idx + 1}</label>
                          <input
                            type="number"
                            step="any"
                            value={reading || ''}
                            onChange={(e) => handleManualReading(point.id, idx, e.target.value)}
                            placeholder="—"
                            disabled={isProcessing}
                            className="flex-1 px-2 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono disabled:bg-gray-100"
                          />
                          <button
                            onClick={() => handleSingleRead(point.id, idx)}
                            disabled={isProcessing}
                            className="px-3 py-2 bg-blue-500 text-white rounded text-xs font-medium hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            {isReadingThis ? '...' : 'Read'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {stats && (
                    <div className="grid grid-cols-3 gap-4 bg-white p-3 rounded border border-gray-200">
                      <div>
                        <span className="text-xs text-gray-600 block mb-1">Average</span>
                        <strong className="text-sm font-mono text-gray-800">{stats.avg.toFixed(6)}</strong>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600 block mb-1">Std Dev</span>
                        <strong className="text-sm font-mono text-gray-800">{stats.stdDev.toFixed(6)}</strong>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600 block mb-1">Uncertainty (k=2)</span>
                        <strong className="text-sm font-mono text-gray-800">{stats.uncertainty.toFixed(6)}</strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-4 gap-3 mt-4">
          <button
            onClick={handleSaveSession}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {processingOperation === 'save' ? 'Saving...' : 'Save Session'}
          </button>
          <button
            onClick={handleLoadSession}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <FolderOpen className="w-4 h-4" />
            {processingOperation === 'load' ? 'Loading...' : 'Load Session'}
          </button>
          <button
            onClick={handleExportExcel}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {processingOperation === 'export-excel' ? 'Exporting...' : 'Export Excel'}
          </button>
          <button
            onClick={handleExportPDF}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4" />
            {processingOperation === 'export-pdf' ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Command Console */}
      <div>
        <h3 className="font-semibold text-gray-700 mb-3">Command Console</h3>
        <div className="flex gap-2 mb-3">
          <select
            value={customDevice}
            onChange={(e) => setCustomDevice(e.target.value)}
            disabled={isProcessing}
            className="px-3 py-2 bg-gray-800 text-white border border-gray-700 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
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
            disabled={isProcessing}
            className="flex-1 px-3 py-2 bg-gray-800 text-white border border-gray-700 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono disabled:opacity-50"
          />
          <button
            onClick={handleCustomCommand}
            disabled={isProcessing}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {processingOperation === 'custom' ? 'Sending...' : 'Send'}
          </button>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 h-48 overflow-y-auto font-mono text-sm">
          {commandLog.map((log, idx) => (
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
          ))}
        </div>
      </div>
    </div>
  );
}

export default CalibrationTab;