import React, { useState, useRef } from 'react';
import { FileVideo, Image as ImageIcon, X, Upload, Loader2, Sparkles } from 'lucide-react';
import { analyzeMedia } from '../services/geminiService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const MediaAnalysisModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult("");
    }
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result as string;
        // Remove data:image/png;base64, prefix
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const base64Data = await convertToBase64(file);
      const analysis = await analyzeMedia(base64Data, file.type, prompt);
      setResult(analysis);
    } catch (e) {
      console.error(e);
      setResult("Error processing media.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult("");
    setPrompt("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl max-w-4xl w-full border border-slate-700 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-900/50 rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-100 flex items-center">
            {activeTab === 'image' ? <ImageIcon className="w-5 h-5 mr-2 text-blue-400" /> : <FileVideo className="w-5 h-5 mr-2 text-red-400" />}
            Media Analysis
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-700">
          <button 
            onClick={() => { setActiveTab('image'); reset(); }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'image' ? 'bg-slate-700 text-blue-400' : 'text-slate-400 hover:bg-slate-700/50'}`}
          >
            Image Analysis
          </button>
          <button 
            onClick={() => { setActiveTab('video'); reset(); }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'video' ? 'bg-slate-700 text-red-400' : 'text-slate-400 hover:bg-slate-700/50'}`}
          >
            Video Understanding
          </button>
        </div>
        
        <div className="p-6 flex flex-col md:flex-row gap-6 overflow-hidden h-full">
          {/* Left Column: Upload & Preview */}
          <div className="flex-1 flex flex-col min-h-0">
             {!file ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 border-2 border-dashed border-slate-600 rounded-xl flex flex-col items-center justify-center p-8 cursor-pointer hover:bg-slate-700/30 transition-colors"
                >
                  <Upload className="w-12 h-12 text-slate-500 mb-4" />
                  <p className="text-slate-400 font-medium">Click to upload {activeTab}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    {activeTab === 'image' ? 'JPG, PNG' : 'MP4, WebM (Max 50MB)'}
                  </p>
                </div>
             ) : (
               <div className="relative flex-1 bg-black rounded-xl overflow-hidden flex items-center justify-center border border-slate-700">
                 {activeTab === 'image' ? (
                   <img src={preview!} alt="Preview" className="max-w-full max-h-full object-contain" />
                 ) : (
                   <video src={preview!} controls className="max-w-full max-h-full" />
                 )}
                 <button 
                   onClick={reset}
                   className="absolute top-2 right-2 bg-black/60 p-2 rounded-full hover:bg-red-600 transition-colors"
                 >
                   <X className="w-4 h-4 text-white" />
                 </button>
               </div>
             )}
             <input 
               ref={fileInputRef}
               type="file" 
               accept={activeTab === 'image' ? "image/*" : "video/*"} 
               className="hidden" 
               onChange={handleFileChange} 
             />
          </div>

          {/* Right Column: Controls & Result */}
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
             <div className="mb-4">
               <label className="block text-sm font-medium text-slate-400 mb-2">Instructions (Optional)</label>
               <textarea 
                 value={prompt}
                 onChange={(e) => setPrompt(e.target.value)}
                 placeholder={activeTab === 'image' ? "Describe this sign..." : "What is happening in this video?"}
                 className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                 rows={3}
               />
             </div>

             <button
               onClick={handleAnalyze}
               disabled={!file || loading}
               className={`w-full py-3 rounded-lg font-bold flex items-center justify-center transition-colors shadow-lg ${
                 activeTab === 'image' 
                 ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                 : 'bg-red-600 hover:bg-red-700 text-white'
               } disabled:opacity-50 disabled:cursor-not-allowed`}
             >
               {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Sparkles className="w-5 h-5 mr-2" />}
               {loading ? "Analyzing..." : "Analyze Media"}
             </button>

             {result && (
               <div className="mt-4 p-4 bg-slate-900 border border-slate-700 rounded-lg flex-1 overflow-y-auto">
                 <h4 className="text-sm font-bold text-slate-300 mb-2 uppercase tracking-wide">Analysis Result</h4>
                 <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">{result}</p>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MediaAnalysisModal;