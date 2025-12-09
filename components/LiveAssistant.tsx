import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, X, Radio } from 'lucide-react';
import { LiveAudioManager } from '../services/liveAudio';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const LiveAssistant: React.FC<Props> = ({ isOpen, onClose }) => {
  const [status, setStatus] = useState<string>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const managerRef = useRef<LiveAudioManager | null>(null);

  useEffect(() => {
    if (isOpen) {
      managerRef.current = new LiveAudioManager();
    } else {
      handleDisconnect();
    }
    return () => {
      handleDisconnect();
    };
  }, [isOpen]);

  const handleConnect = async () => {
    setError(null);
    if (!managerRef.current) return;
    
    await managerRef.current.connect(
      (s) => setStatus(s),
      (e) => {
        setError("Connection failed. Please check permissions and try again.");
        setStatus("disconnected");
      }
    );
  };

  const handleDisconnect = () => {
    if (managerRef.current) {
      managerRef.current.disconnect();
    }
    setStatus("disconnected");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6">
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-2">
          ZSL Voice Tutor
        </h2>
        <p className="text-slate-400">Practice your signs with a live AI assistant</p>
      </div>

      <div className="relative">
        {/* Visualizer Ring */}
        {status === 'connected' && (
          <div className="absolute inset-0 rounded-full bg-purple-500/20 animate-ping" />
        )}
        
        {/* Main Button */}
        <button
          onClick={status === 'connected' ? handleDisconnect : handleConnect}
          className={`relative z-10 w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${
            status === 'connected' 
              ? 'bg-red-500 hover:bg-red-600 scale-110' 
              : 'bg-slate-700 hover:bg-slate-600'
          }`}
        >
          {status === 'connected' ? (
            <MicOff className="w-12 h-12 text-white" />
          ) : (
            <Mic className="w-12 h-12 text-white" />
          )}
        </button>
      </div>

      <div className="mt-8 h-8">
        {status === 'connecting' && (
          <div className="flex items-center text-yellow-400 animate-pulse">
            <Radio className="w-5 h-5 mr-2" />
            <span>Connecting to Gemini Live...</span>
          </div>
        )}
        {status === 'connected' && (
          <div className="flex items-center text-green-400">
            <Radio className="w-5 h-5 mr-2 animate-pulse" />
            <span>Live Session Active</span>
          </div>
        )}
        {status === 'disconnected' && (
          <span className="text-slate-500">Tap microphone to start</span>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-900/50 border border-red-800 rounded-lg text-red-200 text-sm max-w-sm text-center">
          {error}
        </div>
      )}
    </div>
  );
};

export default LiveAssistant;