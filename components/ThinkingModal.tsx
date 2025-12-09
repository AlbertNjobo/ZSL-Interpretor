import React, { useState } from 'react';
import { BrainCircuit, X, Sparkles, Loader2 } from 'lucide-react';
import { askComplexQuestion } from '../services/geminiService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const ThinkingModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!question.trim()) return;
    setLoading(true);
    setAnswer("");
    const result = await askComplexQuestion(question);
    setAnswer(result);
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl max-w-2xl w-full border border-slate-700 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900/50 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-100 flex items-center">
            <BrainCircuit className="w-5 h-5 mr-2 text-purple-400" />
            Deep Thinking Mode
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 flex flex-col space-y-4 overflow-y-auto">
          <p className="text-slate-400 text-sm">
            Ask complex questions about Zimbabwe Sign Language grammar, history, or nuances. 
            This uses <b>Gemini 3 Pro</b> with extended thinking capabilities.
          </p>
          
          <textarea
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 focus:ring-2 focus:ring-purple-500 focus:outline-none min-h-[100px]"
            placeholder="e.g. What is the grammatical structure of questions in ZSL vs English?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />

          <button
            onClick={handleAsk}
            disabled={loading || !question}
            className="bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg font-medium flex items-center justify-center transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Sparkles className="w-5 h-5 mr-2" />}
            {loading ? "Thinking..." : "Analyze Deeply"}
          </button>

          {answer && (
            <div className="mt-4 p-4 bg-slate-900 rounded-lg border border-slate-700 text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
              {answer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThinkingModal;