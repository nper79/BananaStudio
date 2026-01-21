
import React, { useState, useRef } from 'react';
import { extractFramesFromVideo } from '../utils/videoUtils';

interface VideoSlicerProps {
  onFramesExtracted: (frames: { url: string, tag?: 'idle' | 'talking' }[]) => void;
}

interface FrameSelection {
  url: string;
  tag?: 'idle' | 'talking';
}

const VideoSlicer: React.FC<VideoSlicerProps> = ({ onFramesExtracted }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [frameCount, setFrameCount] = useState(12);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [extractedFrames, setExtractedFrames] = useState<FrameSelection[]>([]);
  const [assetName, setAssetName] = useState('BananaCharacter_1');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
      setProgress(0);
      setExtractedFrames([]);
    }
  };

  const handleProcess = async () => {
    if (!videoFile) return;
    setIsProcessing(true);
    try {
      const urls = await extractFramesFromVideo(videoFile, frameCount, (p) => setProgress(p));
      setExtractedFrames(urls.map(url => ({ url })));
    } catch (err) {
      console.error(err);
      alert("Erro ao processar vídeo.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleTag = (index: number) => {
    setExtractedFrames(prev => prev.map((f, i) => {
      if (i !== index) return f;
      const nextTag = f.tag === undefined ? 'idle' : f.tag === 'idle' ? 'talking' : undefined;
      return { ...f, tag: nextTag };
    }));
  };

  const handleExportJSON = () => {
    const idle = extractedFrames.filter(f => f.tag === 'idle').map(f => f.url);
    const talking = extractedFrames.filter(f => f.tag === 'talking').map(f => f.url);

    if (idle.length === 0 && talking.length === 0) {
      alert("Marca pelo menos alguns frames como Idle ou Talking antes de exportar!");
      return;
    }

    const assetData = {
      name: assetName,
      timestamp: Date.now(),
      idle: idle,
      talking: talking
    };

    const blob = new Blob([JSON.stringify(assetData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${assetName.replace(/\s+/g, '_')}_asset.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-slate-900/50 p-6 md:p-8 rounded-3xl border border-slate-800 shadow-2xl space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-100">
            <span className="p-1.5 bg-blue-500 rounded-lg text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
              </svg>
            </span>
            Video Slicer & Asset Exporter
          </h2>
          <p className="text-sm text-slate-400 mt-1 font-medium">Extraia frames e exporte como ficheiro JSON para o Speech Lab.</p>
        </div>
      </div>

      {extractedFrames.length > 0 ? (
        <div className="space-y-6 animate-in zoom-in-95">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div className="w-full md:w-auto">
              <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Nome do Asset</label>
              <input 
                type="text" 
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                className="w-full md:w-64 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex gap-3 w-full md:w-auto">
              <button 
                onClick={() => setExtractedFrames([])}
                className="flex-1 md:flex-none border border-slate-700 text-slate-400 px-6 py-2 rounded-xl font-bold text-xs hover:bg-slate-800 transition-all"
              >
                VOLTAR
              </button>
              <button 
                onClick={handleExportJSON}
                className="flex-1 md:flex-none bg-blue-500 hover:bg-blue-400 text-white px-6 py-2 rounded-xl font-bold text-xs transition-all shadow-lg shadow-blue-500/20 active:scale-95 flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                DOWNLOAD ASSET (.JSON)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[400px] overflow-y-auto p-2 bg-slate-950/50 rounded-2xl border border-slate-800">
            {extractedFrames.map((frame, idx) => (
              <div 
                key={idx} 
                onClick={() => toggleTag(idx)}
                className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all group ${
                  frame.tag === 'idle' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 
                  frame.tag === 'talking' ? 'border-yellow-400 ring-2 ring-yellow-400/20' : 
                  'border-slate-800 hover:border-slate-600'
                }`}
              >
                <img src={frame.url} className="w-full h-full object-cover" alt="" />
                
                {frame.tag && (
                  <div className={`absolute top-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase shadow-lg ${
                    frame.tag === 'idle' ? 'bg-emerald-500 text-white' : 'bg-yellow-400 text-slate-950'
                  }`}>
                    {frame.tag}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : !videoFile ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-700 rounded-2xl p-12 text-center hover:border-blue-500/50 hover:bg-blue-500/5 transition-all cursor-pointer group"
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="video/*" 
            className="hidden" 
          />
          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
            <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2-2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-slate-200 font-bold">Clique para carregar um vídeo</p>
          <p className="text-xs text-slate-500 mt-2">Extraia frames para criar o seu JSON de animação</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="relative aspect-video max-w-xl mx-auto rounded-xl overflow-hidden border border-slate-700 bg-black">
            <video src={videoPreview!} className="w-full h-full" controls />
          </div>

          <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700 space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-bold text-slate-300">Quantidade de Frames</label>
              <span className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded">{frameCount} frames</span>
            </div>
            <input 
              type="range" 
              min="2" 
              max="60" 
              value={frameCount} 
              onChange={(e) => setFrameCount(parseInt(e.target.value))}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            
            <button
              onClick={handleProcess}
              disabled={isProcessing}
              className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                isProcessing 
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                : 'bg-blue-500 text-white hover:bg-blue-400 active:scale-[0.98]'
              }`}
            >
              {isProcessing ? (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  <span>Processando ({progress}%)...</span>
                </div>
              ) : (
                "PROCESSAR VÍDEO PARA CURADORIA"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoSlicer;
