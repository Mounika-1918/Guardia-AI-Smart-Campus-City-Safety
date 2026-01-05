
import React, { useState } from 'react';
import { Search, MapPin, Send, Loader2, Globe, ExternalLink, Bot } from 'lucide-react';
import { searchSafetyInfo, findNearbySafety } from '../services/geminiService';

const SafetyAgent: React.FC = () => {
  const [messages, setMessages] = useState<{ role: 'user' | 'bot', text: string, links?: any[] }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [tool, setTool] = useState<'search' | 'maps'>('search');

  const handleSend = async () => {
    if (!input) return;
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      let result;
      if (tool === 'search') {
        result = await searchSafetyInfo(userMsg);
      } else {
        result = await findNearbySafety(userMsg);
      }
      setMessages(prev => [...prev, { role: 'bot', text: result.text, links: result.links }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'bot', text: "Error fetching safety data." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[700px] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg text-white">
            <Bot size={20} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Safety Intelligence Hub</h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Real-time Grounding Active</p>
          </div>
        </div>
        <div className="flex bg-white rounded-xl p-1 border border-slate-200 shadow-sm">
          <button 
            onClick={() => setTool('search')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${tool === 'search' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Globe size={14} /> Search
          </button>
          <button 
            onClick={() => setTool('maps')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${tool === 'maps' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <MapPin size={14} /> Maps
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
            <Bot size={48} className="text-blue-500 mb-4" />
            <p className="font-bold text-slate-800 text-lg">Ask me anything about campus safety</p>
            <p className="text-sm text-slate-500 mt-2 max-w-sm">"Where is the nearest medical post?" or "What are the latest campus safety protocols?"</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-4 ${m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-slate-100 text-slate-800 rounded-tl-none'}`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
              {m.links && m.links.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Sources & Locations</p>
                  {m.links.map((link, li) => {
                    const url = link.web?.uri || link.maps?.uri;
                    const title = link.web?.title || link.maps?.title || "View details";
                    return url ? (
                      <a 
                        key={li} 
                        href={url} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="flex items-center gap-2 text-xs text-blue-600 hover:underline bg-white p-2 rounded-lg border border-slate-200"
                      >
                        <ExternalLink size={12} /> {title}
                      </a>
                    ) : null;
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-100 rounded-2xl rounded-tl-none p-4 flex items-center gap-3">
              <Loader2 size={16} className="animate-spin text-blue-500" />
              <span className="text-sm text-slate-500 italic">Gathering intelligence...</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-200">
        <div className="relative">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={tool === 'search' ? "Search campus safety records..." : "Find nearby safety facilities..."}
            className="w-full pl-4 pr-12 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
          />
          <button 
            onClick={handleSend}
            disabled={!input || loading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SafetyAgent;
