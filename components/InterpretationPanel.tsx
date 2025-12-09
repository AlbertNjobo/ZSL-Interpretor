import React from 'react';
import { InterpretationResult } from '../types';
import { Activity, BrainCircuit } from 'lucide-react';

interface Props {
  result: InterpretationResult | null;
}

const InterpretationPanel: React.FC<Props> = ({ result }) => {
  if (!result) {
    return (
      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 h-full flex flex-col justify-center items-center text-center opacity-50">
        <BrainCircuit className="w-12 h-12 mb-4 text-slate-500" />
        <h3 className="text-xl font-semibold">Waiting for input...</h3>
        <p className="text-sm text-slate-400">Show a sign to the camera</p>
      </div>
    );
  }

  const confidencePercent = Math.round(result.confidence * 100);
  const confidenceColor = confidencePercent > 85 ? 'text-green-400' : confidencePercent > 60 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 h-full flex flex-col shadow-lg transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Detected Sign</h2>
        <div className={`flex items-center space-x-1 text-xs font-mono ${confidenceColor}`}>
          <Activity className="w-3 h-3" />
          <span>{confidencePercent}%</span>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 drop-shadow-lg mb-4">
          {result.sign}
        </div>
        <p className="text-center text-slate-300 text-sm leading-relaxed px-4">
          {result.explanation}
        </p>
      </div>
    </div>
  );
};

export default InterpretationPanel;