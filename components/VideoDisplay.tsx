import React, { useRef, useEffect, useState } from 'react';
import { Camera, RefreshCw, Video, VideoOff } from 'lucide-react';
import { initializeHandDetection, detectHands } from '../services/handDetection';
import { interpretHand } from '../services/geminiService';
import { HandLandmark, InterpretationResult } from '../types';
import { HAND_CONNECTIONS } from '../constants';

interface VideoDisplayProps {
  onInterpretation: (result: InterpretationResult) => void;
}

const HISTORY_LENGTH = 3; // Frames to average

const VideoDisplay: React.FC<VideoDisplayProps> = ({ onInterpretation }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true); // User preference
  const [loading, setLoading] = useState(true);
  
  const requestRef = useRef<number>(0);
  const processingRef = useRef<boolean>(false); // Track if an API call is in flight
  const landmarkHistoryRef = useRef<any[][]>([]); // History for stabilization

  useEffect(() => {
    initializeHandDetection().then(() => {
       setLoading(false);
       if (cameraEnabled) {
         startCamera();
       }
    });

    return () => {
      stopCamera();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Effect to react to toggle
  useEffect(() => {
    if (cameraEnabled && !isCameraActive && !loading) {
      startCamera();
    } else if (!cameraEnabled && isCameraActive) {
      stopCamera();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraEnabled]);

  const startCamera = async () => {
    try {
      // Stop any existing stream first
      stopCamera();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 1280,
          height: 720,
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadeddata = () => {
           setIsCameraActive(true);
           predictWebcam();
        };
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
      setIsCameraActive(false);
      alert("Could not access camera. Please allow permissions.");
    }
  };

  const stopCamera = () => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    
    // Clear canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const predictWebcam = () => {
    if (!videoRef.current || !canvasRef.current || !isCameraActive) return;

    // Double check if video is actually playing and has dimensions
    if (videoRef.current.videoWidth === 0 || videoRef.current.paused || videoRef.current.ended) {
        requestRef.current = requestAnimationFrame(predictWebcam);
        return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    // Detect hands
    const startTimeMs = performance.now();
    const result = detectHands(video, startTimeMs);

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (result && result.landmarks && result.landmarks.length > 0) {
      const rawLandmarks = result.landmarks[0]; // Primary hand

      // Stabilization: Add to history
      landmarkHistoryRef.current.push(rawLandmarks);
      if (landmarkHistoryRef.current.length > HISTORY_LENGTH) {
        landmarkHistoryRef.current.shift();
      }

      // Calculate Average for Primary Hand
      const smoothedLandmarks = rawLandmarks.map((_, pointIndex) => {
        let sumX = 0, sumY = 0, sumZ = 0;
        const historySize = landmarkHistoryRef.current.length;
        
        for (let i = 0; i < historySize; i++) {
          const frame = landmarkHistoryRef.current[i];
          sumX += frame[pointIndex].x;
          sumY += frame[pointIndex].y;
          sumZ += frame[pointIndex].z || 0;
        }

        return {
          x: sumX / historySize,
          y: sumY / historySize,
          z: sumZ / historySize
        };
      });

      // Use smoothed landmarks for the primary hand, raw for others
      const handsToDisplay = [smoothedLandmarks, ...result.landmarks.slice(1)];

      // Draw ALL detected hands
      for (const landmarks of handsToDisplay) {
        drawHand(ctx, landmarks, canvas.width, canvas.height);
      }

      // Check if we should trigger an interpretation
      if (!processingRef.current) {
        processingRef.current = true;
        
        interpretHand(smoothedLandmarks as unknown as HandLandmark[])
          .then((interpretation) => {
            if (interpretation) {
              onInterpretation(interpretation);
            }
          })
          .catch((err) => {
             console.error("Interpretation loop error:", err);
          })
          .finally(() => {
            processingRef.current = false;
          });
      }
    } else {
      landmarkHistoryRef.current = [];
    }

    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  const drawHand = (ctx: CanvasRenderingContext2D, landmarks: any[], width: number, height: number) => {
    ctx.strokeStyle = '#00f2ff';
    ctx.lineWidth = 3;

    for (const connection of HAND_CONNECTIONS) {
      const start = landmarks[connection[0]];
      const end = landmarks[connection[1]];
      
      ctx.beginPath();
      ctx.moveTo(start.x * width, start.y * height);
      ctx.lineTo(end.x * width, end.y * height);
      ctx.stroke();
    }

    ctx.fillStyle = '#ff004d';
    for (const landmark of landmarks) {
      ctx.beginPath();
      ctx.arc(landmark.x * width, landmark.y * height, 4, 0, 2 * Math.PI);
      ctx.fill();
    }
  };

  return (
    <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-black border border-slate-700 aspect-video w-full max-w-2xl mx-auto group">
      {/* Loading State */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-400 z-10 bg-black/50">
          <RefreshCw className="animate-spin w-8 h-8 mr-2" />
          <span>Initializing Vision...</span>
        </div>
      )}
      
      {/* Camera Off State */}
      {!loading && !cameraEnabled && (
         <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 z-10 bg-slate-900/90">
           <Camera className="w-16 h-16 mb-4 opacity-50" />
           <p className="text-lg font-medium">Camera is disabled</p>
           <button 
             onClick={() => setCameraEnabled(true)}
             className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center"
           >
             <Video className="w-4 h-4 mr-2" />
             Turn On
           </button>
         </div>
      )}

      {/* Waiting for stream */}
      {cameraEnabled && !isCameraActive && !loading && (
         <div className="absolute inset-0 flex items-center justify-center text-slate-500 z-10">
           <RefreshCw className="animate-spin w-8 h-8 mr-2" />
           <p>Starting camera...</p>
         </div>
      )}

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 transition-opacity duration-500 ${isCameraActive ? 'opacity-100' : 'opacity-0'}`}
      />
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none"
      />

      {/* Controls Overlay */}
      <div className="absolute bottom-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setCameraEnabled(!cameraEnabled)}
          className={`p-3 rounded-full shadow-lg transition-all ${cameraEnabled ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-green-600 hover:bg-green-700 text-white'}`}
          title={cameraEnabled ? "Stop Camera" : "Start Camera"}
        >
          {cameraEnabled ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

export default VideoDisplay;