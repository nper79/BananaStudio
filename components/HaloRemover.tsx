
import React, { useState, useRef, useEffect } from 'react';

interface HaloRemoverProps {
  onSave: (url: string) => void;
}

const HaloRemover: React.FC<HaloRemoverProps> = ({ onSave }) => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [erosion, setErosion] = useState(0);
  const [tolerance, setTolerance] = useState(20);
  const [targetColor, setTargetColor] = useState('#ffffff');
  const [smoothness, setSmoothness] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setSourceImage(event.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 255, g: 255, b: 255 };
  };

  const processImage = () => {
    if (!sourceImage || !canvasRef.current) return;
    setIsProcessing(true);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const target = hexToRgb(targetColor);
      
      // Step 1: Color Keying + Alpha Thresholding
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i+1];
        const b = data[i+2];
        const a = data[i+3];

        // Only process non-transparent pixels
        if (a > 0) {
          const dist = Math.sqrt(
            Math.pow(r - target.r, 2) +
            Math.pow(g - target.g, 2) +
            Math.pow(b - target.b, 2)
          );

          if (dist < tolerance) {
            data[i+3] = 0; // Remove pixel
          }
        }
      }
      ctx.putImageData(imageData, 0, 0);

      // Step 2: Alpha Erosion (Shrink edges)
      if (erosion > 0) {
        const erodedData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const sourceData = new Uint8ClampedArray(erodedData.data);
        const w = canvas.width;
        const h = canvas.height;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            if (sourceData[idx + 3] > 0) {
              // Check neighbors within erosion radius
              let shouldErode = false;
              for (let dy = -erosion; dy <= erosion; dy++) {
                for (let dx = -erosion; dx <= erosion; dx++) {
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                  const nidx = (ny * w + nx) * 4;
                  if (sourceData[nidx + 3] === 0) {
                    shouldErode = true;
                    break;
                  }
                }
                if (shouldErode) break;
              }
              if (shouldErode) erodedData.data[idx + 3] = 0;
            }
          }
        }
        ctx.putImageData(erodedData, 0, 0);
      }

      // Step 3: Feathering (Smooth edges)
      if (smoothness > 0) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.filter = `blur(${smoothness}px)`;
        ctx.drawImage(canvas, 0, 0);
        ctx.filter = 'none';
        ctx.globalCompositeOperation = 'source-over';
      }

      setIsProcessing(false);
    };
    img.src = sourceImage;
  };

  useEffect(() => {
    if (sourceImage) processImage();
  }, [sourceImage, erosion, tolerance, targetColor, smoothness]);

  return (
    <div className="bg-slate-900/50 p-6 md:p-8 rounded-3xl border border-slate-800 shadow-2xl space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-100">
            <span className="p-1.5 bg-emerald-500 rounded-lg text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </span>
            Halo Remover Pro
          </h2>
          <p className="text-sm text-slate-400 mt-1 font-medium">Limpagem cirúrgica de sprites e assets.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="space-y-6">
          <div className="bg-slate-800/30 p-6 rounded-2xl border border-slate-700/30 space-y-6">
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Settings</label>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-300">Alpha Erosion (Shrink)</span>
                  <span className="text-xs font-mono text-emerald-400">{erosion}px</span>
                </div>
                <input 
                  type="range" min="0" max="5" step="1" 
                  value={erosion} onChange={(e) => setErosion(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-300">Color Tolerance</span>
                  <span className="text-xs font-mono text-emerald-400">{tolerance}</span>
                </div>
                <input 
                  type="range" min="0" max="150" 
                  value={tolerance} onChange={(e) => setTolerance(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-300">Edge Smoothness</span>
                  <span className="text-xs font-mono text-emerald-400">{smoothness}px</span>
                </div>
                <input 
                  type="range" min="0" max="5" step="0.5" 
                  value={smoothness} onChange={(e) => setSmoothness(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div className="pt-2">
                <label className="text-xs text-slate-300 block mb-2">Target Halo Color</label>
                <div className="flex gap-2">
                  <input 
                    type="color" 
                    value={targetColor} 
                    onChange={(e) => setTargetColor(e.target.value)}
                    className="w-full h-10 bg-slate-900 border border-slate-700 rounded-lg cursor-pointer"
                  />
                  <button 
                    onClick={() => setTargetColor('#ffffff')}
                    className="px-3 bg-slate-900 border border-slate-700 rounded-lg text-[10px] font-bold hover:bg-slate-700"
                  >
                    RESET
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => canvasRef.current && onSave(canvasRef.current.toDataURL())}
              disabled={!sourceImage || isProcessing}
              className={`w-full py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 shadow-lg ${
                !sourceImage || isProcessing
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-500 text-white hover:bg-emerald-400 active:scale-95 shadow-emerald-500/20'
              }`}
            >
              SAVE CLEAN SPRITE
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-950/80 rounded-[2.5rem] border border-slate-800 shadow-inner flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden group">
            {sourceImage ? (
              <div className="p-8 w-full h-full flex flex-col items-center gap-6">
                <div className="relative">
                  {/* Checkerboard background for transparency preview */}
                  <div className="absolute inset-0 rounded-2xl bg-[url('https://www.transparenttextures.com/patterns/checkerboard.png')] opacity-10"></div>
                  <canvas 
                    ref={canvasRef} 
                    className="relative z-10 max-w-full h-auto rounded-2xl shadow-2xl border border-white/5"
                  />
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[10px] font-bold text-slate-500 hover:text-emerald-400 uppercase tracking-widest transition-colors"
                  >
                    Change Image
                  </button>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center p-12 text-center cursor-pointer hover:bg-emerald-500/5 transition-colors w-full h-full"
              >
                <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <svg className="w-10 h-10 text-slate-400 group-hover:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                </div>
                <p className="font-bold text-slate-300 uppercase tracking-widest">Upload Frame for Cleanup</p>
                <p className="text-xs text-slate-600 mt-2">Best for cleaning white edges after BG removal</p>
              </div>
            )}
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HaloRemover;
