import { GoogleGenAI, Type, Modality } from "@google/genai";
import { HandLandmark, InterpretationResult } from "../types";
import { GEMINI_MODEL_NAME, GEMINI_TTS_MODEL, GEMINI_THINKING_MODEL, GEMINI_MEDIA_MODEL } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

let lastCallTime = 0;
const THROTTLE_MS = 500;

const ASPECT_RATIO = 16/9; 

// --- Math Helpers ---

const dist = (p1: HandLandmark, p2: HandLandmark) => {
  const dx = (p1.x - p2.x) * ASPECT_RATIO;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx*dx + dy*dy);
};

// Calculate angle (degrees) at joint B
const calculateAngle = (a: HandLandmark, b: HandLandmark, c: HandLandmark) => {
    const v1 = { x: (a.x - b.x) * ASPECT_RATIO, y: a.y - b.y };
    const v2 = { x: (c.x - b.x) * ASPECT_RATIO, y: c.y - b.y };
    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
    let cos = dot / (mag1 * mag2);
    cos = Math.min(1, Math.max(-1, cos)); 
    return Math.acos(cos) * (180.0 / Math.PI);
};

// --- Geometric Engine ---

const getHandGeometry = (landmarks: HandLandmark[]) => {
  const wrist = landmarks[0];
  const indexMCP = landmarks[5];
  const middleMCP = landmarks[9];
  
  const scale = dist(wrist, middleMCP); // Hand size normalization
  if (scale === 0) return null;
  const normDist = (p1: HandLandmark, p2: HandLandmark) => dist(p1, p2) / scale;

  // 1. Orientation
  // Vector from Wrist to Middle MCP
  const dx = (middleMCP.x - wrist.x) * ASPECT_RATIO;
  const dy = (middleMCP.y - wrist.y); // Y increases downwards in screen coords
  
  let orientation = "UP";
  // Check angles. 0 is Right, 90 is Down, 180 is Left, 270 (-90) is Up
  const angleRad = Math.atan2(dy, dx);
  const angleDeg = angleRad * (180 / Math.PI); // -180 to 180
  
  if (angleDeg > -135 && angleDeg < -45) orientation = "UP";
  else if (angleDeg >= -45 && angleDeg < 45) orientation = "SIDE_RIGHT"; // G pointing right
  else if (angleDeg >= 45 && angleDeg < 135) orientation = "DOWN"; // P, Q
  else orientation = "SIDE_LEFT"; // G pointing left

  // 2. Finger States
  const getFingerState = (mcp: number, pip: number, tip: number) => {
    const angle = calculateAngle(landmarks[mcp], landmarks[pip], landmarks[tip]);
    if (angle > 160) return "EXTENDED_STRAIGHT";
    if (angle > 140) return "EXTENDED";
    if (angle > 90) return "CURVED_OPEN"; // Like C
    if (angle > 45) return "CURVED_CLOSED"; // Like E/O
    return "FOLDED";
  };

  const fingers = {
      index: getFingerState(5, 6, 8),
      middle: getFingerState(9, 10, 12),
      ring: getFingerState(13, 14, 16),
      pinky: getFingerState(17, 18, 20)
  };

  // 3. Thumb Details
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  
  // Aperture: Distance between Thumb Tip and Index Tip
  // Crucial for C (large) vs O (zero)
  const aperture = normDist(thumbTip, indexTip);
  let apertureState = "CLOSED";
  if (aperture > 0.4) apertureState = "OPEN_LARGE"; // C
  else if (aperture > 0.15) apertureState = "OPEN_SMALL";
  else apertureState = "TOUCHING"; // O or F

  // 4. Fist Logic (M, N, T, S, A, E)
  // Check Thumb Tip position relative to Finger Knuckles (MCPs)
  const dThumbIndexMCP = normDist(thumbTip, landmarks[5]);
  const dThumbMiddleMCP = normDist(thumbTip, landmarks[9]);
  const dThumbRingMCP = normDist(thumbTip, landmarks[13]);
  const dThumbPinkyMCP = normDist(thumbTip, landmarks[17]);
  
  // Distance to Finger PIPs (for S check - S crosses higher up)
  const dThumbMiddlePIP = normDist(thumbTip, landmarks[10]);

  let fistThumbPosition = "UNKNOWN";
  if (fingers.index === "FOLDED" && fingers.middle === "FOLDED") {
    // S: Thumb crosses OVER fingers (closer to PIPs/Tips than Bases)
    if (dThumbMiddlePIP < 0.35) fistThumbPosition = "CROSSING_FINGERS (S)";
    // T: Thumb tucked under Index (near Index MCP)
    else if (dThumbIndexMCP < 0.3) fistThumbPosition = "UNDER_INDEX (T)";
    // N: Thumb tucked under Middle (near Middle MCP)
    else if (dThumbMiddleMCP < 0.3) fistThumbPosition = "UNDER_MIDDLE (N)";
    // M: Thumb tucked under Ring/Pinky (near Ring MCP)
    else if (dThumbRingMCP < 0.3 || dThumbPinkyMCP < 0.3) fistThumbPosition = "UNDER_RING (M)";
    // A: Thumb on side of Index (Vertical) - usually high up
    else if (normDist(thumbTip, landmarks[6]) < 0.4) fistThumbPosition = "SIDE_INDEX_HIGH (A)";
    // E: Thumb curled, tips touching thumb
    else if (aperture < 0.25) fistThumbPosition = "TOUCHING_FINGERTIPS (E)";
  }

  // 5. Special Interaction
  const isIndexTouchingThumb = aperture < 0.2;
  const isMiddleTouchingThumb = normDist(thumbTip, landmarks[12]) < 0.25;

  return {
    orientation,
    fingers,
    apertureState,
    fistThumbPosition,
    interactions: {
      isIndexTouchingThumb,
      isMiddleTouchingThumb
    }
  };
};

export const interpretHand = async (landmarks: HandLandmark[]): Promise<InterpretationResult | null> => {
  const now = Date.now();
  if (now - lastCallTime < THROTTLE_MS) {
    return null;
  }
  
  lastCallTime = now;

  const geometry = getHandGeometry(landmarks);
  if (!geometry) return null;

  const systemInstruction = `
    You are an expert ZSL (Zimbabwe Sign Language) Interpreter.
    Identify the sign using the strict geometric rules below.
    
    # GEOMETRY ANALYSIS
    - **Orientation**: ${geometry.orientation}
    - **Fingers**: Index:${geometry.fingers.index}, Middle:${geometry.fingers.middle}, Ring:${geometry.fingers.ring}, Pinky:${geometry.fingers.pinky}
    - **Aperture (Thumb-Index Gap)**: ${geometry.apertureState}
    - **Fist Thumb Pos**: ${geometry.fistThumbPosition}

    # IDENTIFICATION RULES (PRIORITY ORDER)

    ### 1. THE FIST GROUP (Fingers FOLDED)
    *   **A**: Thumb is on the SIDE of the index finger.
    *   **S**: Thumb crosses OVER the curled fingers (like a punch).
    *   **T**: Thumb is tucked UNDER the Index finger (between Index & Middle).
    *   **N**: Thumb is tucked UNDER the Middle finger (between Middle & Ring).
    *   **M**: Thumb is tucked UNDER the Ring finger (between Ring & Pinky).
    *   **E**: Fingers are curled (not fully flat against palm), tips touching thumb. Thumb is low.

    ### 2. THE CURVED GROUP
    *   **C**: Orientation SIDE or UP. Index, Middle, Ring, Pinky CURVED_OPEN. Aperture OPEN_LARGE. (Hand looks like a C).
    *   **O**: Fingers CURVED_CLOSED. Tips meet thumb. Aperture TOUCHING. (Hand looks like an O).

    ### 3. THE EXTENDED GROUP
    *   **B**: All fingers EXTENDED & Together. Palm Open. Thumb tucked.
    *   **D**: Index EXTENDED. Thumb touches Middle Tip/Loop. (Looks like 'd' shape).
    *   **F**: Index & Thumb TOUCHING (Circle). Middle, Ring, Pinky EXTENDED & SPREAD.
    *   **I**: Pinky EXTENDED. Others FOLDED.
    *   **J**: Pinky EXTENDED + Motion (Context: if I shape, low confidence I, or J if traces J).
    *   **U**: Index & Middle EXTENDED & TOGETHER.
    *   **V**: Index & Middle EXTENDED & SPREAD.
    *   **W**: Index, Middle, Ring EXTENDED & SPREAD.
    *   **Y**: Thumb & Pinky EXTENDED. Others FOLDED.
    *   **L**: Index & Thumb EXTENDED (L shape).

    ### 4. ORIENTATION DEPENDENT
    *   **G**: Orientation SIDE. Index & Thumb point side (Parallel).
    *   **H**: Orientation SIDE. Index & Middle point side (Together).
    *   **P**: Orientation DOWN. Index Extended. Middle down/forward. (Like K but down).
    *   **Q**: Orientation DOWN. Index & Thumb point down. (Like G but down).
    *   **K**: Orientation UP. Index Extended. Middle Extended/Forward. Thumb inserted between Index/Middle base.

    # CONFLICT RESOLUTION
    - **D vs F**: F has Index touching Thumb. D has Middle touching Thumb.
    - **A vs S**: S thumb crosses in front. A thumb is on the side.
    - **C vs O**: C has a gap (Open). O is closed.

    # OUTPUT
    Return JSON only.
    { "sign": "Letter", "confidence": 0.0-1.0, "explanation": "Why?" }
  `;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_NAME,
      contents: [
        {
          role: "user",
          parts: [{ text: JSON.stringify(geometry) }]
        }
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sign: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            explanation: { type: Type.STRING }
          },
          required: ["sign", "confidence", "explanation"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as InterpretationResult;

  } catch (error) {
    console.error("Interpret Error:", error);
    return null;
  }
};

export const generateSpeech = async (text: string): Promise<AudioBuffer | null> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_TTS_MODEL,
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return await audioContext.decodeAudioData(bytes.buffer);
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};

export const askComplexQuestion = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_THINKING_MODEL,
      contents: prompt,
      config: { 
        thinkingConfig: { thinkingBudget: 32768 } // Max for 3-pro-preview
      } 
    });
    return response.text || "No response generated.";
  } catch (error) {
    console.error("Thinking Mode Error:", error);
    return "Error processing your deep query.";
  }
};

export const analyzeMedia = async (base64Data: string, mimeType: string, prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MEDIA_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: prompt || "Analyze this media and explain the sign language content, gestures, and meaning." }
          ]
        }
      ]
    });
    return response.text || "No analysis available.";
  } catch (error) {
    console.error("Media Analysis Error:", error);
    return "Error analyzing media. Ensure the file is supported and under 20MB.";
  }
};