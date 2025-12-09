import { ZSLLetter } from './types';

export const GEMINI_MODEL_NAME = 'gemini-2.5-flash';
export const GEMINI_LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';
export const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
export const GEMINI_THINKING_MODEL = 'gemini-3-pro-preview';
export const GEMINI_MEDIA_MODEL = 'gemini-3-pro-preview';

export const ZSL_ALPHABET: ZSLLetter[] = [
  { letter: 'A', description: 'Fist with thumb on the side.', nuance: 'Thumb must be upright on the side of the index finger.' },
  { letter: 'B', description: 'Open palm, fingers together, thumb tucked in.', nuance: 'Fingers straight up.' },
  { letter: 'C', description: 'Hand forms a C shape.', nuance: 'Fingers and thumb curved.' },
  { letter: 'D', description: 'Index finger pointing up, others touching thumb.', nuance: 'Forms a loop with thumb and fingers.' },
  { letter: 'E', description: 'Fingers curled down touching thumb.', nuance: 'Not a fist, fingertips touch thumb tip.' },
  { letter: 'F', description: 'Index and thumb touching (OK sign), others spread.', nuance: 'Remaining three fingers spread out.' },
  { letter: 'G', description: 'Index finger and thumb pointing parallel sideways.', nuance: 'Like a pinching motion but static.' },
  { letter: 'H', description: 'Index and middle finger together pointing sideways.', nuance: 'Horizontal orientation.' },
  { letter: 'I', description: 'Pinky finger up, fist closed.', nuance: 'Only pinky extended.' },
  { letter: 'J', description: 'Pinky finger traces a J.', nuance: 'Motion required usually, but static pose is "I".' },
  { letter: 'K', description: 'Index up, middle finger forward, thumb between.', nuance: 'Key nuance: thumb rests on middle phalanx of middle finger.' },
  { letter: 'L', description: 'Index and thumb form an L shape.', nuance: '90 degree angle.' },
  { letter: 'M', description: 'Three fingers draped over thumb.', nuance: 'Thumb peeking through ring finger.' },
  { letter: 'N', description: 'Two fingers draped over thumb.', nuance: 'Thumb peeking through middle finger.' },
  { letter: 'O', description: 'Fingertips meet thumb tip.', nuance: 'Forms a circle.' },
  { letter: 'P', description: 'Index pointing forward, middle down.', nuance: 'Like K but pointing down.' },
  { letter: 'Q', description: 'Index and thumb pointing down.', nuance: 'Like G but downwards.' },
  { letter: 'R', description: 'Index and middle fingers crossed.', nuance: 'Middle finger over index.' },
  { letter: 'S', description: 'Fist with thumb in front of fingers.', nuance: 'Thumb crosses over the curled fingers.' },
  { letter: 'T', description: 'Fist with thumb tucked under index finger.', nuance: 'Thumb is between index and middle knuckle.' },
  { letter: 'U', description: 'Index and middle fingers up together.', nuance: 'Fingers touching.' },
  { letter: 'V', description: 'Index and middle fingers up spread.', nuance: 'V shape.' },
  { letter: 'W', description: 'Three fingers up spread.', nuance: 'Index, middle, ring spread.' },
  { letter: 'X', description: 'Index finger hooked.', nuance: 'Curved index finger.' },
  { letter: 'Y', description: 'Thumb and pinky out, others curled.', nuance: 'Hang loose sign.' },
  { letter: 'Z', description: 'Index finger traces a Z.', nuance: 'Dynamic sign.' },
];

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // Index
  [0, 9], [9, 10], [10, 11], [11, 12], // Middle
  [0, 13], [13, 14], [14, 15], [15, 16], // Ring
  [0, 17], [17, 18], [18, 19], [19, 20] // Pinky
];