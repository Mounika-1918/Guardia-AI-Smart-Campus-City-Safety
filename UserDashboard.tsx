
import React, { useState, useRef } from 'react';
import { User, IncidentReport, IncidentType, Severity, IncidentStatus, IncidentScope } from '../types';
import { Camera, MapPin, Send, AlertTriangle, CheckCircle, Clock, Loader2, Sparkles, Image as ImageIcon, ChevronRight, Globe, School, Shield, Hospital, Truck, Phone, Info } from 'lucide-react';
import { analyzeIncident, resolveLocationAddress } from '../geminiService';

interface UserDashboardProps {
  user: User;
  incidents: IncidentReport[];
  onAddIncident: (incident: IncidentReport) => void;
}

const CAMPUS_SERVICES = [
  { id: 'cs1', name: 'Security Control Room', icon: <Shield size={20} />, status: '24/7 Active', description: 'Immediate campus security dispatch.' },
  { id: 'cs2', name: 'Campus Health Center', icon: <Hospital size={20} />, status: '8AM - 8PM', description: 'First aid and emergency medical care.' },
  { id: 'cs3', name: 'Fire & Safety Unit', icon: <Truck size={20} />, status: 'Available', description: 'Fire extinguisher and hazard response.' },
  { id: 'cs4', name: 'Mental Health Support', icon: <Info size={20} />, status: 'Mon-Fri', description: 'Confidential counseling for students.' },
];

const CITY_SERVICES = [
  { id: 'ct1', name: 'Surampalem Police', icon: <Shield size={20} />, status: 'Emergency 100', description: 'Local municipal law enforcement.' },
  { id: 'ct2', name: 'General Hospital', icon: <Hospital size={20} />, status: 'ER Open', description: 'Tertiary care medical facility.' },
  { id: 'ct3', name: 'District Fire Dept', icon: <Truck size={20} />, status: 'Quick Response', description: 'Heavy fire combat units.' },
  { id: 'ct4', name: 'Ambulance Hotline', icon: <Phone size={20} />, status: 'Toll-Free', description: 'City-wide medical transport.' },
];

const UserDashboard: React.FC<UserDashboardProps> = ({ user, incidents, onAddIncident }) => {
  const [description, setDescription] = useState('');
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<IncidentScope>('CAMPUS');
  const [isReporting, setIsReporting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const fetchLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }, (err) => {
        console.error("Geolocation error:", err);
        setLocation({ lat: 17.0841, lng: 82.0549 });
      });
    } else {
      setLocation({ lat: 17.0841, lng: 82.0549 });
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !title) return;

    setIsAnalyzing(true);
    const currentLoc = location || { lat: 17.0844, lng: 82.0572 };
    const exactAddress = await resolveLocationAddress(currentLoc.lat, currentLoc.lng);
    const aiResult = await analyzeIncident(description, scope, selectedImage || undefined, exactAddress);
    
    setIsAnalyzing(false);

    const newReport: IncidentReport = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      description,
      type: aiResult.type as IncidentType,
      severity: aiResult.severity as Severity,
      status: IncidentStatus.PENDING,
      scope,
      timestamp: new Date().toISOString(),
      location: { ...currentLoc, address: exactAddress },
      reporterId: user.id,
      mediaUrl: selectedImage || undefined,
      aiAnalysis: aiResult.recommendation
    };

    onAddIncident(newReport);
    setDescription('');
    setTitle('');
    setSelectedImage(null);
    setLocation(null);
    setIsReporting(false);
  };

  const activeCount = incidents.filter(i => i.status !== IncidentStatus.RESOLVED).length;

  const handleServiceClick = (serviceName: string) => {
    setIsReporting(true);
    setTitle(`Alert: ${serviceName}`);
    if (!location) fetchLocation();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Safety Hub</h1>
          <p className="text-gray-500 text-sm">Community-driven real-time incident response system.</p>
        </div>
        {!isReporting && (
          <button 
            onClick={() => {
              setIsReporting(true);
              fetchLocation();
            }}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-all active:scale-95"
          >
            <AlertTriangle size={20} />
            Report New Incident
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {isReporting ? (
            <div className="bg-white rounded-2xl shadow-sm border p-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">Incident Details</h2>
                <button onClick={() => setIsReporting(false)} className="text-gray-400 hover:text-gray-600">Cancel</button>
              </div>

              <form onSubmit={handleReport} className="space-y-6">
                <div className="flex gap-4 p-1 bg-gray-100 rounded-xl">
                  <button 
                    type="button" 
                    onClick={() => setScope('CAMPUS')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${scope === 'CAMPUS' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}
                  >
                    <School size={16} /> Campus
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setScope('CITY')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${scope === 'CITY' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}
                  >
                    <Globe size={16} /> City
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Issue Title</label>
                  <input
                    type="text"
                    required
                    placeholder="Briefly describe the emergency"
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Full Description</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Provide details for better AI triage..."
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none transition-all"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Photo/Video Proof</label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-200 rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-all min-h-[100px]"
                    >
                      {selectedImage ? (
                        <img src={selectedImage} alt="Preview" className="h-20 w-auto rounded-lg object-cover shadow-sm" />
                      ) : (
                        <><Camera size={24} className="text-gray-400" /><span className="text-xs text-gray-400 font-bold uppercase">Upload Media</span></>
                      )}
                    </div>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleImageChange} />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Current Location</label>
                    <button 
                      type="button"
                      onClick={fetchLocation}
                      className={`w-full h-[100px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${location ? 'border-green-300 bg-green-50 text-green-700' : 'border-gray-200 text-gray-400 hover:border-blue-300'}`}
                    >
                      <MapPin size={24} className={location ? 'animate-bounce' : ''} />
                      <span className="text-xs font-black uppercase">{location ? 'Coordinates Locked' : 'Fetching GPS...'}</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-black uppercase tracking-widest shadow-lg hover:bg-blue-700 disabled:opacity-50 transition-all active:scale-[0.99]"
                >
                  {isAnalyzing ? <><Loader2 className="inline animate-spin mr-2" /> AI Triaging...</> : 'Broadcast Alert'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border shadow-sm p-6 min-h-[400px]">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-black text-gray-900 tracking-tight">Active Incident Tracker</h2>
                  <div className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full uppercase tracking-widest">{activeCount} Pending</div>
                </div>
                {incidents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                    <CheckCircle size={48} className="mb-2 opacity-10" />
                    <p className="font-bold">All clear. No active alerts.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[...incidents].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((incident) => (
                      <div key={incident.id} className="p-4 rounded-2xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/20 transition-all">
                        <div className="flex justify-between items-start">
                          <div className="flex gap-4">
                            <div className={`p-3 rounded-xl shadow-sm text-white ${
                              incident.status === IncidentStatus.RESOLVED ? 'bg-green-500' :
                              incident.severity === Severity.CRITICAL ? 'bg-red-500' : 'bg-blue-600'
                            }`}>
                              {incident.scope === 'CAMPUS' ? <School size={20} /> : <Globe size={20} />}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-black text-gray-900 leading-tight">{incident.title}</h3>
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 tracking-tighter">{incident.scope}</span>
                              </div>
                              <div className="text-[11px] text-blue-600 font-bold mt-0.5 flex items-center gap-1"><MapPin size={10}/>{incident.location.address}</div>
                              <div className="flex items-center gap-2 mt-2">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${incident.status === IncidentStatus.RESOLVED ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{incident.status}</span>
                                <span className="text-[10px] text-gray-400 font-bold">{new Date(incident.timestamp).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          </div>
                          <ChevronRight size={18} className="text-gray-300" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-blue-700 to-indigo-900 rounded-3xl p-7 text-white shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
            <div className="flex items-center gap-3 mb-4 relative z-10">
              <Sparkles className="text-blue-300" size={24} />
              <h2 className="text-xl font-black">AI Command</h2>
            </div>
            <p className="text-blue-100 text-xs leading-relaxed mb-6 font-medium relative z-10">
              Our vision engine uses Google Maps and Gemini 3 to triage your report instantly, suggesting the exact campus or city unit needed.
            </p>
            <div className="space-y-2 relative z-10">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-80"><CheckCircle size={14} /> Smart Asset Triage</div>
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-80"><CheckCircle size={14} /> Authority Escalation</div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border p-7 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-black text-gray-900 tracking-tight">
                {scope === 'CAMPUS' ? 'Campus Quick-Alert' : 'City Emergency Links'}
              </h3>
              <div className="flex gap-1 p-1 bg-gray-50 rounded-lg">
                <button onClick={() => setScope('CAMPUS')} className={`p-1 rounded ${scope === 'CAMPUS' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-300'}`}><School size={14} /></button>
                <button onClick={() => setScope('CITY')} className={`p-1 rounded ${scope === 'CITY' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-300'}`}><Globe size={14} /></button>
              </div>
            </div>

            <div className="space-y-3">
              {(scope === 'CAMPUS' ? CAMPUS_SERVICES : CITY_SERVICES).map((service) => (
                <div 
                  key={service.id}
                  onClick={() => handleServiceClick(service.name)}
                  className="group flex items-start gap-4 p-4 rounded-2xl bg-gray-50 border-2 border-transparent hover:border-blue-200 hover:bg-white hover:shadow-md cursor-pointer transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center text-blue-600 shadow-sm group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    {service.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-gray-900 uppercase tracking-wide group-hover:text-blue-700">{service.name}</span>
                      <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{service.status}</span>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1 leading-tight">{service.description}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest text-center mt-6">
              Click a service to start a targeted report
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
