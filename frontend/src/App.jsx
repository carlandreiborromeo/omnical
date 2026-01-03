import React, { useState } from 'react';
import ConnectionTab from './components/ConnectionTab';
import CalibrationTab from './components/CalibrationTab';
import ReferenceTab from './components/ReferenceTab';
import './App.css';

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
        return <ConnectionTab 
          connectionStatus={connectionStatus}
          setConnectionStatus={setConnectionStatus}
        />;
      case 'calibration':
        return <CalibrationTab 
          connectionStatus={connectionStatus}
        />;
      case 'reference':
        return <ReferenceTab />;
      default:
        return <ConnectionTab />;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🔧 OmniCal Calibration Suite</h1>
        <p className="subtitle">Professional GPIB Calibration System</p>
      </header>

      <nav className="tab-navigation">
        <button 
          className={`tab-button ${activeTab === 'connection' ? 'active' : ''}`}
          onClick={() => setActiveTab('connection')}
        >
          📡 Connection & Setup
        </button>
        <button 
          className={`tab-button ${activeTab === 'calibration' ? 'active' : ''}`}
          onClick={() => setActiveTab('calibration')}
          disabled={!connectionStatus.fluke_connected || !connectionStatus.hp_connected}
        >
          ⚡ Calibration Workspace
        </button>
        <button 
          className={`tab-button ${activeTab === 'reference' ? 'active' : ''}`}
          onClick={() => setActiveTab('reference')}
        >
          📚 Command Reference
        </button>
      </nav>

      <main className="tab-content">
        {renderTab()}
      </main>

      <footer className="app-footer">
        <p>OmniCal Suite v1.0 | FastAPI + React + PyVISA</p>
      </footer>
    </div>
  );
}

export default App;