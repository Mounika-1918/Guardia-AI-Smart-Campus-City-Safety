
import React, { useState, useEffect, useRef } from 'react';
import { IncidentReport, IncidentStatus, Severity, IncidentType, SafetyService, IncidentLocation, IncidentScope } from '../types';
import { Shield, MapPin, Activity, Radio, Siren, GraduationCap, Building2, Stethoscope, Briefcase, Users, Info, CheckCircle, Smartphone, Truck, Hospital, Navigation, MousePointer2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { getNearbySafetyServices } from '../geminiService';

declare const L: any;

const COLORS = ['#ef4444', '#f97316', '#3b82f6', '#10b981'];

interface AdminDashboardProps {
  incidents: IncidentReport[];
  onUpdateStatus: (id: string, status: IncidentStatus) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ incidents, onUpdateStatus }) => {
  const [selectedIncident, setSelectedIncident] = useState<IncidentReport | null>(null);
  const [activeTab, setActiveTab] = useState<'MAP' | 'VIDEO'>('MAP');
  const [isDispatching, setIsDispatching] = useState<string | null>(null);
  const [nearbyServices, setNearbyServices] = useState<SafetyService[]>([]);
  const [selectedResponderId, setSelectedResponderId] = useState<string | null>(null);
  const [dispatchToast, setDispatchToast] = useState<{ message: string, visible: boolean }>({ message: '', visible: false });

  const mapRef = useRef<any>(null);

  // Sync selected incident with the updated incidents list
  useEffect(() => {
    if (incidents.length > 0) {
      if (!selectedIncident) {
        setSelectedIncident(incidents[0]);
      } else {
        const updated = incidents.find(i => i.id === selectedIncident.id);
        if (updated) setSelectedIncident(updated);
      }
    }
  }, [incidents]);

  useEffect(() => {
    if (selectedIncident && selectedIncident.scope === 'CITY') {
      fetchCityServices(selectedIncident);
    } else {
      setNearbyServices([]);
      setSelectedResponderId(null);
    }
  }, [selectedIncident?.id]);

  const fetchCityServices = async (incident: IncidentReport) => {
    const services = await getNearbySafetyServices(incident.location.lat, incident.location.lng, incident.type, incident.scope);
    setNearbyServices(services);
    if (services.length > 0) {
      setSelectedResponderId(services[0].id);
    }
  };

  useEffect(() => {
    if (selectedIncident?.scope === 'CITY' && activeTab === 'MAP') {
      if (!mapRef.current) {
        const map = L.map('campus-map', { zoomControl: false, attributionControl: false }).setView([selectedIncident.location.lat, selectedIncident.location.lng], 14);
        L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', { subdomains: ['mt0','mt1','mt2','mt3'] }).addTo(map);
        mapRef.current = map;
        
        // Add a marker for the incident
        L.marker([selectedIncident.location.lat, selectedIncident.location.lng]).addTo(map)
          .bindPopup(`<b>${selectedIncident.title}</b><br/>${selectedIncident.location.address}`)
          .openPopup();
      } else {
        mapRef.current.setView([selectedIncident.location.lat, selectedIncident.location.lng], 14);
      }
    }
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [selectedIncident, activeTab]);

  const getActiveProtocol = (incident: IncidentReport | null): string | null => {
    if (!incident || incident.scope !== 'CAMPUS') return null;
    
    const asset = (incident.recommendedAsset || '').toLowerCase();
    const analysis = (incident.aiAnalysis || '').toLowerCase();

    if (asset.includes('security') || asset.includes('guard') || analysis.includes('security') || analysis.includes('guard')) return 'Security Guards';
    if (asset.includes('dispensary') || asset.includes('medical') || asset.includes('health') || analysis.includes('medical') || analysis.includes('dispensary')) return 'Dispensary';
    if (asset.includes('principal') || analysis.includes('principal')) return 'Principal';
    if (asset.includes('director') || analysis.includes('director')) return 'Director';
    
    if (incident.severity === Severity.CRITICAL || incident.severity === Severity.HIGH) return 'Principal';
    return 'Security Guards';
  };

  const activeProtocol = getActiveProtocol(selectedIncident);
  const selectedCityResponder = nearbyServices.find(s => s.id === selectedResponderId) || (nearbyServices.length > 0 ? nearbyServices[0] : null);

  const handleDispatch = () => {
    if (!selectedIncident) return;
    
    const assetName = selectedIncident.scope === 'CAMPUS' 
      ? activeProtocol 
      : (selectedCityResponder ? selectedCityResponder.name : 'Local Emergency Units');

    setIsDispatching(selectedIncident.id);
    setDispatchToast({ message: `EMERGENCY ALERT BROADCASTED: ${assetName} has been dispatched to ${selectedIncident.location.address}.`, visible: true });
    
    setTimeout(() => {
      onUpdateStatus(selectedIncident.id, IncidentStatus.DISPATCHED);
      setIsDispatching(null);
      setTimeout(() => setDispatchToast(prev => ({ ...prev, visible: false })), 5000);
    }, 1500);
  };

  const stats = [
    { name: 'Critical', value: incidents.filter(i => i.severity === Severity.CRITICAL).length },
    { name: 'High', value: incidents.filter(i => i.severity === Severity.HIGH).length },
    { name: 'Medium', value: incidents.filter(i => i.severity === Severity.MEDIUM).length },
    { name: 'Low', value: incidents.filter(i => i.severity === Severity.LOW).length },
  ];

  const getIcon = (name: string | null) => {
    const n = (name || '').toLowerCase();
    if (n.includes('dispensary') || n.includes('hospital') || n.includes('medical')) return <Hospital size={28}/>;
    if (n.includes('security') || n.includes('police')) return <Shield size={28}/>;
    if (n.includes('fire')) return <Truck size={28}/>;
    if (n.includes('principal')) return <GraduationCap size={28}/>;
    if (n.includes('director')) return <Briefcase size={28}/>;
    return <Building2 size={28}/>;
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-6 grid grid-cols-1 xl:grid-cols-4 gap-6 relative">
      {dispatchToast.visible && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200]">
          <div className="bg-blue-900 border border-blue-400 text-white p-6 rounded-2xl shadow-2xl flex items-start gap-4 animate-in slide-in-from-bottom-4">
            <Radio className="animate-pulse shrink-0" size={24} />
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-blue-300">Authority Transmission Active</div>
              <p className="text-sm font-bold">{dispatchToast.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Incident Stream */}
      <div className="xl:col-span-1 space-y-4 h-[calc(100vh-160px)] overflow-y-auto pr-1">
        <h2 className="text-lg font-black mb-4 flex items-center gap-2 px-2"><Activity className="text-blue-600" size={18} /> Safety Management</h2>
        {incidents.map((incident) => (
          <div key={incident.id} onClick={() => setSelectedIncident(incident)} className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${selectedIncident?.id === incident.id ? 'border-blue-500 bg-blue-50 shadow-md translate-x-1' : 'border-transparent bg-white shadow-sm hover:bg-gray-50'}`}>
            <div className="flex justify-between items-center mb-1">
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded text-white ${incident.severity === Severity.CRITICAL ? 'bg-red-500' : (incident.severity === Severity.HIGH ? 'bg-orange-500' : 'bg-blue-600')}`}>{incident.severity}</span>
              <span className={`text-[9px] font-black uppercase tracking-widest ${incident.scope === 'CAMPUS' ? 'text-amber-600' : 'text-blue-600'}`}>{incident.scope}</span>
            </div>
            <h3 className="font-bold text-gray-900 text-sm leading-tight">{incident.title}</h3>
            <p className="text-[10px] text-gray-500 mt-1 truncate">{incident.location.address}</p>
          </div>
        ))}
      </div>

      {/* Main Viewport */}
      <div className="xl:col-span-2 space-y-6">
        <div className="bg-white rounded-3xl border shadow-sm overflow-hidden flex flex-col h-[480px]">
          <div className="p-4 border-b flex justify-between items-center bg-gray-50/50">
            <div className="flex gap-2">
              <button onClick={() => setActiveTab('MAP')} className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'MAP' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>Geo Intelligence</button>
              <button onClick={() => setActiveTab('VIDEO')} className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'VIDEO' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>Surveillance Feed</button>
            </div>
            {selectedIncident?.scope === 'CAMPUS' ? (
              <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-100 uppercase tracking-widest">INTERNAL CAMPUS ZONE</span>
            ) : (
              <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 uppercase tracking-widest">CITY PUBLIC DOMAIN</span>
            )}
          </div>
          <div className="flex-grow bg-gray-50">
            {activeTab === 'MAP' ? (
              selectedIncident?.scope === 'CAMPUS' ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-gradient-to-br from-white to-gray-50">
                  <div className="w-24 h-24 bg-amber-100 rounded-3xl flex items-center justify-center text-amber-600 mb-6 shadow-sm border border-amber-200">
                    <Building2 size={48} />
                  </div>
                  <h3 className="text-xl font-black text-gray-900">Campus Monitoring Hub</h3>
                  <p className="text-gray-500 text-sm mt-2 max-w-sm">Surampalem Pragati Engineering College Campus Zone. Automated internal dispatch protocols active.</p>
                  <div className="mt-8 grid grid-cols-2 gap-4 w-full max-w-md">
                    <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-col items-center">
                      <Users className="text-amber-500 mb-2" size={24} />
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Active Guards</span>
                      <span className="text-sm font-bold">18 Units</span>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-col items-center">
                      <Navigation className="text-amber-500 mb-2" size={24} />
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Response Time</span>
                      <span className="text-sm font-bold text-green-600">&lt; 3 MINS</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div id="campus-map" className="w-full h-full" />
              )
            ) : (
              <div className="w-full h-full bg-black relative flex items-center justify-center overflow-hidden">
                 <img src={selectedIncident?.mediaUrl || `https://picsum.photos/seed/${selectedIncident?.id}/1200/800`} className="w-full h-full object-cover opacity-60" />
                 <div className="absolute top-4 left-4 bg-red-600 text-[10px] font-black text-white px-2 py-1 rounded flex items-center gap-1 shadow-lg animate-pulse">
                   <div className="w-1.5 h-1.5 bg-white rounded-full"></div> LIVE CCTV FEED
                 </div>
              </div>
            )}
          </div>
        </div>

        {selectedIncident && (
          <div className="bg-white rounded-3xl border shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase text-white ${selectedIncident.status === IncidentStatus.RESOLVED ? 'bg-green-500' : (selectedIncident.status === IncidentStatus.DISPATCHED ? 'bg-orange-500' : 'bg-blue-600')}`}>
                    {selectedIncident.status}
                  </span>
                  <span className={`text-[9px] font-black uppercase border px-2 rounded-full ${selectedIncident.scope === 'CAMPUS' ? 'text-amber-600 border-amber-200 bg-amber-50' : 'text-blue-600 border-blue-200 bg-blue-50'}`}>
                    {selectedIncident.scope} Incident Protocol
                  </span>
                </div>
                <h2 className="text-2xl font-black text-gray-900 leading-tight">{selectedIncident.title}</h2>
                <p className="text-gray-500 text-sm mt-1 leading-relaxed">{selectedIncident.description}</p>
              </div>

              {/* Responder Recommendation Card */}
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 shadow-inner">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex justify-between items-center">
                  <span>{selectedIncident.scope === 'CAMPUS' ? 'Internal Campus Responder' : 'Target City Responder'}</span>
                  {selectedIncident.scope === 'CITY' && <span className="text-[8px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">MANUAL SELECTION ACTIVE</span>}
                </h4>
                
                {selectedIncident.scope === 'CAMPUS' ? (
                  activeProtocol ? (
                    <div className="p-4 rounded-2xl border-2 border-amber-500 bg-white shadow-lg animate-in zoom-in-95 duration-500">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-amber-500 rounded-2xl flex items-center justify-center text-white shadow-md">
                          {getIcon(activeProtocol)}
                        </div>
                        <div>
                          <div className="text-sm font-black text-gray-900 uppercase">
                            AI SELECTS: {activeProtocol}
                          </div>
                          <div className="text-[10px] text-green-600 font-black flex items-center gap-1 mt-0.5 tracking-wide uppercase">
                            <CheckCircle size={10}/> Campus Protocol Verified
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] text-gray-400 font-bold italic py-2">Analyzing campus resources...</div>
                  )
                ) : (
                  selectedCityResponder ? (
                    <div className="p-4 rounded-2xl border-2 border-blue-500 bg-white shadow-lg animate-in zoom-in-95 duration-500">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-md">
                          {getIcon(selectedCityResponder.name)}
                        </div>
                        <div className="flex-grow">
                          <div className="text-sm font-black text-gray-900 uppercase">
                            DISPATCH TO: {selectedCityResponder.name}
                          </div>
                          <div className="text-[10px] text-blue-600 font-black flex items-center gap-1 mt-0.5 tracking-wide uppercase">
                            <Navigation size={10}/> Approx. {selectedCityResponder.distance} away
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] text-gray-400 font-bold italic py-2">Select a responder from the list below...</div>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div className="space-y-4">
                <div className="bg-blue-50 rounded-2xl p-5 border border-blue-100 shadow-sm">
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-2 flex items-center gap-2"><Activity size={14} /> AI Intelligence Report</h4>
                  <p className="text-sm text-blue-900 font-bold italic leading-snug">"{selectedIncident.aiAnalysis}"</p>
                </div>

                {selectedIncident.scope === 'CITY' && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 flex items-center gap-2">
                      <MousePointer2 size={12}/> Select Best Responder
                    </h4>
                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                      {nearbyServices.map(s => (
                        <div 
                          key={s.id} 
                          onClick={() => setSelectedResponderId(s.id)}
                          className={`p-3 rounded-xl border flex justify-between items-center shadow-sm cursor-pointer transition-all hover:scale-[1.02] ${selectedResponderId === s.id ? 'bg-blue-600 border-blue-700 text-white' : 'bg-white border-gray-100 text-gray-700 hover:bg-gray-50'}`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-6 h-6 flex items-center justify-center rounded ${selectedResponderId === s.id ? 'bg-white/20' : 'bg-gray-100'}`}>
                              {getIcon(s.name)}
                            </div>
                            <span className="text-[11px] font-bold truncate max-w-[140px]">{s.name}</span>
                          </div>
                          <div className="text-right">
                            <span className={`text-[9px] font-black block uppercase ${selectedResponderId === s.id ? 'text-blue-100' : 'text-gray-400'}`}>{s.distance}</span>
                            {selectedResponderId === s.id && <CheckCircle size={10} className="inline ml-1" />}
                          </div>
                        </div>
                      ))}
                      {nearbyServices.length === 0 && (
                        <div className="text-center py-4 text-xs text-gray-400 italic font-medium">No nearby services detected...</div>
                      )}
                    </div>
                  </div>
                )}
                
                {selectedIncident.scope === 'CAMPUS' && (
                  <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
                    <h4 className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-3">Campus Protocol Matrix</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {['Security Guards', 'Dispensary', 'Principal', 'Director'].map(p => (
                        <div key={p} className={`p-2 rounded-xl border flex items-center gap-2 transition-all ${activeProtocol === p ? 'bg-amber-600 text-white border-amber-700 shadow-md scale-105' : 'bg-white text-gray-300 border-gray-100 grayscale opacity-40'}`}>
                          <div className="shrink-0 scale-75">{getIcon(p)}</div>
                          <span className="text-[8px] font-black uppercase leading-tight">{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mt-6">
                <button 
                  disabled={selectedIncident.status !== IncidentStatus.PENDING || isDispatching === selectedIncident.id || (selectedIncident.scope === 'CAMPUS' ? !activeProtocol : !selectedCityResponder)} 
                  onClick={handleDispatch} 
                  className={`py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-all ${
                    (selectedIncident.status === IncidentStatus.PENDING && (selectedIncident.scope === 'CAMPUS' ? activeProtocol : selectedCityResponder)) 
                    ? (selectedIncident.scope === 'CAMPUS' ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-blue-600 text-white hover:bg-blue-700') 
                    : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                  }`}
                >
                  <Siren size={18} /> {isDispatching === selectedIncident.id ? 'Sending...' : 'Dispatch Force'}
                </button>
                <button 
                  disabled={selectedIncident.status === IncidentStatus.RESOLVED}
                  onClick={() => onUpdateStatus(selectedIncident.id, IncidentStatus.RESOLVED)} 
                  className="py-4 bg-white border-2 border-gray-200 text-gray-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-50 shadow-sm transition-colors disabled:opacity-50"
                >
                  Close Case
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stats Column */}
      <div className="xl:col-span-1 space-y-6">
        <div className="bg-white rounded-3xl border shadow-sm p-6">
          <h3 className="text-lg font-black mb-6 text-gray-800 tracking-tight uppercase tracking-widest text-[10px]">Campus & City Safety Index</h3>
          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={8} dataKey="value" stroke="none">
                  {stats.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="text-3xl font-black text-gray-900 leading-none">{incidents.length}</div>
              <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">Live Alerts</div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-4">
            {stats.map((s, idx) => (
               <div key={s.name} className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx] }}></div>
                 <span className="text-[10px] font-black text-gray-500 uppercase">{s.name}: {s.value}</span>
               </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-700 to-blue-900 rounded-3xl p-7 text-white shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-24 -mt-24 blur-3xl group-hover:scale-110 transition-transform duration-700"></div>
          <div className="flex items-center gap-3 mb-4"><Shield size={24} /><h3 className="font-black text-lg uppercase tracking-tight tracking-widest">Global Broadcast</h3></div>
          <p className="text-xs text-blue-100 mb-6 leading-relaxed font-medium">Issue mass notifications to all students, staff, and city emergency units simultaneously.</p>
          <button className="w-full py-4 bg-white text-blue-900 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-50 transition-all shadow-lg">Initiate Alert System</button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
