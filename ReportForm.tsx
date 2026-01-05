
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Send, Mic, MapPin, X, Loader2, Volume2, Maximize2, MousePointer2, AlertTriangle } from 'lucide-react';
import { analyzeIncident } from '../services/geminiService';
import { IncidentReport, IncidentCategory, Severity, Location, IncidentStatus, IncidentType } from '../types';
import { SafetyAudioService } from '../services/audioService';

// Fix: Add global declaration for 'google' to resolve "Cannot find name 'google'" errors
declare var google: any;

interface ReportFormProps {
  onReportSubmit: (report: IncidentReport) => void;
}

const ReportForm: React.FC<ReportFormProps> = ({ onReportSubmit }) => {
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [mapError, setMapError] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapInstance = useRef<any>(null);
  const markerInstance = useRef<any>(null);

  // Keyboard voice recording trigger
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'v' && !isRecording && !isSubmitting) {
        startRecording();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'v' && isRecording) {
        stopRecording();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isRecording, isSubmitting]);

  // Map Initialization
  useEffect(() => {
    if (showMap && mapRef.current && !googleMapInstance.current) {
      try {
        if (typeof google === 'undefined' || !google.maps) {
          throw new Error("Google Maps SDK not loaded");
        }

        const defaultPos = { lat: 12.9716, lng: 77.5946 }; // Default to Bangalore center
        
        const map = new google.maps.Map(mapRef.current, {
          center: defaultPos,
          zoom: 15,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: [
            {
              "featureType": "all",
              "elementType": "labels.text.fill",
              "stylers": [{ "color": "#7c9bad" }]
            }
          ]
        });

        // Handle potential ApiProjectMapError that doesn't throw but breaks UI
        const authTimeout = setTimeout(() => {
          if (mapRef.current && mapRef.current.innerText.includes("Oops! Something went wrong")) {
            setMapError(true);
          }
        }, 3000);

        const marker = new google.maps.Marker({
          position: defaultPos,
          map: map,
          draggable: true,
          animation: google.maps.Animation.DROP,
          title: "Incident Location"
        });

        googleMapInstance.current = map;
        markerInstance.current = marker;

        map.addListener('click', (e: any) => {
          if (e.latLng) {
            updateLocation(e.latLng.lat(), e.latLng.lng());
          }
        });

        marker.addListener('dragend', () => {
          const pos = marker.getPosition();
          if (pos) {
            updateLocation(pos.lat(), pos.lng());
          }
        });
        
        fetchCurrentLocation();
        return () => clearTimeout(authTimeout);
      } catch (err) {
        console.warn("Failed to initialize Google Maps:", err);
        setMapError(true);
      }
    }
  }, [showMap]);

  const updateLocation = (lat: number, lng: number) => {
    if (markerInstance.current) {
      markerInstance.current.setPosition({ lat, lng });
    }
    
    setLocation({ 
      lat, 
      lng, 
      address: `Incident Area: ${lat.toFixed(5)}, ${lng.toFixed(5)}` 
    });
  };

  const fetchCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const newPos = { lat: latitude, lng: longitude };
          
          if (googleMapInstance.current) {
            googleMapInstance.current.setCenter(newPos);
            googleMapInstance.current.setZoom(17);
          }
          updateLocation(latitude, longitude);
        },
        (err) => {
          console.error("Location error", err);
          // Just stick to default center if geo fails
          updateLocation(12.9716, 77.5946);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          setAudioBase64(reader.result as string);
        };
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access denied or error:", err);
      alert("Microphone access is required for voice reporting.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleCaptureImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!description && !audioBase64) || isSubmitting) return;

    setIsSubmitting(true);
    
    try {
      const analysis = await analyzeIncident(description, image || undefined, audioBase64 || undefined);
      
      const newReport: IncidentReport = {
        id: Math.random().toString(36).substr(2, 9),
        // Fix: timestamp must be a string
        timestamp: new Date().toISOString(),
        location: location || { lat: 12.9716, lng: 77.5946, address: "Manual Location Entry" },
        description: description || "Automated triage from voice/image input.",
        imageUrl: image || undefined,
        category: analysis.category,
        severity: analysis.severity,
        aiSummary: analysis.summary,
        recommendedActions: analysis.actions,
        // Fix: Use IncidentStatus enum for initial state
        status: IncidentStatus.PENDING,
        // Added missing required properties
        title: description ? (description.slice(0, 40) + "...") : "Emergency Voice Report",
        type: IncidentType.OTHER,
        scope: 'CAMPUS',
        reporterId: 'anonymous_reporter'
      };

      onReportSubmit(newReport);
      SafetyAudioService.playSuccess();
      
      // Reset state
      setDescription('');
      setImage(null);
      setAudioBase64(null);
      setLocation(null);
      setShowMap(false);
      googleMapInstance.current = null;
    } catch (err) {
      console.error(err);
      alert("Reporting failed. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 border border-slate-200 transition-all duration-300">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg text-white">
            <AlertCircleIcon size={20} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Report Emergency</h2>
        </div>
        {isRecording && (
          <div className="flex items-center gap-2 text-red-600 animate-pulse font-bold text-xs uppercase tracking-widest">
            <div className="w-2 h-2 bg-red-600 rounded-full"></div>
            Recording Voice...
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {showMap ? (
          <div className="relative">
            {mapError ? (
              <div className="w-full h-[250px] rounded-xl bg-slate-100 flex flex-col items-center justify-center p-6 text-center border border-slate-200">
                 <AlertTriangle size={32} className="text-orange-500 mb-2" />
                 <p className="text-xs font-bold text-slate-700">Map Service Unavailable</p>
                 <p className="text-[10px] text-slate-500 mt-1">Please ensure your Google Maps API key is valid and has billing enabled.</p>
                 <button 
                  type="button"
                  onClick={() => { setMapError(false); fetchCurrentLocation(); }}
                  className="mt-4 px-4 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                 >
                   Retry Loading
                 </button>
              </div>
            ) : (
              <div 
                ref={mapRef} 
                className="w-full h-[250px] rounded-xl border border-slate-200 shadow-inner overflow-hidden bg-slate-50"
              />
            )}
            
            {!mapError && (
              <>
                <div className="absolute top-2 left-2 flex gap-2">
                  <button 
                    type="button" 
                    onClick={fetchCurrentLocation}
                    className="bg-white p-2 rounded-lg shadow-md text-blue-600 hover:bg-blue-50 transition-colors flex items-center gap-1 text-xs font-bold border border-slate-100"
                  >
                    <MapPin size={14} /> My Location
                  </button>
                </div>
                <div className="absolute bottom-2 right-2 flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setShowMap(false)}
                    className="bg-slate-800 text-white p-2 rounded-lg shadow-md hover:bg-slate-700 transition-colors flex items-center gap-1 text-xs font-bold"
                  >
                    <Maximize2 size={14} /> Close Map
                  </button>
                </div>
              </>
            )}
            {mapError && (
              <button 
                type="button" 
                onClick={() => setShowMap(false)}
                className="absolute top-2 right-2 p-1.5 bg-white rounded-full border border-slate-200 shadow-sm"
              >
                <X size={16} />
              </button>
            )}
          </div>
        ) : (
          <div className="relative">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what's happening or use voice/camera for AI triage..."
              className="w-full min-h-[100px] p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none text-slate-700 placeholder-slate-400 text-sm"
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {image && (
            <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-300 group shadow-sm">
              <img src={image} alt="Capture" className="w-full h-full object-cover" />
              <button type="button" onClick={() => setImage(null)} className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full transition-transform hover:scale-110 shadow-sm"><X size={10} /></button>
            </div>
          )}
          
          {audioBase64 && (
            <div className="relative w-16 h-16 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-200 shadow-sm animate-in fade-in zoom-in duration-300">
              <Volume2 className="text-blue-500" size={20} />
              <button type="button" onClick={() => setAudioBase64(null)} className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full transition-transform hover:scale-110 shadow-sm"><X size={10} /></button>
              <span className="absolute bottom-1 text-[7px] text-blue-600 font-bold uppercase">Recorded</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center w-16 h-16 border-2 border-dashed border-slate-200 rounded-lg text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-all bg-slate-50"
          >
            <Camera size={18} />
            <span className="text-[8px] mt-1 font-semibold uppercase">Photo</span>
          </button>
          
          <input type="file" ref={fileInputRef} onChange={handleCaptureImage} accept="image/*" className="hidden" />

          <button
            type="button"
            onClick={() => setShowMap(!showMap)}
            className={`flex flex-col items-center justify-center w-16 h-16 border-2 rounded-lg transition-all ${location ? 'border-emerald-500 bg-emerald-50 text-emerald-600 shadow-inner' : 'border-slate-200 text-slate-400 hover:border-blue-400 hover:text-blue-500 bg-slate-50'}`}
          >
            <MapPin size={18} />
            <span className="text-[8px] mt-1 font-semibold uppercase">{location ? 'Location' : 'Pin Map'}</span>
          </button>

          <button
            type="button"
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            className={`flex flex-col items-center justify-center w-16 h-16 border-2 rounded-lg transition-all cursor-pointer ${isRecording ? 'bg-red-50 border-red-500 text-red-600 scale-105 shadow-md' : 'border-slate-200 text-slate-400 bg-slate-50 hover:border-red-400 hover:text-red-500'}`}
          >
             <Mic size={18} className={isRecording ? 'animate-bounce' : ''} />
             <span className="text-[8px] mt-1 font-bold uppercase">{isRecording ? 'REC' : 'Hold V'}</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || (!description && !audioBase64)}
          className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-blue-100"
        >
          {isSubmitting ? (
            <><Loader2 className="animate-spin" size={20} /><span>Analyzing Crisis...</span></>
          ) : (
            <><Send size={20} /><span>Broadcast Alert</span></>
          )}
        </button>
      </form>
    </div>
  );
};

const AlertCircleIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
);

export default ReportForm;
