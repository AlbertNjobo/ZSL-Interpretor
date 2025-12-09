import React, { useState } from 'react';
import { Book, HandMetal, Mic, BrainCircuit, FileVideo } from 'lucide-react';
import VideoDisplay from './components/VideoDisplay';
import InterpretationPanel from './components/InterpretationPanel';
import ConversationLog from './components/ConversationLog';
import DictionaryModal from './components/DictionaryModal';
import LiveAssistant from './components/LiveAssistant';
import ThinkingModal from './components/ThinkingModal';
import MediaAnalysisModal from './components/MediaAnalysisModal';
import { InterpretationResult } from './types';

const App: React.FC = () => {
  const [isDictionaryOpen, setIsDictionaryOpen] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [isThinkingOpen, setIsThinkingOpen] = useState(false);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [currentResult, setCurrentResult] = useState<InterpretationResult | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 py-4 px-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 md:gap-0">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-blue-600 to-emerald-500 p-2 rounded-lg">
              <HandMetal className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">ZSL Interpreter <span className="text-slate-500 text-sm font-normal ml-2 hidden sm:inline">Powered by Gemini</span></h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setIsMediaOpen(true)}
              className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-all flex items-center"
              title="Media Analysis"
            >
              <FileVideo className="w-5 h-5" />
              <span className="ml-2 text-sm font-medium hidden lg:block">Media</span>
            </button>
            <button 
              onClick={() => setIsThinkingOpen(true)}
              className="p-2 text-slate-400 hover:text-pink-400 hover:bg-slate-800 rounded-lg transition-all flex items-center"
              title="Deep Thinking"
            >
              <BrainCircuit className="w-5 h-5" />
              <span className="ml-2 text-sm font-medium hidden lg:block">Ask AI</span>
            </button>
            <div className="w-px h-6 bg-slate-700 mx-1 hidden md:block"></div>
            <button 
              onClick={() => setIsVoiceOpen(true)}
              className="p-2 text-slate-400 hover:text-purple-400 hover:bg-slate-800 rounded-lg transition-all flex items-center"
              title="Voice Tutor"
            >
              <Mic className="w-5 h-5" />
              <span className="ml-2 text-sm font-medium hidden md:block">Voice Mode</span>
            </button>
            <button 
              onClick={() => setIsDictionaryOpen(true)}
              className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-all"
              title="Dictionary"
            >
              <Book className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Video */}
          <div className="lg:col-span-2 flex flex-col">
            <VideoDisplay 
              onInterpretation={setCurrentResult} 
            />
            <ConversationLog currentResult={currentResult} />
          </div>

          {/* Right Column: Interpretation Detail */}
          <div className="lg:col-span-1 h-full min-h-[300px]">
             <InterpretationPanel result={currentResult} />
          </div>
        </div>
      </main>

      {/* Modals */}
      
      <DictionaryModal
        isOpen={isDictionaryOpen}
        onClose={() => setIsDictionaryOpen(false)}
      />

      <LiveAssistant
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
      />

      <ThinkingModal
        isOpen={isThinkingOpen}
        onClose={() => setIsThinkingOpen(false)}
      />

      <MediaAnalysisModal
        isOpen={isMediaOpen}
        onClose={() => setIsMediaOpen(false)}
      />
    </div>
  );
};

export default App;