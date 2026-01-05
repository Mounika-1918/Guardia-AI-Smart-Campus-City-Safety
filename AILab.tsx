
import React, { useState, useRef } from 'react';
import { Image, Video, Wand2, Loader2, Download, RefreshCw, Layers, AlertCircle } from 'lucide-react';
import { generateImage, editImage, generateVideo } from '../services/geminiService';
import { AspectRatio } from '../types';

const AILab: React.FC = () => {
  const [activeTool, setActiveTool] = useState<'gen' | 'edit' | 'video'>('gen');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [videoAspectRatio, setVideoAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async () => {
    if (!prompt) return;

    // Premium models check
    if (activeTool === 'gen' || activeTool === 'video') {
      const aistudio = (window as any).aistudio;
      if (aistudio && !(await aistudio.hasSelectedApiKey())) {
        await aistudio.openSelectKey();
        // Proceeding after triggering key selection per race condition instructions
      }
    }

    if (activeTool === 'edit' && !selectedImage) {
      alert("Please upload a source image first to edit.");
      return;
    }

    setLoading(true);
    try {
      if (activeTool === 'gen') {
        const url = await generateImage(prompt, aspectRatio);
        setResultUrl(url);
      } else if (activeTool === 'edit') {
        if (!selectedImage) throw new Error("Select an image first");
        const url = await editImage(prompt, selectedImage);
        setResultUrl(url);
      } else if (activeTool === 'video') {
        const url = await generateVideo(prompt, videoAspectRatio, selectedImage || undefined);
        setResultUrl(url);
      }
    } catch (e: any) {
      console.error(e);
      const errorMessage = e.message || "";
      
      if (errorMessage.includes("Requested entity was not found") || errorMessage.includes("404")) {
        alert("The model was not found. Please ensure you have selected a valid API key with billing enabled from a paid project.");
        await (window as any).aistudio?.openSelectKey();
      } else if (errorMessage.includes("permission") || errorMessage.includes("403")) {
        alert("Permission denied. Your API key might not have access to this premium model. Please select a paid project API key.");
        await (window as any).aistudio?.openSelectKey();
      } else {
        alert("AI Task Failed: " + errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setSelectedImage(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-wrap gap-4 mb-8">
          <button 
            onClick={() => setActiveTool('gen')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${activeTool === 'gen' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
          >
            <Image size={18} /> Image Gen
          </button>
          <button 
            onClick={() => setActiveTool('edit')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${activeTool === 'edit' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
          >
            <Wand2 size={18} /> Image Edit
          </button>
          <button 
            onClick={() => setActiveTool('video')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${activeTool === 'video' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
          >
            <Video size={18} /> Veo Video
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-500 uppercase mb-2">Prompt</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={activeTool === 'gen' ? "Describe the image to create..." : activeTool === 'edit' ? "e.g., Change the lighting to sunset" : "Describe the motion for your safety video..."}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none h-32 resize-none"
              />
            </div>

            {(activeTool === 'edit' || activeTool === 'video') && (
              <div>
                <label className="block text-sm font-bold text-slate-500 uppercase mb-2">
                  {activeTool === 'edit' ? 'Source Image (Required)' : 'Reference Image (Optional)'}
                </label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer hover:border-blue-400 transition-colors bg-slate-50 ${activeTool === 'edit' && !selectedImage ? 'border-orange-300' : 'border-slate-200'}`}
                >
                  {selectedImage ? (
                    <div className="relative group">
                      <img src={selectedImage} alt="Preview" className="h-32 mx-auto rounded-lg object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-lg transition-opacity text-white text-xs font-bold">Change Image</div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-4 text-slate-400">
                      <Layers size={32} />
                      <span className="mt-2 text-xs font-bold">Upload Image</span>
                      {activeTool === 'edit' && <p className="text-[10px] text-orange-500 mt-1 flex items-center gap-1"><AlertCircle size={10} /> Image required for editing</p>}
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" hidden onChange={handleFileChange} accept="image/*" />
                </div>
              </div>
            )}

            {activeTool === 'gen' && (
              <div>
                <label className="block text-sm font-bold text-slate-500 uppercase mb-2">Aspect Ratio</label>
                <select 
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                >
                  {["1:1", "3:4", "4:3", "9:16", "16:9", "2:3", "3:2", "21:9"].map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <p className="mt-2 text-[10px] text-slate-400 font-medium">Gemini 3 Pro Image generation requires a paid API key.</p>
              </div>
            )}

            {activeTool === 'video' && (
              <div>
                <label className="block text-sm font-bold text-slate-500 uppercase mb-2">Video Ratio</label>
                <div className="flex gap-2">
                  {['16:9', '9:16'].map(r => (
                    <button 
                      key={r}
                      onClick={() => setVideoAspectRatio(r as any)}
                      className={`flex-1 p-2 rounded-lg font-bold text-sm border ${videoAspectRatio === r ? 'bg-blue-50 border-blue-500 text-blue-600' : 'border-slate-200 text-slate-500'}`}
                    >
                      {r === '16:9' ? 'Landscape' : 'Portrait'} ({r})
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-slate-400 font-medium italic">Veo 3.1 generation can take up to 2-3 minutes. Don't close the tab.</p>
              </div>
            )}

            <button 
              onClick={handleGenerate}
              disabled={loading || !prompt}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={20} />
                  <span>Start Generation</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center min-h-[400px] p-4 relative">
            {resultUrl ? (
              <div className="w-full h-full space-y-4 animate-in fade-in zoom-in duration-500">
                {activeTool === 'video' ? (
                  <video src={resultUrl} controls className="w-full rounded-xl shadow-lg border border-white" />
                ) : (
                  <img src={resultUrl} alt="Result" className="w-full rounded-xl shadow-lg border border-white object-contain" />
                )}
                <div className="flex justify-center gap-4">
                  <a 
                    href={resultUrl} 
                    download={`guardia-${activeTool}-${Date.now()}`} 
                    className="flex items-center justify-center gap-2 text-blue-600 font-bold hover:underline bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-100"
                  >
                    <Download size={18} /> Download Asset
                  </a>
                </div>
              </div>
            ) : (
              <div className="text-slate-400 text-center p-8">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <Wand2 size={24} className="text-slate-300" />
                </div>
                <p className="font-bold text-slate-800">No content generated yet</p>
                <p className="text-xs text-slate-500 mt-2 max-w-[200px] mx-auto italic">
                  {activeTool === 'gen' ? "Imagine a futuristic safe city layout..." : 
                   activeTool === 'edit' ? "Upload a photo to enhance visibility or add labels." : 
                   "Create dynamic safety training animations with Veo."}
                </p>
              </div>
            )}
            {loading && activeTool === 'video' && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-8 text-center">
                 <Loader2 className="animate-spin text-blue-600 mb-4" size={48} />
                 <h4 className="font-bold text-slate-800 text-lg">Veo is generating your video</h4>
                 <p className="text-sm text-slate-500 mt-2 max-w-xs">This takes a few minutes as the AI models high-quality motion and lighting.</p>
                 <div className="mt-8 w-full max-w-xs bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 animate-pulse w-[60%]"></div>
                 </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AILab;
