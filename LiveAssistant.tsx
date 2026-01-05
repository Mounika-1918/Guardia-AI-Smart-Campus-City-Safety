
import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Volume2, Bot, Loader2 } from 'lucide-react';
import { GoogleGenAI, Modality } from '@google/genai';

const LiveAssistant: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [transcripts, setTranscripts] = useState<string[]>([]);
  const [status, setStatus] = useState('Standby');
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef(new Set<AudioBufferSourceNode>());

  const startSession = async () => {
    setStatus('Connecting...');
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = audioContextRef.current.createGain();
    outputNode.connect(audioContextRef.current.destination);

    const inputContext = new AudioContext({ sampleRate: 16000 });
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => {
          setStatus('Listening');
          setIsActive(true);
          const source = inputContext.createMediaStreamSource(stream);
          const scriptProcessor = inputContext.createScriptProcessor(4096, 1, 1);
          scriptProcessor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const l = inputData.length;
            const int16 = new Int16Array(l);
            for (let i = 0; i < l; i++) int16[i] = inputData[i] * 32768;
            const base64 = btoa(String.fromCharCode(...new Uint8Array(int16.buffer)));
            sessionPromise.then(s => s.sendRealtimeInput({ media: { data: base64, mimeType: 'audio/pcm;rate=16000' } }));
          };
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputContext.destination);
        },
        onmessage: async (msg) => {
          if (msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data) {
            const base64 = msg.serverContent.modelTurn.parts[0].inlineData.data;
            const ctx = audioContextRef.current!;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            
            const dataInt16 = new Int16Array(bytes.buffer);
            const frameCount = dataInt16.length;
            const buffer = ctx.createBuffer(1, frameCount, 24000);
            const channelData = buffer.getChannelData(0);
            for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i] / 32768.0;

            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(outputNode);
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += buffer.duration;
            sourcesRef.current.add(source);
          }
          if (msg.serverContent?.outputTranscription) {
             setTranscripts(prev => [...prev.slice(-4), "Guardia: " + msg.serverContent!.outputTranscription!.text]);
          }
        },
        onclose: () => {
          setIsActive(false);
          setStatus('Standby');
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
        systemInstruction: 'You are a responsive safety assistant. Keep answers brief and urgent if needed.',
        outputAudioTranscription: {}
      }
    });

    sessionRef.current = await sessionPromise;
  };

  const stopSession = () => {
    if (sessionRef.current) sessionRef.current.close();
    setIsActive(false);
    setStatus('Standby');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
          <div className="relative z-10 flex flex-col items-center">
            <div className={`w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mb-4 backdrop-blur-md ${isActive ? 'animate-pulse' : ''}`}>
              <Bot size={40} />
            </div>
            <h2 className="text-2xl font-bold">Guardia Live Voice</h2>
            <p className="text-blue-100 text-sm mt-1">Real-time Safety Consultation</p>
            <div className="mt-4 px-4 py-1 bg-white/20 rounded-full text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">
              Status: {status}
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8 flex flex-col items-center">
          <div className="flex gap-4 w-full">
            <div className="flex-1 bg-slate-50 rounded-2xl p-4 h-48 overflow-y-auto border border-slate-100 shadow-inner">
               <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Transcript Feed</p>
               {transcripts.map((t, i) => (
                 <p key={i} className="text-xs text-slate-600 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-300">{t}</p>
               ))}
               {transcripts.length === 0 && <p className="text-xs text-slate-400 italic">No activity yet...</p>}
            </div>
          </div>

          <button 
            onClick={isActive ? stopSession : startSession}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-2xl ${isActive ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'}`}
          >
            {isActive ? <MicOff size={32} className="text-white" /> : <Mic size={32} className="text-white" />}
          </button>
          
          <p className="text-xs text-slate-400 font-medium">
            {isActive ? 'Live Conversation Active' : 'Click to start voice triage'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default LiveAssistant;
