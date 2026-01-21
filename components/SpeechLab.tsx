
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Character } from '../types';
import { decodeBase64, decodeAudioData } from '../utils/audioUtils';

const SpeechLab: React.FC = () => {
  const [activeCharacter, setActiveCharacter] = useState<Character | null>(null);
  const [textToSpeak, setTextToSpeak] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json.idle || !json.talking) {
          throw new Error("Estrutura JSON inválida. Certifica-te de que o ficheiro tem arrays 'idle' e 'talking'.");
        }
        
        setActiveCharacter({
          id: json.id || Date.now().toString(),
          name: json.name || "Character Loaded",
          idleFrames: json.idle,
          talkingFrames: json.talking
        });
      } catch (err: any) {
        alert("Erro ao carregar asset: " + err.message);
      }
    };
    reader.readAsText(file);
  };

  // Lógica de animação
  useEffect(() => {
    let lastUpdate = 0;
    const fps = isSpeaking ? 10 : 3; 
    const interval = 1000 / fps;

    const animate = (time: number) => {
      if (time - lastUpdate > interval && activeCharacter) {
        const frames = isSpeaking ? activeCharacter.talkingFrames : activeCharacter.idleFrames;
        setCurrentFrameIndex(prev => (prev + 1) % frames.length);
        lastUpdate = time;
      }
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isSpeaking, activeCharacter]);

  const handleSpeak = async () => {
    if (!textToSpeak.trim() || !activeCharacter) return;

    setIsGeneratingAudio(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: textToSpeak }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }
            }
          }
        }
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        
        const ctx = audioContextRef.current;
        const audioBuffer = await decodeAudioData(decodeBase64(base64Audio), ctx);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        
        source.onended = () => setIsSpeaking(false);
        
        setIsSpeaking(true);
        source.start();
      }
    } catch (err: any) {
      console.error("Erro no TTS:", err);
      const errorMsg = err?.message || JSON.stringify(err);
      alert("Falha ao gerar voz: " + errorMsg);
      setIsSpeaking(false);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-500">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-slate-900/50 p-6 rounded-3xl border border-slate-800 shadow-xl space-y-6">
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <span className="w-2 h-6 bg-orange-500 rounded-full"></span>
            Asset Loader
          </h3>
          
          <div className="space-y-4">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 rounded-2xl p-6 text-center hover:border-orange-500/50 hover:bg-orange-500/5 transition-all cursor-pointer group"
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept=".json" 
                className="hidden" 
              />
              <svg className="w-8 h-8 text-slate-500 mx-auto mb-2 group-hover:text-orange-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
              <p className="text-xs font-bold text-slate-300">CARREGAR ASSET JSON</p>
              <p className="text-[10px] text-slate-500 mt-1">Usa o ficheiro exportado do Video Slicer</p>
            </div>

            {activeCharacter && (
              <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl animate-in slide-in-from-top-2">
                 <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-1">Asset Ativo</p>
                 <p className="text-sm font-bold text-white mb-2">{activeCharacter.name}</p>
                 <div className="flex gap-4">
                   <div className="flex-1">
                     <span className="text-[9px] text-slate-500 block">Idle Frames</span>
                     <span className="text-xs font-mono text-emerald-400">{activeCharacter.idleFrames.length}</span>
                   </div>
                   <div className="flex-1">
                     <span className="text-[9px] text-slate-500 block">Talking Frames</span>
                     <span className="text-xs font-mono text-yellow-400">{activeCharacter.talkingFrames.length}</span>
                   </div>
                 </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="lg:col-span-2">
        <div className="bg-slate-900/80 p-8 rounded-[2.5rem] border border-slate-800 shadow-2xl flex flex-col items-center min-h-[500px] relative overflow-hidden">
          {activeCharacter ? (
            <div className="w-full flex flex-col items-center gap-10">
              <div className="relative">
                <div className={`w-64 h-64 rounded-3xl overflow-hidden border-4 transition-all duration-300 shadow-2xl ${isSpeaking ? 'border-yellow-400 scale-105' : 'border-slate-800 opacity-90'}`}>
                   <img 
                    src={isSpeaking ? activeCharacter.talkingFrames[currentFrameIndex] : activeCharacter.idleFrames[currentFrameIndex]} 
                    className="w-full h-full object-cover" 
                    alt="Animator" 
                   />
                </div>
                {isSpeaking && (
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 flex gap-1 h-12 items-end">
                    {[1,2,3,4,5,6,7].map(i => (
                      <div key={i} className="w-1.5 bg-yellow-400 rounded-full animate-pulse" style={{ height: `${20 + Math.random() * 80}%`, animationDelay: `${i * 0.05}s` }}></div>
                    ))}
                  </div>
                )}
              </div>

              <div className="w-full max-w-lg space-y-4">
                <textarea 
                  value={textToSpeak}
                  onChange={(e) => setTextToSpeak(e.target.value)}
                  placeholder={`O que é que o ${activeCharacter.name} deve dizer?`}
                  className="w-full h-32 bg-slate-950 border border-slate-800 rounded-2xl p-4 text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-orange-500/30 resize-none transition-all shadow-inner"
                />
                
                <button
                  onClick={handleSpeak}
                  disabled={isSpeaking || isGeneratingAudio || !textToSpeak.trim()}
                  className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-3 shadow-xl ${
                    isSpeaking || isGeneratingAudio || !textToSpeak.trim()
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-50' 
                    : 'bg-gradient-to-r from-orange-500 to-yellow-500 text-slate-950 hover:scale-[1.02] active:scale-[0.98]'
                  }`}
                >
                  {isGeneratingAudio ? "SINTETIZANDO..." : isSpeaking ? "FALANDO..." : "FALAR TEXTO"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-12 opacity-30 mt-20">
               <div className="w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center mb-6">
                 <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
               </div>
               <p className="font-bold uppercase tracking-widest">Aguardando Asset</p>
               <p className="text-xs mt-2">Carrega o ficheiro JSON gerado no Video Slicer.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpeechLab;
