import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { ZSL_ALPHABET } from '../constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const DictionaryModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl max-w-4xl w-full max-h-[85vh] border border-slate-700 shadow-2xl flex flex-col">
        <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900/50 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-100 flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-emerald-400" />
            ZSL Dictionary
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ZSL_ALPHABET.map((item) => (
            <div key={item.letter} className="bg-slate-900 border border-slate-700 p-4 rounded-xl hover:border-slate-600 transition-colors">
              <div className="flex items-center mb-2">
                <span className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-xl font-bold text-blue-400 border border-slate-700 mr-3">
                  {item.letter}
                </span>
                <span className="text-slate-200 font-medium">
                  {item.description}
                </span>
              </div>
              <p className="text-xs text-slate-400 italic pl-[52px]">
                 💡 {item.nuance}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DictionaryModal;