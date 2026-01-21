
export type ModelType = 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview';
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
export type ImageSize = '1K' | '2K' | '4K';

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  model: ModelType | 'manual-slice' | 'animation-frame' | 'video-frame';
  timestamp: number;
  isSlice?: boolean;
  tag?: 'idle' | 'talking';
}

export interface Character {
  id: string;
  name: string;
  idleFrames: string[];
  talkingFrames: string[];
}

export interface SpriteAnimation {
  id: string;
  frames: string[];
  fps: number;
  timestamp: number;
  originalName: string;
}

export interface GenerationConfig {
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
}
