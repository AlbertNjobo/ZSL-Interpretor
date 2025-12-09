import { GoogleGenAI, LiveServerMessage, Modality, Blob } from "@google/genai";
import { GEMINI_LIVE_MODEL } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Audio Encoding/Decoding Helpers ---

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Live Audio Manager ---

export class LiveAudioManager {
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private outputNode: GainNode | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private activeSession: any = null; 
  
  public isConnected = false;

  async connect(onStatus: (status: string) => void, onError: (err: any) => void) {
    if (this.isConnected) return;

    try {
      // 1. Setup Audio Contexts
      // Note: We request 16000 sample rate for input to match Gemini model requirements
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      // Ensure contexts are running (vital for some browsers)
      await this.inputAudioContext.resume();
      await this.outputAudioContext.resume();

      this.outputNode = this.outputAudioContext.createGain();
      this.outputNode.connect(this.outputAudioContext.destination);

      // 2. Setup Input Stream
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      onStatus("connecting");

      // 3. Connect to Gemini Live
      const sessionPromise = ai.live.connect({
        model: GEMINI_LIVE_MODEL,
        callbacks: {
          onopen: () => {
            onStatus("connected");
            this.isConnected = true;

            // Setup Input Processing
            if (!this.inputAudioContext || !this.stream) return;
            
            this.source = this.inputAudioContext.createMediaStreamSource(this.stream);
            this.processor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
            
            this.processor.onaudioprocess = (e) => {
              if (!this.isConnected) return; 

              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            this.source.connect(this.processor);
            this.processor.connect(this.inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && this.outputAudioContext && this.outputNode) {
              // Sync start time
              this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
              
              const audioBytes = decode(base64Audio);
              const audioBuffer = await decodeAudioData(audioBytes, this.outputAudioContext, 24000, 1);
              
              const source = this.outputAudioContext.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(this.outputNode);
              source.addEventListener('ended', () => {
                this.sources.delete(source);
              });

              source.start(this.nextStartTime);
              this.nextStartTime += audioBuffer.duration;
              this.sources.add(source);
            }

            if (message.serverContent?.interrupted) {
              this.sources.forEach(source => source.stop());
              this.sources.clear();
              this.nextStartTime = 0;
            }
          },
          onclose: () => {
            if (this.isConnected) {
              onStatus("disconnected");
              this.disconnect();
            }
          },
          onerror: (e) => {
            console.error("Live API Error:", e);
            onError(e);
            this.disconnect();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: "You are a helpful ZSL (Zimbabwe Sign Language) learning assistant. Encourage the user to practice signs. Be brief and friendly.",
        },
      });

      this.activeSession = await sessionPromise;

    } catch (error) {
      console.error("Connection failed:", error);
      onError(error);
      this.disconnect();
    }
  }

  disconnect() {
    this.isConnected = false;
    
    // Attempt to close session if method exists (some SDK versions support it)
    if (this.activeSession && typeof this.activeSession.close === 'function') {
        try {
            this.activeSession.close();
        } catch(e) { /* ignore */ }
    }
    this.activeSession = null;

    // Stop Microphone
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    // Stop Processing Nodes
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }

    // Stop Output Sources
    this.sources.forEach(source => source.stop());
    this.sources.clear();
    this.nextStartTime = 0;

    // Close Contexts
    if (this.inputAudioContext && this.inputAudioContext.state !== 'closed') {
      this.inputAudioContext.close();
      this.inputAudioContext = null;
    }
    if (this.outputAudioContext && this.outputAudioContext.state !== 'closed') {
      this.outputAudioContext.close();
      this.outputAudioContext = null;
    }
    this.outputNode = null;
  }
}