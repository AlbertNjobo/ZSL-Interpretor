export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface InterpretationResult {
  sign: string;
  confidence: number;
  explanation: string;
}

export interface Settings {
  apiKey: string;
  isDictionaryOpen: boolean;
  isSettingsOpen: boolean;
}

export interface ZSLLetter {
  letter: string;
  description: string;
  nuance: string;
}