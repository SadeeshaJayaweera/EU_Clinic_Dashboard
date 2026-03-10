import React, { useState, useEffect, useMemo, memo } from 'react';
import { Clock, MapPin, Calendar, Search, Filter, Globe, TrendingUp, Building2, AlertCircle, RefreshCw, ChevronDown, ChevronUp, Edit2, Trash2, Plus, LogIn, Lock, X, Save, ShieldCheck } from 'lucide-react';
import moment from 'moment-timezone';

// --- Utility Functions ---

const getCountryFromAddress = (address) => {
  if (!address) return 'Unknown';
  const lower = address.toLowerCase();
  if (lower.includes('uk') || lower.includes('united kingdom')) return 'United Kingdom';
  if (lower.includes('ireland')) return 'Ireland';
  if (lower.includes('france')) return 'France';
  if (lower.includes('belgium')) return 'Belgium';
  if (lower.includes('netherlands')) return 'Netherlands';
  if (lower.includes('denmark')) return 'Denmark';
  if (lower.includes('poland')) return 'Poland';
  return 'Other';
}

const convertTimeToTimezone = (timeStr, fromTz, toTz, timeRef) => {
  if (!timeStr) return null;
  try {
    const cleanedTime = timeStr.trim();
    const local = moment.tz(`${moment(timeRef).tz(fromTz).format('YYYY-MM-DD')} ${cleanedTime}`, 'YYYY-MM-DD HH:mm', fromTz);
    if (!local.isValid()) return "Invalid";
    return local.tz(toTz).format('HH:mm');
  } catch (e) {
    return "N/A";
  }
};

const formatTimeDisplay = (localTime, timezone, timeRef) => {
  if (!localTime) return { local: "Closed", est: "Closed", sriLanka: "Closed" };
  try {
    const estTime = convertTimeToTimezone(localTime, timezone, 'America/New_York', timeRef);
    const sriLankaTime = convertTimeToTimezone(localTime, timezone, 'Asia/Colombo', timeRef);
    return { local: localTime, est: estTime, sriLanka: sriLankaTime };
  } catch (e) {
    return { local: localTime, est: "N/A", sriLanka: "N/A" };
  }
};

const isClinicOpen = (clinic, timeRef) => {
  try {
    const clinicMom = moment(timeRef).tz(clinic.timezone);
    const dayInClinicTz = clinicMom.format('dddd').toLowerCase();
    const clinicDayHours = clinic.hours?.[dayInClinicTz];

    if (!clinicDayHours || clinicDayHours.isClosed) {
      if (clinic.isOpenNow && (!clinicDayHours || !clinicDayHours.open)) return true;
      return false;
    }

    if (clinicDayHours.segments && clinicDayHours.segments.length > 0) {
      for (const segment of clinicDayHours.segments) {
        const openMom = moment.tz(`${clinicMom.format('YYYY-MM-DD')} ${segment.open}`, 'YYYY-MM-DD HH:mm', clinic.timezone);
        const closeMom = moment.tz(`${clinicMom.format('YYYY-MM-DD')} ${segment.close}`, 'YYYY-MM-DD HH:mm', clinic.timezone);
        if (clinicMom.isBetween(openMom, closeMom, null, '[]')) {
          return true;
        }
      }
      return false;
    } else if (clinicDayHours.open && clinicDayHours.close) {
      const openMom = moment.tz(`${clinicMom.format('YYYY-MM-DD')} ${clinicDayHours.open}`, 'YYYY-MM-DD HH:mm', clinic.timezone);
      const closeMom = moment.tz(`${clinicMom.format('YYYY-MM-DD')} ${clinicDayHours.close}`, 'YYYY-MM-DD HH:mm', clinic.timezone);
      return clinicMom.isBetween(openMom, closeMom, null, '[]');
    }

    return false;
  } catch (e) {
    return false;
  }
};

// --- Sub-components (Extracted to prevent re-rendering issues) ---

const StatCard = memo(({ icon: Icon, title, value, subtitle, color }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center justify-between transition-all hover:shadow-md hover:-translate-y-0.5`}>
    <div>
      <p className="text-sm font-semibold text-gray-500 mb-1 tracking-wide uppercase">{title}</p>
      <p className="text-3xl font-extrabold text-gray-900">{value}</p>
      <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
    </div>
    <div className={`p-4 rounded-full ${color.bg} ${color.text}`}>
      <Icon className="w-8 h-8" strokeWidth={2} />
    </div>
  </div>
));

const TimeCard = memo(({ timezone, label, color, currentTime }) => {
  let time = "N/A", date = "";
  try {
    time = moment(currentTime).tz(timezone).format('hh:mm:ss A');
    date = moment(currentTime).tz(timezone).format('ddd, MMM D, YYYY');
  } catch (e) { }

  return (
    <div className={`bg-gradient-to-br ${color} rounded-2xl shadow-lg p-6 text-white overflow-hidden relative group`}>
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Globe className="w-24 h-24" />
      </div>
      <div className="relative z-10">
        <div className="flex items-center mb-4">
          <Clock className="w-5 h-5 mr-2 opacity-80" />
          <p className="text-sm font-semibold tracking-wide uppercase opacity-90">{label}</p>
        </div>
        <p className="text-4xl lg:text-5xl font-extrabold mb-1 tracking-tight">{time}</p>
        <p className="text-sm font-medium opacity-80">{date}</p>
      </div>
    </div>
  );
});

const ClinicCard = memo(({ clinic, currentTime }) => {
  const [showAllHours, setShowAllHours] = useState(false);
  const isOpen = clinic.currentIsOpen;

  let todayHours = { open: null, close: null, isClosed: true };
  try {
    const clinicMom = moment(currentTime).tz(clinic.timezone);
    const dayInClinicTz = clinicMom.format('dddd').toLowerCase();
    if (clinic.hours && clinic.hours[dayInClinicTz]) {
      todayHours = clinic.hours[dayInClinicTz];
    }
  } catch (e) { }

  const openingTimes = formatTimeDisplay(todayHours.open, clinic.timezone, currentTime);
  const closingTimes = formatTimeDisplay(todayHours.close, clinic.timezone, currentTime);

  let localCurrentTime = "N/A", estCurrentTime = "N/A", slCurrentTime = "N/A";
  try {
    localCurrentTime = moment(currentTime).tz(clinic.timezone).format('HH:mm:ss');
    estCurrentTime = moment(currentTime).tz('America/New_York').format('HH:mm:ss');
    slCurrentTime = moment(currentTime).tz('Asia/Colombo').format('HH:mm:ss');
  } catch (e) { }

  return (
    <div className={`bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full border border-gray-100 ${isOpen ? 'ring-1 ring-green-400' : ''}`}>
      <div className={`h-2 w-full ${isOpen ? 'bg-green-400' : 'bg-gray-300'}`}></div>
      <div className="p-6 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 pr-3">
            <h3 className="text-lg font-bold text-gray-900 mb-1 leading-tight">{clinic.name}</h3>
            <div className="flex items-start text-gray-500 text-sm mt-2">
              <MapPin size={16} className="mr-1.5 mt-0.5 shrink-0 text-gray-400" />
              <span className="leading-snug">{clinic.location}</span>
            </div>
          </div>
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 shadow-sm ${isOpen ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
            {isOpen ? '🟢 OPEN' : '⚪ CLOSED'}
          </div>
        </div>

        <div className="flex-1"></div>

        <div className="bg-gray-50 rounded-xl p-4 mb-4 mt-4 border border-gray-100">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center">
            <Clock size={12} className="mr-1.5" /> Live Synchronization
          </p>
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-gray-600">Local Time</span>
              <span className="font-mono font-semibold text-gray-900 bg-white px-2.5 py-1 rounded-md shadow-sm border border-gray-200">{localCurrentTime}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-gray-600">EST Time</span>
              <span className="font-mono font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">{estCurrentTime}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-gray-600">SL Time</span>
              <span className="font-mono font-semibold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-md border border-orange-100">{slCurrentTime}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Opening</p>
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Local</span>
                <span className="font-semibold text-gray-800">{openingTimes.local}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">EST</span>
                <span className="font-semibold text-blue-700">{openingTimes.est}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">SL</span>
                <span className="font-semibold text-orange-700">{openingTimes.sriLanka}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Closing</p>
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Local</span>
                <span className="font-semibold text-gray-800">{closingTimes.local}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">EST</span>
                <span className="font-semibold text-blue-700">{closingTimes.est}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">SL</span>
                <span className="font-semibold text-orange-700">{closingTimes.sriLanka}</span>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowAllHours(!showAllHours)}
          className="w-full mt-5 py-2.5 border border-indigo-100 rounded-xl text-sm font-semibold text-indigo-700 hover:bg-indigo-50 flex items-center justify-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Calendar size={16} />
          {showAllHours ? 'Hide Full Schedule' : 'View Full Schedule'}
          {showAllHours ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showAllHours && (
          <div className="mt-4 pt-4 border-t border-gray-100 animate-in fade-in slide-in-from-top-2">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
              Weekly Schedule <span className="normal-case text-gray-400 font-medium">({clinic.timezone})</span>
            </h4>
            <div className="space-y-1.5 text-sm">
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                const hs = clinic.hours?.[day] || { isClosed: true };
                let clinicMom = moment(currentTime).tz(clinic.timezone);
                const isToday = day === clinicMom.format('dddd').toLowerCase();

                return (
                  <div key={day} className={`flex justify-between items-center px-3 py-2 rounded-lg ${isToday ? 'bg-indigo-50 text-indigo-800 font-semibold ring-1 ring-indigo-200 shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}>
                    <span className="capitalize">{day} {isToday && <span className="ml-1 text-xs text-indigo-500 font-bold max-[400px]:hidden">(Today)</span>}</span>
                    <span className={`font-medium ${isToday ? 'text-indigo-900' : 'text-gray-800'}`}>
                      {hs.isClosed || !hs.open ? 'Closed' : hs.open === '00:00' && hs.close === '23:59' ? 'Open 24 Hours' : clinic[day] || `${hs.open} - ${hs.close}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
});

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8000' : '');
// For production deployment on Vercel, if API_URL is empty, use relative paths
const getCleanUrl = (path) => {
  if (!API_URL) {
    // In production, use relative paths which will route through Vercel's API routes
    return path.startsWith('/') ? path : '/' + path;
  }
  return `${API_URL}${path.startsWith('/') ? path : '/' + path}`;
};

const AdminPanel = ({
  adminAuth,
  handleAdminAuth,
  authForm,
  setAuthForm,
  setIsAdminMode,
  setAdminAuth,
  clinics,
  fetchClinics
}) => {
  const [formMode, setFormMode] = useState(null);
  const [activeClinic, setActiveClinic] = useState(null);
  const [adminSearchTerm, setAdminSearchTerm] = useState('');

  const filteredAdminClinics = useMemo(() => {
    return clinics.filter(c =>
      c.name.toLowerCase().includes(adminSearchTerm.toLowerCase()) ||
      c.location.toLowerCase().includes(adminSearchTerm.toLowerCase())
    );
  }, [clinics, adminSearchTerm]);

  const defaultForm = {
    clinic_name: '', address: '', timezone: 'Europe/London',
    hours: {
      monday: { open: '08:00', close: '18:00', isClosed: false },
      tuesday: { open: '08:00', close: '18:00', isClosed: false },
      wednesday: { open: '08:00', close: '18:00', isClosed: false },
      thursday: { open: '08:00', close: '18:00', isClosed: false },
      friday: { open: '08:00', close: '18:00', isClosed: false },
      saturday: { open: '08:00', close: '13:00', isClosed: true },
      sunday: { open: '00:00', close: '00:00', isClosed: true }
    }
  };

  const openForm = (mode, clinic = null) => {
    setFormMode(mode);
    if (clinic) {
      setActiveClinic({ ...clinic, hours: clinic.hours || defaultForm.hours });
    } else {
      setActiveClinic(defaultForm);
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this clinic? This action cannot be undone.")) return;
    try {
      await fetch(getCleanUrl(`/api/clinics/${id}`), { method: 'DELETE' });
      fetchClinics();
    } catch (e) {
      alert("Failed to delete clinic.");
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const method = formMode === 'create' ? 'POST' : 'PUT';
      const url = formMode === 'create' ? getCleanUrl('/api/clinics') : getCleanUrl(`/api/clinics/${activeClinic.id}`);

      const payload = {
        clinic_name: activeClinic.clinic_name || activeClinic.name,
        address: activeClinic.address || activeClinic.location,
        timezone: activeClinic.timezone,
        parsedHours: activeClinic.hours
      };

      console.log('Submitting to:', url, 'with payload:', payload);

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || `HTTP ${response.status}`);
      }

      alert(`Clinic ${formMode === 'create' ? 'created' : 'updated'} successfully!`);
      setFormMode(null);
      fetchClinics();
    } catch (e) {
      console.error('Error saving clinic:', e);
      alert("Error saving: " + e.message);
    }
  }

  if (!adminAuth) {
    return (
      <div className="flex flex-col items-center justify-center p-10 bg-white rounded-3xl shadow-xl border border-gray-100 mt-12 max-w-md mx-auto relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
        <button
          onClick={() => setIsAdminMode(false)}
          className="absolute top-6 left-6 p-2 text-gray-400 hover:text-indigo-600 bg-gray-50 hover:bg-indigo-50 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500"
          title="Back to Dashboard"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
        </button>

        <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-6 mt-4 shadow-sm border border-indigo-100">
          <ShieldCheck className="w-10 h-10" strokeWidth={1.5} />
        </div>
        <h2 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">Admin Portal</h2>
        <p className="text-gray-500 mb-8 text-center text-sm">Securely manage your clinic schedules.</p>

        <form onSubmit={handleAdminAuth} className="w-full space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 ml-1">Username</label>
            <input
              type="text"
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all bg-gray-50 hover:bg-white focus:bg-white"
              value={authForm.username}
              onChange={e => setAuthForm({ ...authForm, username: e.target.value })}
              placeholder="Enter username"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 ml-1">Password</label>
            <input
              type="password"
              required
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all bg-gray-50 hover:bg-white focus:bg-white"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              placeholder="Enter password"
            />
          </div>


          <button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 text-white py-3.5 rounded-xl font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
            Authenticate Identity
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mt-8 overflow-hidden">
      <div className="p-6 md:p-8 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-50/50">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-3 text-gray-900">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            Central Management
          </h2>
          <p className="text-sm text-gray-500 mt-2">Add, edit, or remove clinic branch operations across all international zones.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => openForm('create')} className="bg-indigo-600 hover:bg-indigo-700 hover:shadow-md text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all">
            <Plus size={18} /> Add Location
          </button>
          <button onClick={() => { setAdminAuth(false); setIsAdminMode(false); }} className="bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm">
            Sign Out
          </button>
        </div>
      </div>

      {formMode && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-2xl font-extrabold text-gray-900">{formMode === 'create' ? 'Establish New Location' : 'Modify Operating Hours'}</h3>
              <button onClick={() => setFormMode(null)} className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form id="clinic-form" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Clinic Name</label>
                    <input required type="text" className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 focus:bg-white transition-all shadow-sm"
                      value={activeClinic.name || activeClinic.clinic_name || ''}
                      onChange={e => setActiveClinic({ ...activeClinic, name: e.target.value, clinic_name: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Time Zone (IANA)</label>
                    <input required type="text" className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 focus:bg-white transition-all shadow-sm font-mono text-sm"
                      value={activeClinic.timezone || 'Europe/London'}
                      onChange={e => setActiveClinic({ ...activeClinic, timezone: e.target.value })} placeholder="Europe/London" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Full Address</label>
                  <input required type="text" className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 focus:bg-white transition-all shadow-sm"
                    value={activeClinic.location || activeClinic.address || ''}
                    onChange={e => setActiveClinic({ ...activeClinic, location: e.target.value, address: e.target.value })} />
                </div>

                <div className="mt-8">
                  <h4 className="font-extrabold text-gray-900 border-b border-gray-200 pb-3 mb-5">Weekly Active Roster</h4>
                  <div className="space-y-3">
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(d => (
                      <div key={d} className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 p-4 rounded-xl border ${!activeClinic.hours[d].isClosed ? 'bg-white border-indigo-100 shadow-sm' : 'bg-gray-50 border-gray-100'} transition-colors`}>
                        <div className="w-28 font-bold capitalize text-gray-700">{d}</div>
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <div className="relative inline-block w-10 mr-2 align-middle select-none transition duration-200 ease-in">
                            <input type="checkbox" className="peer sr-only" checked={!activeClinic.hours[d].isClosed}
                              onChange={e => {
                                const h = { ...activeClinic.hours };
                                h[d] = { ...h[d], isClosed: !e.target.checked };
                                setActiveClinic({ ...activeClinic, hours: h });
                              }}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
                          </div>
                          <span className={`text-sm font-medium ${!activeClinic.hours[d].isClosed ? 'text-indigo-700' : 'text-gray-500'}`}>
                            {!activeClinic.hours[d].isClosed ? 'Active' : 'Offline'}
                          </span>
                        </label>
                        {!activeClinic.hours[d].isClosed && (
                          <div className="flex items-center gap-3 mt-2 sm:mt-0">
                            <input type="time" className="border border-gray-200 p-2 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none" value={activeClinic.hours[d].open || '08:00'}
                              onChange={e => {
                                const h = { ...activeClinic.hours };
                                h[d] = { ...h[d], open: e.target.value };
                                setActiveClinic({ ...activeClinic, hours: h });
                              }}
                            />
                            <span className="text-sm font-medium text-gray-400">to</span>
                            <input type="time" className="border border-gray-200 p-2 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none" value={activeClinic.hours[d].close || '18:00'}
                              onChange={e => {
                                const h = { ...activeClinic.hours };
                                h[d] = { ...h[d], close: e.target.value };
                                setActiveClinic({ ...activeClinic, hours: h });
                              }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-gray-100 bg-gray-50/80 flex flex-col-reverse sm:flex-row justify-end gap-3">
              <button type="button" onClick={() => setFormMode(null)} className="px-6 py-3 border border-gray-300 bg-white rounded-xl font-bold text-gray-700 hover:bg-gray-50 transition-colors">Abort Modifications</button>
              <button type="submit" form="clinic-form" className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 hover:shadow-lg flex items-center justify-center gap-2 transition-all">
                <Save size={18} /> Confirm & Deploy
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 sm:p-6 border-b border-gray-100 bg-white shadow-sm z-10 relative">
        <div className="relative max-w-xl">
          <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search entire database by clinic name or location..."
            value={adminSearchTerm}
            onChange={(e) => setAdminSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:border-transparent outline-none transition-all font-medium placeholder-gray-400 text-gray-900"
          />
        </div>
      </div>

      <div className="overflow-x-auto max-h-[800px] overflow-y-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 uppercase text-xs font-extrabold tracking-wider sticky top-0 z-10">
            <tr>
              <th className="px-6 py-5">Verified Location Map</th>
              <th className="px-6 py-5">Regional Settings</th>
              <th className="px-6 py-5 text-right w-32">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredAdminClinics.map(c => (
              <tr key={c.id} className="hover:bg-indigo-50/40 transition-colors group">
                <td className="px-6 py-4">
                  <div className="font-bold text-gray-900 text-base">{c.name}</div>
                  <div className="text-sm text-gray-500 truncate max-w-sm mt-1 flex items-center gap-1.5"><MapPin size={12} /> {c.location}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                    <Globe size={12} className="mr-1.5" /> {c.timezone}
                  </div>
                </td>
                <td className="px-6 py-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openForm('edit', c)} className="p-2.5 text-indigo-600 hover:bg-indigo-100 rounded-xl transition-colors mr-2 shadow-sm border border-transparent hover:border-indigo-200 bg-white">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} className="p-2.5 text-rose-600 hover:bg-rose-100 rounded-xl transition-colors shadow-sm border border-transparent hover:border-rose-200 bg-white">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredAdminClinics.length === 0 && (
          <div className="p-12 text-center text-gray-500 font-medium">
            No clinics found matching your search term.
          </div>
        )}
      </div>
    </div>
  )
};

// --- Main Application Component ---

const VetClinicDashboard = () => {
  const [currentTime, setCurrentTime] = useState(new Date());

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCountry, setFilterCountry] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminAuth, setAdminAuth] = useState(false);
  const [authForm, setAuthForm] = useState({ username: '', password: '' });

  const fetchClinics = async () => {
    try {
      const res = await fetch(getCleanUrl('/api/clinics'));
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const mappedData = data.data.map(c => ({
        ...c,
        id: c._id,
        name: c.clinic_name || 'Unknown',
        location: c.address || 'Unknown',
        country: c.country || getCountryFromAddress(c.address) || 'Unknown',
        hours: c.parsedHours || {}
      }));

      setClinics(mappedData);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinics();
    const interval = setInterval(fetchClinics, 300000); // Admin refresh heartbeat
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAdminAuth = (e) => {
    e.preventDefault();
    if (authForm.username === 'admin' && authForm.password === 'admin123') {
      setAdminAuth(true);
      setAuthForm({ username: '', password: '' }); // Clear
    } else {
      alert("Invalid credentials. Please attempt authentication again.");
    }
  };

  // Memoized so we don't block render on every ticking second unless minutes genuinely change open/close logic
  // We utilize currentTime as a fast ref inside the component itself for purely UI string displays, 
  // but structural filtering is driven by minute precision to maintain strict performance metrics.
  const currentMinuteStamp = Math.floor(currentTime.getTime() / 60000);

  const filteredAndSortedClinics = useMemo(() => {
    return clinics
      .map(clinic => ({
        ...clinic,
        currentIsOpen: isClinicOpen(clinic, new Date(currentMinuteStamp * 60000))
      }))
      .filter(clinic => {
        const matchesSearch = clinic.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          clinic.location.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCountry = filterCountry === 'all' || clinic.country === filterCountry;
        const matchesStatus = filterStatus === 'all' ||
          (filterStatus === 'open' && clinic.currentIsOpen) ||
          (filterStatus === 'closed' && !clinic.currentIsOpen);
        return matchesSearch && matchesCountry && matchesStatus;
      })
      .sort((a, b) => {
        if (a.currentIsOpen && !b.currentIsOpen) return -1;
        if (!a.currentIsOpen && b.currentIsOpen) return 1;
        return 0;
      });
  }, [clinics, searchTerm, filterCountry, filterStatus, currentMinuteStamp]);

  const openCount = useMemo(() => {
    return filteredAndSortedClinics.filter(c => c.currentIsOpen).length;
  }, [filteredAndSortedClinics]);

  const countries = [...new Set(clinics.map(c => c.country))].filter(Boolean).sort();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-6 bg-white p-12 rounded-3xl shadow-xl">
          <RefreshCw className="w-12 h-12 text-indigo-500 animate-spin" strokeWidth={2.5} />
          <p className="text-xl font-extrabold text-gray-800 tracking-tight">Syncing Network Database</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-red-100 max-w-lg text-center">
          <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-3 tracking-tight">Database Connectivity Error</h2>
          <p className="text-gray-500 mb-8 leading-relaxed">{error}</p>
          <button onClick={() => window.location.reload()} className="px-8 py-3.5 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition shadow-md w-full">Re-establish Connection</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Header Pipeline */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5">
          <div className="flex items-center gap-6">
            <img src="/logo.svg" alt="Vetstoria Logo" className="h-9 hover:opacity-80 transition-opacity cursor-pointer" />
            <div className="hidden sm:block w-px h-8 bg-gray-200"></div>
            <h1 className="hidden sm:block text-xl font-extrabold tracking-tight text-gray-900">EU Clinic <span className="text-indigo-600">Ops Board</span></h1>
          </div>
          <div className="flex-shrink-0 w-full sm:w-auto flex justify-end">
            {!isAdminMode && (
              <button
                onClick={() => setIsAdminMode(true)}
                className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-5 py-2 rounded-xl transition-all font-bold text-sm shadow-sm hover:shadow"
              >
                <LogIn size={16} /> Admin Portal
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {isAdminMode ? (
          <AdminPanel
            adminAuth={adminAuth}
            handleAdminAuth={handleAdminAuth}
            authForm={authForm}
            setAuthForm={setAuthForm}
            setIsAdminMode={setIsAdminMode}
            setAdminAuth={setAdminAuth}
            clinics={clinics}
            fetchClinics={fetchClinics}
          />
        ) : (
          <>
            {/* Mission Header */}
            <div className="mb-10 max-w-3xl">
              <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 mb-4 leading-tight">Global Roster Tracking Operations</h2>
              <p className="text-xl text-gray-500 font-medium">Monitoring independent timezone logistics and operating availability across multiple European vectors.</p>
            </div>

            {/* Clocks Pipeline */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <TimeCard currentTime={currentTime} timezone="America/New_York" label="Eastern (EST)" color="from-[#1E293B] to-[#334155]" />
              <TimeCard currentTime={currentTime} timezone="Asia/Colombo" label="Sri Lanka (IST)" color="from-indigo-600 to-indigo-800" />
              <TimeCard currentTime={currentTime} timezone="Europe/London" label="EU Time (GMT)" color="from-purple-600 to-purple-800" />
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              <StatCard icon={Building2} title="Entities" value={filteredAndSortedClinics.length > 0 ? filteredAndSortedClinics.length : clinics.length} subtitle={searchTerm ? "Filtered query" : "Network total"} color={{ bg: 'bg-blue-50', text: 'text-blue-600' }} />
              <StatCard icon={TrendingUp} title="Open Now" value={openCount} subtitle="Live operations" color={{ bg: 'bg-emerald-50', text: 'text-emerald-600' }} />
              <StatCard icon={Clock} title="Offline" value={filteredAndSortedClinics.length - openCount} subtitle="Past business hours" color={{ bg: 'bg-rose-50', text: 'text-rose-600' }} />
              <StatCard icon={Globe} title="Coverage" value={countries.length} subtitle="Operational sectors" color={{ bg: 'bg-purple-50', text: 'text-purple-600' }} />
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-10">
              <div className="flex flex-col lg:flex-row gap-5">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search query (ID, Name, Location)..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:border-transparent outline-none transition-all font-medium placeholder-gray-400 text-gray-900"
                  />
                </div>

                <div className="flex gap-5">
                  <div className="relative w-full lg:w-64">
                    <Filter className="absolute left-4 top-3.5 text-gray-400" size={20} />
                    <select
                      value={filterCountry}
                      onChange={(e) => setFilterCountry(e.target.value)}
                      className="w-full pl-12 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:border-transparent appearance-none outline-none cursor-pointer text-gray-700 font-bold transition-all shadow-sm"
                    >
                      <option value="all">Global Zones</option>
                      {countries.map(country => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-500"><ChevronDown size={16} /></div>
                  </div>

                  <div className="relative w-full lg:w-56">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <span className={`w-2.5 h-2.5 rounded-full ${filterStatus === 'open' ? 'bg-green-500' : filterStatus === 'closed' ? 'bg-gray-400' : 'bg-indigo-500'}`}></span>
                    </div>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:border-transparent appearance-none outline-none cursor-pointer text-gray-700 font-bold transition-all shadow-sm"
                    >
                      <option value="all">All Telemetry</option>
                      <option value="open">Active Operations (Open)</option>
                      <option value="closed">Offline Network (Closed)</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-500"><ChevronDown size={16} /></div>
                  </div>
                </div>
              </div>

              {(searchTerm || filterCountry !== 'all' || filterStatus !== 'all') && (
                <div className="mt-5 pt-5 border-t border-gray-100 flex justify-between items-center animate-in fade-in">
                  <span className="text-sm font-semibold text-gray-500">Yielding {filteredAndSortedClinics.length} network results</span>
                  <button
                    onClick={() => { setSearchTerm(''); setFilterCountry('all'); setFilterStatus('all') }}
                    className="text-xs font-bold uppercase tracking-wider text-rose-600 hover:text-rose-700 px-4 py-2 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors flex items-center gap-1.5"
                  ><X size={14} /> Reset View Parameters</button>
                </div>
              )}
            </div>

            {/* Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-8">
              {filteredAndSortedClinics.slice(0, 100).map(clinic => (
                <ClinicCard key={clinic.id} clinic={clinic} currentTime={currentTime} />
              ))}
            </div>

            {filteredAndSortedClinics.length > 100 && (
              <div className="text-center mt-12 mb-4 py-6 text-gray-500 font-semibold bg-white border border-gray-200 rounded-2xl shadow-sm">
                Bandwidth limit reached. Viewing first 100 modules. Restructure filter protocols to isolate target sectors.
              </div>
            )}

            {filteredAndSortedClinics.length === 0 && (
              <div className="text-center py-24 bg-white rounded-3xl shadow-sm border border-gray-100">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-2xl font-extrabold text-gray-900 mb-2">Zero Matches Extracted</h3>
                <p className="text-gray-500 font-medium">The query constraints failed to produce results inside the database.</p>
              </div>
            )}
          </>
        )}

        <div className="mt-16 text-center text-sm font-semibold text-gray-400 py-8 border-t border-gray-200 flex flex-col items-center justify-center gap-2">
          <img src="/logo.svg" className="h-4 opacity-50 grayscale mb-2" />
          <p>Vetstoria Global Administration Portal 2026</p>
          <p className="font-medium text-xs">Developed by Sadeesha Jay</p>
        </div>
      </div>
    </div>
  );
};

export default VetClinicDashboard;
