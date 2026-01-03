import React, { useState } from 'react';

function ReferenceTab() {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedCommand, setCopiedCommand] = useState('');

  const commandReference = {
    fluke5522A: {
      title: "Fluke 5522A Commands",
      sections: [
        {
          category: "System Control",
          commands: [
            { cmd: "OPER", desc: "Set to Operate mode (enable output)" },
            { cmd: "STBY", desc: "Set to Standby mode (disable output)" },
            { cmd: "*RST", desc: "Reset instrument to default state" },
            { cmd: "*IDN?", desc: "Query instrument identification" },
            { cmd: "*CLS", desc: "Clear status registers" }
          ]
        },
        {
          category: "DC Voltage Output",
          commands: [
            { cmd: "OUT 0V,0HZ", desc: "Output 0V DC" },
            { cmd: "OUT 10V,0HZ", desc: "Output 10V DC" },
            { cmd: "OUT 100V,0HZ", desc: "Output 100V DC" },
            { cmd: "OUT 1000V,0HZ", desc: "Output 1000V DC" },
            { cmd: "OUT 1100V,0HZ", desc: "Output 1100V DC (maximum)" }
          ]
        },
        {
          category: "AC Voltage Output",
          commands: [
            { cmd: "OUT 1V,60HZ", desc: "Output 1V AC @ 60Hz" },
            { cmd: "OUT 10V,50HZ", desc: "Output 10V AC @ 50Hz" },
            { cmd: "OUT 100V,400HZ", desc: "Output 100V AC @ 400Hz" },
            { cmd: "OUT 750V,60HZ", desc: "Output 750V AC @ 60Hz" },
            { cmd: "OUT 1100V,60HZ", desc: "Output 1100V AC @ 60Hz (maximum)" }
          ]
        },
        {
          category: "Query Commands",
          commands: [
            { cmd: "OUT?", desc: "Query current output setting" },
            { cmd: "OPER?", desc: "Query operate/standby status" },
            { cmd: "SYST:ERR?", desc: "Query system error" }
          ]
        }
      ]
    },
    hp34401A: {
      title: "HP 34401A Commands",
      sections: [
        {
          category: "DC Voltage Measurement",
          commands: [
            { cmd: "CONF:VOLT:DC AUTO", desc: "Configure DC voltage, auto range" },
            { cmd: "CONF:VOLT:DC 0.1", desc: "Configure DC voltage, 100mV range" },
            { cmd: "CONF:VOLT:DC 1", desc: "Configure DC voltage, 1V range" },
            { cmd: "CONF:VOLT:DC 10", desc: "Configure DC voltage, 10V range" },
            { cmd: "CONF:VOLT:DC 100", desc: "Configure DC voltage, 100V range" },
            { cmd: "CONF:VOLT:DC 1000", desc: "Configure DC voltage, 1000V range" }
          ]
        },
        {
          category: "AC Voltage Measurement",
          commands: [
            { cmd: "CONF:VOLT:AC AUTO", desc: "Configure AC voltage, auto range" },
            { cmd: "CONF:VOLT:AC 0.1", desc: "Configure AC voltage, 100mV range" },
            { cmd: "CONF:VOLT:AC 1", desc: "Configure AC voltage, 1V range" },
            { cmd: "CONF:VOLT:AC 10", desc: "Configure AC voltage, 10V range" },
            { cmd: "CONF:VOLT:AC 100", desc: "Configure AC voltage, 100V range" },
            { cmd: "CONF:VOLT:AC 750", desc: "Configure AC voltage, 750V range" }
          ]
        },
        {
          category: "Measurement Commands",
          commands: [
            { cmd: "READ?", desc: "Trigger and fetch one reading" },
            { cmd: "MEAS:VOLT:DC?", desc: "Measure DC voltage (auto-range)" },
            { cmd: "MEAS:VOLT:AC?", desc: "Measure AC voltage (auto-range)" },
            { cmd: "FETCH?", desc: "Fetch last reading without triggering" }
          ]
        },
        {
          category: "System Commands",
          commands: [
            { cmd: "*IDN?", desc: "Query instrument identification" },
            { cmd: "*RST", desc: "Reset instrument to default state" },
            { cmd: "SYST:REM", desc: "Set to remote mode" },
            { cmd: "SYST:LOC", desc: "Return to local mode" },
            { cmd: "SYST:ERR?", desc: "Query system error" }
          ]
        }
      ]
    },
    specifications: {
      title: "Specifications",
      sections: [
        {
          category: "Fluke 5522A Ranges",
          commands: [
            { cmd: "DC Voltage", desc: "0V to 1100V" },
            { cmd: "AC Voltage", desc: "1mV to 1100V" },
            { cmd: "Frequency", desc: "1Hz to 1MHz" },
            { cmd: "Output Impedance", desc: "< 1Ω (DC), < 30Ω (AC)" }
          ]
        },
        {
          category: "HP 34401A Ranges",
          commands: [
            { cmd: "DC Voltage", desc: "100mV, 1V, 10V, 100V, 1000V" },
            { cmd: "AC Voltage", desc: "100mV, 1V, 10V, 100V, 750V" },
            { cmd: "Resolution", desc: "6½ digits" },
            { cmd: "Accuracy", desc: "±(0.0015% + 2 counts)" }
          ]
        }
      ]
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedCommand(text);
    setTimeout(() => setCopiedCommand(''), 2000);
  };

  const filteredCommands = () => {
    if (!searchTerm) return commandReference;

    const filtered = {};
    Object.keys(commandReference).forEach(device => {
      const deviceData = commandReference[device];
      const filteredSections = deviceData.sections
        .map(section => ({
          ...section,
          commands: section.commands.filter(cmd =>
            cmd.cmd.toLowerCase().includes(searchTerm.toLowerCase()) ||
            cmd.desc.toLowerCase().includes(searchTerm.toLowerCase())
          )
        }))
        .filter(section => section.commands.length > 0);

      if (filteredSections.length > 0) {
        filtered[device] = {
          ...deviceData,
          sections: filteredSections
        };
      }
    });

    return filtered;
  };

  const commands = filteredCommands();

  return (
    <div className="reference-tab">
      <div className="reference-header">
        <h2>📚 Global Command Reference</h2>
        <p>Complete SCPI command library for Fluke 5522A and HP 34401A</p>
        
        <input
          type="text"
          placeholder="🔍 Search commands..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="reference-content">
        {Object.keys(commands).map(deviceKey => {
          const device = commands[deviceKey];
          return (
            <div key={deviceKey} className="device-reference">
              <h2 className="device-title">{device.title}</h2>
              
              {device.sections.map((section, sIdx) => (
                <div key={sIdx} className="command-section">
                  <h3 className="section-title">{section.category}</h3>
                  
                  <div className="command-list">
                    {section.commands.map((cmd, cIdx) => (
                      <div key={cIdx} className="command-item">
                        <div className="command-header">
                          <code className="command-code">{cmd.cmd}</code>
                          <button
                            onClick={() => copyToClipboard(cmd.cmd)}
                            className="copy-button"
                            title="Copy to clipboard"
                          >
                            {copiedCommand === cmd.cmd ? '✓ Copied' : '📋 Copy'}
                          </button>
                        </div>
                        <p className="command-desc">{cmd.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        })}

        {Object.keys(commands).length === 0 && (
          <div className="no-results">
            <p>No commands found matching "{searchTerm}"</p>
          </div>
        )}
      </div>

      <div className="reference-footer">
        <div className="quick-tips">
          <h3>Quick Tips</h3>
          <ul>
            <li>All commands are case-insensitive</li>
            <li>Query commands end with "?" and return a response</li>
            <li>Use the Custom Command Console in Calibration tab for testing</li>
            <li>DC voltage commands use 0HZ frequency parameter</li>
            <li>Always set Fluke to STANDBY before changing output values</li>
            <li>Allow 2 seconds settling time after changing output</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default ReferenceTab;