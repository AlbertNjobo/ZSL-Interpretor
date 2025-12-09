import React, { useEffect, useState, useRef } from 'react';
import { Volume2, Trash2, Copy, Loader2, Mic, MicOff, MessageSquare } from 'lucide-react';
import { InterpretationResult } from '../types';
import { generateSpeech } from '../services/geminiService';

interface Props {
  currentResult: InterpretationResult | null;
}

const ConversationLog: React.FC<Props> = ({ currentResult }) => {
  const [sentence, setSentence] = useState<string>("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAutoSpeak, setIsAutoSpeak] = useState(false);
  
  const historyRef = useRef<string[]>([]); // Track last few signs for debounce
  const lastAddedRef = useRef<number>(0);
  
  // Auto-Speak Refs
  const lastSpokenLengthRef = useRef<number>(0);
  const autoSpeakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Debounce Configuration
  const CONSISTENCY_THRESHOLD = 3; // Needs to see the same sign 3 times
  const COOLDOWN_MS = 1500; // Wait 1.5s before adding the same letter again

  // 1. Sign Detection Logic
  useEffect(() => {
    if (!currentResult) return;

    const newSign = currentResult.sign;
    
    // Add to history buffer (keep last N)
    historyRef.current.push(newSign);
    if (historyRef.current.length > CONSISTENCY_THRESHOLD) {
      historyRef.current.shift();
    }

    // Check consistency
    const isConsistent = historyRef.current.length === CONSISTENCY_THRESHOLD && 
                         historyRef.current.every(s => s === newSign);

    if (isConsistent) {
      const now = Date.now();
      // Prevent rapid repetition of the same letter unless cooldown passed
      const lastChar = sentence.slice(-1);
      
      if (newSign !== lastChar || (now - lastAddedRef.current > COOLDOWN_MS)) {
        setSentence(prev => prev + newSign);
        lastAddedRef.current = now;
        // Clear history to require fresh detection for next char
        historyRef.current = []; 
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentResult]);

  // 2. Auto-Speak Logic
  useEffect(() => {
    // If disabled, just sync the cursor so we don't blast old text when enabled later
    if (!isAutoSpeak) {
        lastSpokenLengthRef.current = sentence.length;
        return;
    }

    // Check if there is new text to speak
    if (sentence.length > lastSpokenLengthRef.current) {
        // Reset the timer if the user keeps signing
        if (autoSpeakTimerRef.current) clearTimeout(autoSpeakTimerRef.current);

        // Wait for a natural pause (2 seconds) before speaking
        autoSpeakTimerRef.current = setTimeout(() => {
            const textToSpeak = sentence.slice(lastSpokenLengthRef.current);
            if (textToSpeak.trim()) {
                speak(textToSpeak);
                // Move cursor to end
                lastSpokenLengthRef.current = sentence.length;
            }
        }, 2000);
    }
  }, [sentence, isAutoSpeak]);

  const speak = async (text: string) => {
    if (!text || isSpeaking) return;
    
    setIsSpeaking(true);
    try {
      const audioBuffer = await generateSpeech(text);
      if (audioBuffer) {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start(0);
        source.onended = () => setIsSpeaking(false);
      } else {
        setIsSpeaking(false);
      }
    } catch (e) {
      console.error("TTS Error", e);
      setIsSpeaking(false);
    }
  };

  const handleManualSpeak = () => {
    speak(sentence);
    // If manual speak reads the whole sentence, update cursor so auto-speak doesn't repeat it
    lastSpokenLengthRef.current = sentence.length;
  };

  const clear = () => {
    setSentence("");
    lastSpokenLengthRef.current = 0;
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 shadow-lg w-full max-w-4xl mx-auto mt-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-2">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Conversation Log</h3>
            {isAutoSpeak && (
                <span className="flex items-center px-2 py-0.5 rounded-full bg-blue-900/50 text-blue-400 text-[10px] font-mono border border-blue-800 animate-pulse">
                    AUTO-TTS ON
                </span>
            )}
        </div>
        <div className="flex items-center space-x-2">
          {/* Auto Speak Toggle */}
          <button 
            onClick={() => setIsAutoSpeak(!isAutoSpeak)}
            className={`flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isAutoSpeak 
                ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-md' 
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
            title="Toggle Auto Text-to-Speech"
          >
            {isAutoSpeak ? <Mic className="w-4 h-4 mr-1.5" /> : <MicOff className="w-4 h-4 mr-1.5" />}
            {isAutoSpeak ? "Auto Voice On" : "Auto Voice Off"}
          </button>

          <div className="w-px h-6 bg-slate-700 mx-1"></div>

          <button onClick={handleManualSpeak} disabled={isSpeaking} className="p-2 hover:bg-slate-700 rounded-lg text-blue-400 transition-colors disabled:opacity-50" title="Speak All">
            {isSpeaking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button onClick={() => navigator.clipboard.writeText(sentence)} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 transition-colors" title="Copy">
            <Copy className="w-5 h-5" />
          </button>
          <button onClick={clear} className="p-2 hover:bg-slate-700 rounded-lg text-red-400 transition-colors" title="Clear">
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      <div className="bg-slate-900 rounded-lg p-4 min-h-[80px] border border-slate-800 flex items-center relative overflow-hidden group">
        {sentence ? (
          <p className="text-2xl text-slate-100 font-medium tracking-wide break-words w-full pr-12">
            {sentence}
          </p>
        ) : (
          <div className="flex items-center text-slate-600 italic">
            <MessageSquare className="w-5 h-5 mr-2 opacity-50" />
            <span>Recognized text will appear here...</span>
          </div>
        )}
        
        {/* Visualizer Bar (Decorative) */}
        {isSpeaking && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 animate-shimmer" />
        )}
      </div>
      
      <div className="mt-2 flex justify-between items-center text-xs text-slate-500">
        <span>
            {isAutoSpeak ? "Speaking automatically after pauses..." : "Manual speech mode"}
        </span>
        <span>Hold sign steady to add</span>
      </div>
    </div>
  );
};

export default ConversationLog;