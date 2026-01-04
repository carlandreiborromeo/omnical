import React, { useState } from 'react';
import axios from 'axios';
import { Zap, Activity } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

function EquipmentTestingTab() {
  const [flukeCommand, setFlukeCommand] = useState('');
  const [hpCommand, setHpCommand] = useState('');
  const [commandLog, setCommandLog] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setCommandLog(prev => [...prev, { timestamp, message, type }]);
  };

  const sendFlukeCommand = async (command) => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    try {
      const response = await axios.post(`${API_BASE}/send-command`, {
        device: 'fluke',
        command: command
      });
      addLog(`[FLUKE] ${response.data.command}`, 'command');
      addLog(`${response.data.response}`, 'response');
    } catch (error) {
      addLog(`[FLUKE] Error: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const sendHPCommand = async (command) => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    try {
      const response = await axios.post(`${API_BASE}/send-command`, {
        device: 'hp',
        command: command
      });
      addLog(`[HP] ${response.data.command}`, 'command');
      addLog(`${response.data.response}`, 'response');
    } catch (error) {
      addLog(`[HP] Error: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFlukeCustomCommand = () => {
    if (!flukeCommand.trim()) return;
    sendFlukeCommand(flukeCommand);
    setFlukeCommand('');
  };

  const handleHPCustomCommand = () => {
    if (!hpCommand.trim()) return;
    sendHPCommand(hpCommand);
    setHpCommand('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
        <div className="flex items-start">
          <Activity className="w-5 h-5 text-blue-600 mr-2 mt-0.5" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-1">Equipment Testing Mode</h3>
            <p className="text-sm text-blue-700">
              Send individual commands to Fluke 5522A or HP 34401A without affecting calibration session.
              Use this tab for equipment verification, troubleshooting, or testing.
            </p>
          </div>
        </div>
      </div>

      {/* Fluke 5522A Control */}
      <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-6 h-6 text-green-600" />
          <h2 className="text-xl font-bold text-gray-800">Fluke 5522A Control</h2>
        </div>

        <div className="space-y-3">
          {/* Quick Action Buttons */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => sendFlukeCommand('OPER')}
              disabled={isProcessing}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              OPER
            </button>
            <button
              onClick={() => sendFlukeCommand('STBY')}
              disabled={isProcessing}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              STBY
            </button>
            <button
              onClick={() => sendFlukeCommand('*IDN?')}
              disabled={isProcessing}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              *IDN?
            </button>
            <button
              onClick={() => sendFlukeCommand('*RST')}
              disabled={isProcessing}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              *RST
            </button>
          </div>

          {/* Custom Command */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter custom SCPI command for Fluke (e.g., OUT 10V,0HZ)"
              value={flukeCommand}
              onChange={(e) => setFlukeCommand(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleFlukeCustomCommand()}
              disabled={isProcessing}
              className="flex-1 px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono disabled:bg-gray-100"
            />
            <button
              onClick={handleFlukeCustomCommand}
              disabled={isProcessing}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {/* HP 34401A Control */}
      <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-6 h-6 text-purple-600" />
          <h2 className="text-xl font-bold text-gray-800">HP 34401A Control</h2>
        </div>

        <div className="space-y-3">
          {/* Quick Action Buttons */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => sendHPCommand('READ?')}
              disabled={isProcessing}
              className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              READ?
            </button>
            <button
              onClick={() => sendHPCommand('*IDN?')}
              disabled={isProcessing}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              *IDN?
            </button>
            <button
              onClick={() => sendHPCommand('*RST')}
              disabled={isProcessing}
              className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              *RST
            </button>
            <button
              onClick={() => sendHPCommand('SYST:ERR?')}
              disabled={isProcessing}
              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              SYST:ERR?
            </button>
          </div>

          {/* Custom Command */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter custom SCPI command for HP (e.g., CONF:VOLT:DC AUTO)"
              value={hpCommand}
              onChange={(e) => setHpCommand(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleHPCustomCommand()}
              disabled={isProcessing}
              className="flex-1 px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono disabled:bg-gray-100"
            />
            <button
              onClick={handleHPCustomCommand}
              disabled={isProcessing}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {/* Command Log */}
      <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Command Log</h2>
        <div className="bg-gray-900 rounded-lg p-4 h-96 overflow-y-auto font-mono text-sm">
          {commandLog.length === 0 ? (
            <p className="text-gray-500 text-center py-20">
              No commands sent yet. Use the controls above to test equipment.
            </p>
          ) : (
            commandLog.map((log, idx) => (
              <div
                key={idx}
                className={`mb-2 ${
                  log.type === 'command' ? 'text-green-400' :
                  log.type === 'response' ? 'text-blue-400' :
                  log.type === 'error' ? 'text-red-400' :
                  'text-gray-400'
                }`}
              >
                <span className="text-gray-600">[{log.timestamp}]</span> {log.message}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick Reference */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="font-semibold text-gray-800 mb-3">Quick Reference</h3>
        <div className="grid grid-cols-2 gap-6 text-sm">
          <div>
            <h4 className="font-semibold text-gray-700 mb-2">Common Fluke Commands:</h4>
            <ul className="space-y-1 text-gray-600">
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">OPER</code> - Enable output</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">STBY</code> - Disable output</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">OUT 10V,0HZ</code> - Output 10V DC</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">OUT 10V,60HZ</code> - Output 10V AC @ 60Hz</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">OUT?</code> - Query current output</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-gray-700 mb-2">Common HP Commands:</h4>
            <ul className="space-y-1 text-gray-600">
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">READ?</code> - Take measurement</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">CONF:VOLT:DC AUTO</code> - Configure DC</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">CONF:VOLT:AC AUTO</code> - Configure AC</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">MEAS:VOLT:DC?</code> - Measure DC voltage</li>
              <li><code className="bg-gray-200 px-2 py-0.5 rounded">SYST:ERR?</code> - Check for errors</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EquipmentTestingTab;