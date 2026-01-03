import React, { useState } from 'react';
import { Search, Copy, Check } from 'lucide-react';

function CommandReferenceTab() {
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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Command Reference</h2>
        <p className="text-gray-600 mb-4">Complete SCPI command library for Fluke 5522A and HP 34401A</p>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search commands..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700"
          />
        </div>
      </div>

      {Object.keys(commands).length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-400 text-lg">No commands found matching "{searchTerm}"</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.keys(commands).map(deviceKey => {
            const device = commands[deviceKey];
            return device.sections.map((section, sIdx) => (
              <div key={`${deviceKey}-${sIdx}`} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                <div className="mb-3">
                  <div className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">
                    {device.title}
                  </div>
                  <h3 className="text-lg font-bold text-gray-800">
                    {section.category}
                  </h3>
                </div>
                
                <div className="space-y-3">
                  {section.commands.map((cmd, cIdx) => (
                    <div key={cIdx} className="bg-gray-50 border border-gray-200 rounded p-3 hover:border-gray-300 transition-colors">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <code className="bg-gray-900 text-green-400 px-2 py-1 rounded font-mono text-xs font-semibold flex-1 break-all">
                          {cmd.cmd}
                        </code>
                        <button
                          onClick={() => copyToClipboard(cmd.cmd)}
                          className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors flex-shrink-0 ${
                            copiedCommand === cmd.cmd 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                          }`}
                        >
                          {copiedCommand === cmd.cmd ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      <p className="text-gray-600 text-xs leading-relaxed">{cmd.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ));
          })}
        </div>
      )}

      <div className="bg-blue-50 rounded-lg p-5 border border-blue-200">
        <h3 className="text-base font-bold text-gray-800 mb-3">Quick Tips</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 font-bold">•</span>
            <span className="text-gray-700 text-sm">All commands are case-insensitive</span>
          </div>
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 font-bold">•</span>
            <span className="text-gray-700 text-sm">Query commands end with "?" and return a response</span>
          </div>
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 font-bold">•</span>
            <span className="text-gray-700 text-sm">Use the Command Console in Calibration tab for testing</span>
          </div>
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 font-bold">•</span>
            <span className="text-gray-700 text-sm">DC voltage commands use 0HZ frequency parameter</span>
          </div>
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 font-bold">•</span>
            <span className="text-gray-700 text-sm">Always set Fluke to STANDBY before changing output values</span>
          </div>
          <div className="flex items-start">
            <span className="text-blue-600 mr-2 font-bold">•</span>
            <span className="text-gray-700 text-sm">Allow 2 seconds settling time after changing output</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CommandReferenceTab;