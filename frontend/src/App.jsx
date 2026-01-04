import React, { useState } from 'react';
import { Activity, Settings, Database, BookOpen, FileText, Wrench } from 'lucide-react';
import ConnectionTab from './components/ConnectionTab';
import CalibrationTab from './components/CalibrationTab';
import ResultsTab from './components/ResultsTab';
import SavedReportsTab from './components/SavedReportsTab';
import CommandReferenceTab from './components/CommandReferenceTab';
import EquipmentTestingTab from './components/EquipmentTestingTab';

function App() {
  const [activeTab, setActiveTab] = useState('connection');
  const [connectionStatus, setConnectionStatus] = useState({
    fluke_connected: false,
    hp_connected: false,
    fluke_address: '',
    hp_address: ''
  });

  const renderTab = () => {
    switch (activeTab) {
      case 'connection':
        return <ConnectionTab connectionStatus={connectionStatus} setConnectionStatus={setConnectionStatus} />;
      case 'calibration':
        return <CalibrationTab connectionStatus={connectionStatus} />;
      case 'equipment-testing':
        return <EquipmentTestingTab />;
      case 'results':
        return <ResultsTab />;
      case 'saved-reports':
        return <SavedReportsTab />;
      case 'command-reference':
        return <CommandReferenceTab />;
      default:
        return <ConnectionTab connectionStatus={connectionStatus} setConnectionStatus={setConnectionStatus} />;
    }
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric'
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-600 text-white shadow-lg">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <Activity className="w-10 h-10" strokeWidth={2.5} />
              <div>
                <h1 className="text-2xl font-bold">GPIB Calibration System</h1>
                <p className="text-sm text-blue-100">ISO/IEC 17025 • Multi-Instrument • Manual & Auto</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-blue-100">Operator: Admin</p>
              <p className="text-sm text-blue-100">{currentDate}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto p-6">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="w-64 flex-shrink-0">
            <nav className="bg-white rounded-lg shadow-md overflow-hidden">
              <button
                onClick={() => setActiveTab('connection')}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  activeTab === 'connection'
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Activity className="w-5 h-5" />
                <span className="font-medium">Connection</span>
              </button>
              <button
                onClick={() => setActiveTab('calibration')}
                disabled={!connectionStatus.fluke_connected || !connectionStatus.hp_connected}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  activeTab === 'calibration'
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white`}
              >
                <Settings className="w-5 h-5" />
                <span className="font-medium">Calibration</span>
              </button>
              <button
                onClick={() => setActiveTab('equipment-testing')}
                disabled={!connectionStatus.fluke_connected || !connectionStatus.hp_connected}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  activeTab === 'equipment-testing'
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white`}
              >
                <Wrench className="w-5 h-5" />
                <span className="font-medium">Equipment Testing</span>
              </button>
              <button
                onClick={() => setActiveTab('results')}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  activeTab === 'results'
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Database className="w-5 h-5" />
                <span className="font-medium">Results</span>
              </button>
              <button
                onClick={() => setActiveTab('saved-reports')}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  activeTab === 'saved-reports'
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <BookOpen className="w-5 h-5" />
                <span className="font-medium">Saved Reports</span>
              </button>
              <button
                onClick={() => setActiveTab('command-reference')}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                  activeTab === 'command-reference'
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FileText className="w-5 h-5" />
                <span className="font-medium">Command Reference</span>
              </button>
            </nav>

            {/* Status Panel */}
            <div className="bg-white rounded-lg shadow-md mt-6 p-4">
              <h3 className="font-bold text-gray-800 mb-3">STATUS</h3>
              
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-600 mb-1">Calibrator</p>
                <p className={`text-sm font-semibold ${connectionStatus.fluke_connected ? 'text-green-600' : 'text-red-600'}`}>
                  {connectionStatus.fluke_connected ? 'Connected' : 'Disconnected'}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">DUT</p>
                <p className={`text-sm font-semibold ${connectionStatus.hp_connected ? 'text-green-600' : 'text-red-600'}`}>
                  {connectionStatus.hp_connected ? 'Connected' : 'Disconnected'}
                </p>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 bg-white rounded-lg shadow-md p-6">
            {renderTab()}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;