
import React, { useState } from 'react';
import { sliceGridImage } from '../utils/imageUtils';
import { generateImage } from '../services/geminiService';
import AnimationPlayer from './AnimationPlayer';
import { ModelType } from '../types';

interface AnimationStudioProps {
  onSlicesCreated: (frames: string[]) => void;
  isGenerating: boolean;
  setIsGenerating: (val: boolean) => void;
  onShowKeyModal: () => void;
}

const AnimationStudio: React.FC<AnimationStudioProps> = ({ 
  onSlicesCreated, 
  isGenerating, 
  setIsGenerating,
  onShowKeyModal
}) => {
  const [frames, setFrames] = useState<string[]>([]);
  const [fps, setFps] = useState(12);
  const [localProcessing, setLocalProcessing] = useState(false);
  const [refImage, setRefImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<ModelType>('gemini-3-pro-image-preview');

  const handleRefImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setRefImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleManualGridUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLocalProcessing(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const result = await sliceGridImage(reader.result as string, 3, 3);
          setFrames(result);
          onSlicesCreated(result);
        } catch (err) {
          console.error("Slicing failed", err);
        } finally {
          setLocalProcessing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const generateTalkingAnimation = async () => {
    if (!refImage) return;
    
    if (selectedModel === 'gemini-3-pro-image-preview') {
      // @ts-ignore
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        onShowKeyModal();
        return;
      }
    }

    setIsGenerating(true);
    setError(null);
    try {
      // Prompt otimizado para estabilidade absoluta
      const talkingPrompt = `Create a professional 3x3 sprite sheet for animation based on this character.
Layout: A perfectly aligned 3x3 grid (9 frames total). No borders, no margins, and no padding between the squares. 
Animation: A fluid sequence of the mouth opening and closing.
STABILITY RULES:
1. The head, torso, and eyes must be in the EXACT SAME pixel position in every frame. 
2. Only the lower jaw and mouth move. 
3. The background and lighting must be 100% identical across all 9 cells.
4. Frames should be packed tightly so that when sliced, the character does not jump or jitter.
Aspect Ratio: 1:1 square grid. Output as a single high-quality image.`;

      const gridUrl = await generateImage(
        talkingPrompt,
        selectedModel,
        { aspectRatio: '1:1', imageSize: '1K' },
        refImage
      );

      // Agora cortamos com o algoritmo corrigido
      const resultFrames = await sliceGridImage(gridUrl, 3, 3);
      setFrames(resultFrames);
      onSlicesCreated(resultFrames);
    } catch (err: any) {
      if (err.message === "API_KEY_EXPIRED_OR_INVALID") {
        onShowKeyModal();
      } else {
        setError(err.message || "Failed to generate talking animation.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-slate-900/50 p-6 md:p-8 rounded-3xl border border-slate-800 shadow-2xl space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-100">
            <span className="p-1.5 bg-yellow-400 rounded-lg text-slate-950">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </span>
            Talking Sprites Studio
          </h2>
          <p className="text-sm text-slate-400 mt-1 font-medium">Convert static faces into talking animations.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-8">
          <div className="space-y-6 bg-slate-800/30 p-6 rounded-2xl border border-slate-700/30 shadow-lg">
            <div className="flex items-center justify-between">
               <label className="text-xs font-bold uppercase tracking-widest text-yellow-400 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-yellow-400 text-slate-950 flex items-center justify-center text-[11px] font-black">1</span>
                Upload Character
              </label>
            </div>
            
            <div className="space-y-4">
              {!refImage ? (
                <div className="relative group cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleRefImageUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  <div className="border-2 border-dashed border-slate-700 rounded-xl p-10 text-center group-hover:border-yellow-500/50 group-hover:bg-yellow-500/5 transition-all">
                    <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                      <svg className="w-6 h-6 text-slate-400 group-hover:text-yellow-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <p className="text-sm font-bold text-slate-200">Upload Character Face</p>
                    <p className="text-[10px] text-slate-500 mt-1">Best results with clear front-facing portraits</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-xl overflow-hidden border border-slate-700 aspect-square w-48 mx-auto shadow-2xl group ring-4 ring-yellow-400/10">
                    <img src={refImage} className="w-full h-full object-cover" alt="Source" />
                    <button 
                      onClick={() => setRefImage(null)}
                      className="absolute inset-0 bg-slate-950/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-bold gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      REMOVE IMAGE
                    </button>
                  </div>

                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-700">
                    <div className="flex justify-between items-center mb-2">
                       <span className="text-[10px] font-bold uppercase text-slate-500">Model</span>
                       <span className="text-[10px] font-bold uppercase text-yellow-500">Required for Quality</span>
                    </div>
                    <div className="flex p-1 bg-slate-950 rounded-lg border border-slate-800">
                      <button 
                        onClick={() => setSelectedModel('gemini-3-pro-image-preview')}
                        className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded transition-all ${selectedModel === 'gemini-3-pro-image-preview' ? 'bg-yellow-400 text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        Nano Banana Pro
                      </button>
                      <button 
                        onClick={() => setSelectedModel('gemini-2.5-flash-image')}
                        className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded transition-all ${selectedModel === 'gemini-2.5-flash-image' ? 'bg-yellow-400 text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        Flash (Fast)
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={generateTalkingAnimation}
                    disabled={isGenerating}
                    className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-yellow-500/20 ${
                      isGenerating 
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                      : 'bg-gradient-to-r from-yellow-400 to-yellow-300 text-slate-950 hover:scale-[1.02] active:scale-[0.98]'
                    }`}
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-slate-950/20 border-t-slate-950 rounded-full animate-spin"></div>
                        <span className="text-xs uppercase tracking-wider">Generating Sprites...</span>
                      </>
                    ) : (
                      <>
                        <span className="text-sm font-black uppercase tracking-tight">CONVERT IMAGE TO TALKING SPRITES</span>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      </>
                    )}
                  </button>
                </div>
              )}
              
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-[10px] text-center leading-relaxed animate-in fade-in">
                  {error}
                </div>
              )}
            </div>
          </div>

          <div className="text-center opacity-60 hover:opacity-100 transition-opacity">
            <p className="text-[10px] text-slate-500 mb-2">Have a sprite sheet already?</p>
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-full border border-slate-700 hover:border-slate-500 transition-colors">
              <input type="file" accept="image/*" onChange={handleManualGridUpload} className="hidden" />
              <span className="text-[10px] font-bold text-slate-300 uppercase">Slice Existing Grid</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col justify-center items-center min-h-[500px] bg-slate-900/80 rounded-[2.5rem] border border-slate-800 shadow-inner relative overflow-hidden">
          {(isGenerating || localProcessing) ? (
            <div className="flex flex-col items-center gap-8 p-8 relative z-10 animate-in fade-in duration-700">
              <div className="relative">
                <div className="w-32 h-32 border-4 border-yellow-400/5 border-t-yellow-400 rounded-full animate-spin duration-[3s]"></div>
                <div className="w-24 h-24 border-4 border-yellow-400/10 border-b-yellow-400 rounded-full animate-spin duration-[2s] absolute top-4 left-4"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex flex-col items-center">
                    <span className="text-2xl font-black text-yellow-400 tracking-tighter">NANO</span>
                    <span className="text-[10px] font-bold text-slate-500 tracking-[0.3em] ml-1">PROESSING</span>
                  </div>
                </div>
              </div>
              <div className="text-center space-y-2">
                <p className="text-slate-300 font-bold text-sm">Animating Character...</p>
                <p className="text-slate-600 text-xs">Generating 9 consistent frames</p>
              </div>
            </div>
          ) : frames.length > 0 ? (
            <div className="w-full h-full p-6 flex flex-col items-center animate-in zoom-in-95 duration-500">
               <div className="flex items-center justify-between w-full mb-6">
                  <div className="flex flex-col">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-400/80">Preview</label>
                  </div>
                  <div className="flex items-center gap-3 bg-slate-950 px-4 py-1.5 rounded-full border border-slate-800">
                    <span className="text-slate-400 text-[10px] font-mono font-bold w-12 text-right">{fps} FPS</span>
                    <input 
                      type="range" 
                      min="1" 
                      max="24" 
                      value={fps} 
                      onChange={(e) => setFps(parseInt(e.target.value))}
                      className="w-24 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-yellow-400"
                    />
                  </div>
               </div>
               
               <div className="flex-1 flex flex-col items-center justify-center w-full gap-8">
                 <AnimationPlayer frames={frames} fps={fps} />
                 
                 <div className="w-full">
                    <p className="text-[9px] font-bold text-slate-600 uppercase mb-2 tracking-wider ml-1">Sprite Sheet Layout</p>
                    <div className="grid grid-cols-9 gap-1 w-full p-2 bg-slate-950 rounded-xl border border-slate-900">
                        {frames.slice(0, 9).map((f, i) => (
                          <div key={i} className="relative aspect-square rounded overflow-hidden border border-slate-800 bg-slate-900 group/frame">
                            <img src={f} className="w-full h-full object-cover opacity-60 group-hover/frame:opacity-100 transition-opacity" alt="" />
                          </div>
                        ))}
                    </div>
                 </div>
               </div>
            </div>
          ) : (
            <div className="text-center p-12 relative z-10 opacity-40">
               <div className="w-24 h-24 bg-slate-800/50 rounded-3xl rotate-12 flex items-center justify-center mx-auto mb-6 border-2 border-slate-800 border-dashed">
                  <span className="text-4xl">😶</span>
               </div>
               <p className="text-slate-300 font-bold uppercase tracking-widest text-xs">No Animation Yet</p>
            </div>
          )}
          
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-400/10 to-transparent"></div>
        </div>
      </div>
    </div>
  );
};

export default AnimationStudio;
