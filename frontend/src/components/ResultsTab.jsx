import React from 'react';
import { Database } from 'lucide-react';

function ResultsTab() {
  return (
    <div className="flex flex-col items-center justify-center h-96">
      <Database className="w-16 h-16 text-gray-400 mb-4" />
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Results</h2>
      <p className="text-gray-600 text-center max-w-md">
        This feature is under development. Results analysis and visualization will be available here.
      </p>
    </div>
  );
}

export default ResultsTab;