import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileSpreadsheet, FileText, Trash2, Download } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

function SavedReportsTab() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/session-list`);
      setSessions(response.data.sessions);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async (sessionId) => {
    try {
      await axios.post(`${API_BASE}/export/excel/${sessionId}`);
      alert('Excel file exported successfully!');
    } catch (error) {
      alert(`Export failed: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleExportPDF = async (sessionId) => {
    try {
      await axios.post(`${API_BASE}/export/pdf/${sessionId}`);
      alert('PDF file exported successfully!');
    } catch (error) {
      alert(`Export failed: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleDelete = async (sessionId) => {
    if (!window.confirm('Are you sure you want to delete this session?')) return;

    try {
      await axios.delete(`${API_BASE}/delete-session/${sessionId}`);
      alert('Session deleted successfully!');
      loadSessions();
    } catch (error) {
      alert(`Delete failed: ${error.response?.data?.detail || error.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Saved Reports</h2>
          <p className="text-gray-600">View and manage your calibration session reports</p>
        </div>
        <button
          onClick={loadSessions}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400"
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {loading && sessions.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500">Loading sessions...</p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-gray-500 text-lg">No saved sessions found</p>
          <p className="text-gray-400 text-sm mt-2">Complete a calibration and save it to see reports here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.session_id}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="font-bold text-gray-800 text-lg mb-1">
                    Session ID: {session.session_id}
                  </h3>
                  <div className="space-y-1 text-sm text-gray-600">
                    <p>
                      <span className="font-medium">Date:</span>{' '}
                      {new Date(session.date).toLocaleString()}
                    </p>
                    {session.technician && (
                      <p>
                        <span className="font-medium">Technician:</span> {session.technician}
                      </p>
                    )}
                    <p>
                      <span className="font-medium">Test Points:</span> {session.test_points_count}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleExportExcel(session.session_id)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm"
                    title="Export to Excel"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Excel
                  </button>
                  <button
                    onClick={() => handleExportPDF(session.session_id)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors text-sm"
                    title="Export to PDF"
                  >
                    <FileText className="w-4 h-4" />
                    PDF
                  </button>
                  <button
                    onClick={() => handleDelete(session.session_id)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors text-sm"
                    title="Delete Session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SavedReportsTab;