import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc 
} from 'firebase/firestore';
import { UserSession } from '../App.tsx';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { 
  Trophy, 
  ChevronDown, 
  ChevronUp, 
  User, 
  Calendar, 
  Clock, 
  MapPin, 
  Send, 
  ArrowLeft,
  AlertCircle,
  Loader2,
  ClipboardCheck,
  ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Member, AttendanceRecord, AttendanceStatus, AppSettings } from '../types.ts';

export default function Absensi({ session }: { session: UserSession }) {
  const navigate = useNavigate();
  const [members, setMembers] = useState<Member[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [showAllRank, setShowAllRank] = useState(false);
  
  // Form State
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [status, setStatus] = useState<AttendanceStatus>('hadir');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Fetch data
  useEffect(() => {
    const unsubMembers = onSnapshot(collection(db, 'members'), (snap) => {
      setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() } as Member)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'members'));

    const monthKey = format(new Date(), 'yyyy-MM');
    const unsubAttend = onSnapshot(
      query(collection(db, 'attendance'), where('monthKey', '==', monthKey)),
      (snap) => {
        setAttendance(snap.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
    );

    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (snap) => {
      if (snap.exists()) setSettings(snap.data() as AppSettings);
      else setSettings({ attendanceEnabled: true, lastUpdated: new Date().toISOString() });
    });

    return () => {
      unsubMembers();
      unsubAttend();
      unsubSettings();
    };
  }, []);

  // Leaderboard Calculation
  const leaderboard = useMemo(() => {
    const counts: Record<string, { name: string; count: number; lastTime: number }> = {};
    attendance.forEach(a => {
      if (!counts[a.name]) counts[a.name] = { name: a.name, count: 0, lastTime: 0 };
      if (a.status === 'hadir') {
        counts[a.name].count += 1;
        const time = new Date(a.timestamp).getTime();
        // Speed check: use earliest arrival? User said "kecepatan absensi"
        if (counts[a.name].lastTime === 0 || time < counts[a.name].lastTime) {
          counts[a.name].lastTime = time;
        }
      }
    });

    return Object.values(counts).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.lastTime - b.lastTime; // Faster (smaller time) is better
    });
  }, [attendance]);

  const filteredMembers = useMemo(() => {
    if (!name || name.length < 2) return [];
    return members.filter(m => m.name.toLowerCase().includes(name.toLowerCase())).slice(0, 5);
  }, [name, members]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings?.attendanceEnabled) return;
    setLoading(true);

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const upperName = name.toUpperCase();

      // Check if already attended
      const q = query(
        collection(db, 'attendance'),
        where('name', '==', upperName),
        where('dateKey', '==', today)
      );
      const snap = await getDocs(q);

      if (!snap.empty) {
        alert('Anda sudah melakukan absensi hari ini!');
        setLoading(false);
        return;
      }

      // Get Location
      let location = null;
      try {
        const pos = await new Promise<GeolocationPosition>((res, rej) => {
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 });
        });
        location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } catch (e) {
        console.warn('Location access denied');
      }

      const timestamp = new Date().toISOString();
      const attendanceData: any = {
        name: upperName,
        dob,
        status,
        description,
        timestamp,
        monthKey: format(new Date(timestamp), 'yyyy-MM'),
        dateKey: today,
        memberId: members.find(m => m.name.toUpperCase() === upperName)?.id || 'unknown'
      };

      if (location) {
        attendanceData.location = location;
      }

      await addDoc(collection(db, 'attendance'), attendanceData);

      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
      setName('');
      setDob('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'attendance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 md:p-8 max-w-[1200px] mx-auto w-full pb-20 md:pb-24 relative overflow-hidden">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 w-[40%] h-[20%] bg-blue-600/5 blur-[80px] md:blur-[120px] -z-10 rounded-full" />
      
      <header className="flex items-center justify-between mb-6 md:mb-10 h-16 md:h-20 glass-panel px-5 md:px-8 rounded-[24px] md:rounded-[32px] sticky top-4 z-40">
        <div className="flex items-center gap-4 md:gap-5">
          <button 
            onClick={() => navigate('/home')} 
            className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-white rounded-xl md:rounded-2xl shadow-sm border border-slate-200 text-slate-900 hover:text-blue-600 transition-all active:scale-95"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex flex-col">
            <h1 className="text-lg md:text-xl font-display font-black tracking-tight text-slate-900 leading-none">
              Absensi <span className="text-blue-600 px-1">Digital</span>
            </h1>
            <p className="text-[8px] md:text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mt-0.5 md:mt-1">Verification Terminal</p>
          </div>
        </div>
        
        {!settings?.attendanceEnabled ? (
          <div className="flex items-center gap-2 md:gap-3 px-3 md:px-6 py-1.5 md:py-2.5 bg-red-50 text-red-600 border border-red-100 rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest">
            <AlertCircle size={14} /> Closed
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-3 px-6 py-2.5 bg-green-50 text-green-600 border border-green-100 rounded-full text-[10px] font-black uppercase tracking-widest">
            <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse" /> Live Terminal
          </div>
        )}
      </header>
      
      <div className="grid grid-cols-12 gap-6 md:gap-8 items-start">
        {/* Hall of Fame - Leaderboard */}
        <section className="col-span-12 lg:col-span-4 flex flex-col gap-5 md:gap-6 order-2 lg:order-1">
          <div className="bg-white rounded-[32px] md:rounded-[40px] p-6 md:p-8 border border-slate-200 shadow-xl shadow-slate-200/40">
            <div className="flex items-center justify-between mb-6 md:mb-8">
              <h3 className="font-display font-black text-lg md:text-xl text-slate-900 uppercase tracking-tight flex items-center gap-2 md:gap-3">
                <Trophy className="text-amber-500 w-5 h-5 md:w-6 md:h-6" /> Teraktif
              </h3>
              <span className="text-[8px] md:text-[10px] bg-slate-900 text-white font-black px-3 md:px-4 py-1.5 rounded-full uppercase tracking-widest">M-05</span>
            </div>
            
            <div className="space-y-3 md:space-y-4">
              {leaderboard.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-[28px] border border-dashed border-slate-200">
                  <ClipboardCheck size={28} className="mx-auto mb-2 text-slate-200" />
                  <p className="font-display font-bold text-slate-400 uppercase tracking-widest text-[9px]">Awaiting Data</p>
                </div>
              ) : (
                leaderboard.slice(0, showAllRank ? undefined : 4).map((player, idx) => (
                  <motion.div 
                    key={idx} 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`flex items-center justify-between p-4 md:p-5 rounded-[24px] md:rounded-[28px] border transition-all ${idx === 0 ? 'bg-blue-600 border-blue-600 shadow-xl shadow-blue-500/20' : 'bg-slate-50 border-slate-100'}`}
                  >
                    <div className="flex items-center gap-4 md:gap-5">
                      <div className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-xl md:rounded-2xl font-display font-black text-xs md:text-sm relative ${
                        idx === 0 ? 'bg-white text-blue-600' : 'bg-white text-slate-400 border border-slate-100 shadow-xs'
                      }`}>
                        {player.name.charAt(0).toUpperCase()}
                        {idx < 3 && <span className="absolute -top-1 -right-1 text-sm">{idx === 0 ? '🏆' : idx === 1 ? '🥈' : '🥉'}</span>}
                      </div>
                      <div>
                        <p className={`font-display font-black text-xs md:text-sm uppercase tracking-tight ${idx === 0 ? 'text-white' : 'text-slate-900'}`}>
                          {player.name}
                        </p>
                        <p className={`text-[9px] font-bold uppercase tracking-[0.2em] ${idx === 0 ? 'text-blue-100' : 'text-slate-400'}`}>
                          {player.count} Checkins
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {leaderboard.length > 4 && (
              <button 
                onClick={() => setShowAllRank(!showAllRank)}
                className="w-full mt-6 py-4 bg-slate-900 text-white rounded-[24px] text-[10px] font-black uppercase tracking-[0.3em] hover:bg-blue-600 transition-all shadow-xl shadow-slate-900/10"
              >
                {showAllRank ? 'Show Less' : `View All (${leaderboard.length})`}
              </button>
            )}
          </div>
          
          {/* Quick Stats Card */}
          <div className="bg-slate-900 rounded-[32px] md:rounded-[40px] p-6 md:p-8 text-white relative overflow-hidden shadow-2xl shadow-blue-900/10">
             <div className="absolute top-0 right-0 p-6 md:p-8 text-white/5 pointer-events-none">
               <Clock className="w-12 h-12 md:w-20 md:h-20" />
             </div>
             <p className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-blue-400 mb-2 md:mb-4">System Time</p>
             <h4 className="text-2xl md:text-4xl font-display font-black tracking-tighter mb-1 md:mb-2">{format(new Date(), 'HH:mm')}</h4>
             <p className="text-[10px] md:text-xs font-medium text-slate-400">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
          </div>
        </section>

        {/* Authorization Form */}
        <section className={`col-span-12 lg:col-span-8 bg-white rounded-[32px] md:rounded-[48px] p-8 md:p-14 border border-slate-200 shadow-2xl shadow-slate-200/50 relative overflow-hidden order-1 lg:order-2 ${!settings?.attendanceEnabled ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
          <div className="absolute top-0 left-0 w-full h-2 md:h-3 bg-linear-to-r from-blue-600 via-indigo-600 to-purple-600" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10 md:mb-16">
             <div>
               <h2 className="text-2xl md:text-4xl font-display font-black text-slate-900 tracking-tighter mb-2 uppercase">TERMINAL AKSES</h2>
               <p className="text-xs md:text-sm font-medium text-slate-400 font-display">Verifikasi identitas anggota Kopastama.</p>
             </div>
             <div className="hidden md:flex w-16 h-16 bg-slate-50 border border-slate-100 rounded-[28px] items-center justify-center text-slate-200">
               <User size={32} />
             </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 md:space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
              <div className="relative group">
                <label className="text-[10px] md:text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] ml-1 mb-2 md:mb-3 block">Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value.toUpperCase())}
                    placeholder="ENTER NAME..."
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] md:rounded-[28px] pl-12 pr-4 py-4 md:py-6 text-xs md:text-sm text-slate-900 font-display font-bold uppercase focus:bg-white focus:border-blue-600 outline-hidden transition-all shadow-sm"
                    required
                  />
                </div>
                {filteredMembers.length > 0 && name.length > 2 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-[28px] overflow-hidden z-30 shadow-2xl p-1.5 space-y-1">
                    {filteredMembers.map(m => (
                      <button 
                        key={m.id}
                        type="button" 
                        onClick={() => { setName(m.name.toUpperCase()); setDob(m.dob); }}
                        className="w-full p-4 text-left hover:bg-blue-600 hover:text-white transition-all rounded-[20px] text-[10px] font-black uppercase tracking-tight flex items-center justify-between group/item"
                      >
                        {m.name.toUpperCase()}
                        <ChevronRight size={14} className="opacity-0 group-hover/item:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] md:text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] ml-1 mb-2 md:mb-3 block">Date of Birth</label>
                <div className="relative group">
                  <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                  <input
                    type="text"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    placeholder="DD/MM/YYYY"
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] md:rounded-[28px] pl-12 pr-4 py-4 md:py-6 text-xs md:text-sm text-slate-900 font-bold focus:bg-white focus:border-blue-600 outline-hidden transition-all shadow-sm"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
              <div>
                <label className="text-[10px] md:text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] ml-1 mb-3 md:mb-4 block">Status</label>
                <div className="flex gap-2 md:gap-4">
                  {(['hadir', 'sakit', 'izin'] as AttendanceStatus[]).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={`flex-1 h-16 md:h-20 rounded-[20px] md:rounded-[28px] text-[10px] md:text-[11px] font-black uppercase tracking-widest transition-all border-2 ${
                        status === s 
                        ? 'bg-slate-900 border-slate-900 text-white shadow-xl shadow-slate-900/20' 
                        : 'bg-slate-50 border-slate-50 text-slate-400 hover:border-slate-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              
              <AnimatePresence>
                {status !== 'hadir' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="flex flex-col h-full"
                  >
                    <label className="text-[10px] md:text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] ml-1 mb-3 md:mb-4 block">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Reason for missing..."
                      className="flex-1 w-full bg-slate-50 border-2 border-slate-50 rounded-[20px] md:rounded-[28px] p-4 md:p-6 text-xs md:text-sm text-slate-900 font-bold focus:bg-white focus:border-blue-600 outline-hidden resize-none transition-all min-h-[100px]"
                      required
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="pt-4 md:pt-8">
              <button
                type="submit"
                disabled={loading || submitted}
                className={`w-full py-5 md:py-8 rounded-[28px] md:rounded-[36px] flex items-center justify-center gap-3 md:gap-4 font-black text-sm md:text-lg uppercase tracking-[0.2em] md:tracking-[0.3em] transition-all transform active:scale-[0.98] ${
                  submitted 
                  ? 'bg-green-600 text-white shadow-2xl shadow-green-600/30' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-[0_15px_40px_rgba(37,99,235,0.3)]'
                }`}
              >
                {loading ? (
                  <Loader2 className="animate-spin w-5 h-5 md:w-6 md:h-6" />
                ) : submitted ? (
                  'VERIFIED'
                ) : (
                  <><Send className="w-5 h-5 md:w-6 md:h-6" /> AUTHENTICATE</>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
