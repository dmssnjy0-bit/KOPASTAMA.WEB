import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  query, 
  orderBy,
  getDocs,
  setDoc
} from 'firebase/firestore';
import { 
  Users, 
  ClipboardList, 
  Trophy, 
  Info, 
  MessageSquare, 
  Plus, 
  X, 
  Trash2, 
  Edit3, 
  ArrowLeft,
  ChevronRight,
  PowerOff,
  Power,
  Image as ImageIcon,
  Upload,
  Clock,
  MapPin
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Member, AttendanceRecord, UserMessage, AppSettings, InformationItem, AdItem } from '../types.ts';
import { format } from 'date-fns';

export default function Admin() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<Member[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [messages, setMessages] = useState<UserMessage[]>([]);
  const [infoItems, setInfoItems] = useState<InformationItem[]>([]);
  const [adItems, setAdItems] = useState<AdItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddMedia, setShowAddMedia] = useState(false);
  const [mediaType, setMediaType] = useState<'info' | 'ad'>('info');
  const [mediaUrl, setMediaUrl] = useState('');
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editingAttendance, setEditingAttendance] = useState<AttendanceRecord | null>(null);

  // Form states
  const [newMember, setNewMember] = useState({ name: '', dob: '', address: '' });
  const [editAttendTime, setEditAttendTime] = useState('');

  useEffect(() => {
    if (editingAttendance) {
      setEditAttendTime(format(new Date(editingAttendance.timestamp), "yyyy-MM-dd'T'HH:mm"));
    }
  }, [editingAttendance]);

  useEffect(() => {
    const unsubMembers = onSnapshot(query(collection(db, 'members'), orderBy('name')), (snap) => {
      setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() } as Member)));
    });
    const unsubAttend = onSnapshot(query(collection(db, 'attendance'), orderBy('timestamp', 'desc')), (snap) => {
      setAttendance(snap.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord)));
    });
    const unsubMsgs = onSnapshot(query(collection(db, 'messages'), orderBy('timestamp', 'desc')), (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() } as UserMessage)));
    });
    const unsubInfo = onSnapshot(query(collection(db, 'information'), orderBy('createdAt', 'desc')), (snap) => {
      setInfoItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as InformationItem)));
    });
    const unsubAds = onSnapshot(query(collection(db, 'ads'), orderBy('createdAt', 'desc')), (snap) => {
      setAdItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as AdItem)));
    });
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (snap) => {
      if (snap.exists()) setSettings(snap.data() as AppSettings);
    });

    return () => {
      unsubMembers(); unsubAttend(); unsubMsgs(); unsubInfo(); unsubAds(); unsubSettings();
    };
  }, []);

  const handleAddMember = async () => {
    if (!newMember.name || !newMember.dob) return;
    try {
      await addDoc(collection(db, 'members'), { ...newMember, createdAt: new Date().toISOString() });
      setNewMember({ name: '', dob: '', address: '' });
      setShowAddMember(false);
    } catch (err) { handleFirestoreError(err, OperationType.CREATE, 'members'); }
  };

  const handleUpdateMember = async () => {
    if (!editingMember) return;
    try {
      const { id, ...data } = editingMember;
      await updateDoc(doc(db, 'members', id), data as any);
      setEditingMember(null);
    } catch (err) { handleFirestoreError(err, OperationType.UPDATE, 'members'); }
  };

  const handleDeleteMember = async (id: string) => {
    if (!confirm('Hapus anggota ini?')) return;
    try {
      await deleteDoc(doc(db, 'members', id));
      setEditingMember(null);
    } catch (err) { handleFirestoreError(err, OperationType.DELETE, 'members'); }
  };

  const handleToggleAttendance = async () => {
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        attendanceEnabled: !settings?.attendanceEnabled,
        lastUpdated: new Date().toISOString()
      });
    } catch (err) { handleFirestoreError(err, OperationType.WRITE, 'settings'); }
  };

  const handleAddInfo = (type: 'info' | 'ad') => {
    setMediaType(type);
    setMediaUrl('');
    setShowAddMedia(true);
  };

  const handleSaveMedia = async () => {
    if (!mediaUrl) return;
    try {
      await addDoc(collection(db, mediaType === 'info' ? 'information' : 'ads'), {
        imageUrl: mediaUrl,
        createdAt: new Date().toISOString()
      });
      setShowAddMedia(false);
      setMediaUrl('');
    } catch (err) { handleFirestoreError(err, OperationType.CREATE, mediaType); }
  };

  const deleteItem = async (collectionName: string, id: string) => {
    try {
      await deleteDoc(doc(db, collectionName, id));
    } catch (err) { handleFirestoreError(err, OperationType.DELETE, collectionName); }
  };

  const handleUpdateAttendance = async () => {
    if (!editingAttendance || !editAttendTime) return;
    try {
      const newDate = new Date(editAttendTime);
      await updateDoc(doc(db, 'attendance', editingAttendance.id), {
        timestamp: newDate.toISOString(),
        monthKey: format(newDate, 'yyyy-MM'),
        dateKey: format(newDate, 'yyyy-MM-dd')
      });
      setEditingAttendance(null);
    } catch (err) { handleFirestoreError(err, OperationType.UPDATE, 'attendance'); }
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'members':
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
              <div>
                <h3 className="font-bold text-slate-800">Database Anggota</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{members.length} Identitas Terdaftar</p>
              </div>
              <button 
                onClick={() => setShowAddMember(true)}
                className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center hover:bg-blue-600 transition-all shadow-xl shadow-slate-900/10 active:scale-95"
              >
                <Plus size={24} />
              </button>
            </div>
            
            <div className="grid gap-4">
              {members.map(m => (
                <motion.div 
                  key={m.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group hover:border-blue-500/30 transition-all"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 font-display font-black text-xl group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-display font-black text-slate-900 text-lg uppercase leading-tight">{m.name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{m.dob}</span>
                        <span className="w-1 h-1 bg-slate-200 rounded-full" />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-[150px]">{m.address || 'Alamat tidak diset'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button 
                      onClick={() => setEditingMember(m)} 
                      className="flex-1 sm:flex-none px-6 py-3 bg-slate-50 text-slate-900 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm"
                    >
                      Config Member
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 'attendance':
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
              <div>
                <h3 className="font-bold text-slate-800">Status Gerbang Absensi</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Gunakan untuk membuka/tutup sesi</p>
              </div>
              <button 
                onClick={handleToggleAttendance}
                className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-xs uppercase transition-all ${settings?.attendanceEnabled ? 'bg-green-600 text-white shadow-lg shadow-green-100' : 'bg-red-600 text-white shadow-lg shadow-red-100'}`}
              >
                {settings?.attendanceEnabled ? <><Power size={14} /> Aktif</> : <><PowerOff size={14} /> Tutup</>}
              </button>
            </div>
            
            <div className="grid gap-3">
              <h4 className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-4">Data Kehadiran Terbaru</h4>
              {attendance.map(a => (
                <motion.div 
                  key={a.id} 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm hover:border-blue-200 transition-all group"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-2 h-2 rounded-full ${a.status === 'hadir' ? 'bg-green-500' : 'bg-amber-500'}`} />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{a.status}</span>
                      </div>
                      <p className="font-bold text-slate-800 text-lg">{a.name}</p>
                    </div>
                    <button 
                      onClick={() => setEditingAttendance(a)}
                      className="p-2.5 bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                    >
                      <Edit3 size={16} />
                    </button>
                  </div>
                  
                  <div className="flex flex-wrap gap-4 text-[11px] font-medium text-slate-500 border-t border-slate-50 pt-4">
                    <div className="flex items-center gap-1.5"><Clock size={12} className="text-blue-500" /> {format(new Date(a.timestamp), 'dd/MM/yyyy HH:mm')}</div>
                    {a.location && <div className="flex items-center gap-1.5"><MapPin size={12} className="text-blue-500" /> {a.location.lat.toFixed(4)}, {a.location.lng.toFixed(4)}</div>}
                    {a.description && <div className="w-full mt-2 p-3 bg-slate-50 rounded-xl italic">"{a.description}"</div>}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );
      case 'messages':
        return (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm mb-4">
               <h3 className="font-bold text-slate-800">Pusat Pesan</h3>
               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Laporan dari Antarmuka Pengguna</p>
            </div>
            
            <div className="grid gap-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 px-10 text-center bg-slate-50 rounded-[40px] border border-dashed border-slate-200">
                   <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-200 mb-4 shadow-sm">
                      <MessageSquare size={32} />
                   </div>
                   <p className="font-display font-bold text-slate-400 uppercase tracking-widest text-xs">Inbox Hening</p>
                </div>
              )}
              {messages.map(m => (
                <div key={m.id} className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm relative group overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 -mr-6 -mt-6 rounded-full opacity-50 group-hover:bg-blue-600 transition-colors" />
                  
                  <div className="relative z-10">
                    <div className="flex justify-between items-center mb-4">
                       <div className="flex items-center gap-3">
                         <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center font-bold text-xs">
                           {m.name.charAt(0)}
                         </div>
                         <p className="font-display font-black text-slate-900 uppercase tracking-tight">{m.name}</p>
                       </div>
                       <span className="text-[9px] font-mono font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">{format(new Date(m.timestamp), 'dd/MM HH:mm')}</span>
                    </div>
                    
                    <div className="p-6 bg-slate-50 rounded-[28px] border border-slate-100 text-slate-700 text-sm leading-relaxed mb-6 font-medium">
                      {m.content}
                    </div>
                    
                    <button 
                      onClick={() => deleteItem('messages', m.id)} 
                      className="px-6 py-3 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2"
                    >
                      <Trash2 size={12} /> Hapus Selamanya
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'peringkat':
        const leaderboard = (() => {
          const counts: Record<string, { name: string; count: number; lastTime: number }> = {};
          attendance.forEach(a => {
            if (!counts[a.name]) counts[a.name] = { name: a.name, count: 0, lastTime: 0 };
            if (a.status === 'hadir') {
              counts[a.name].count += 1;
              const time = new Date(a.timestamp).getTime();
              if (counts[a.name].lastTime === 0 || time < counts[a.name].lastTime) {
                counts[a.name].lastTime = time;
              }
            }
          });
          return Object.values(counts).sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            return a.lastTime - b.lastTime;
          });
        })();
        return (
          <div className="space-y-6">
             <div className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-xl shadow-slate-200/50">
                <div className="flex items-center justify-between mb-10">
                  <div>
                    <h3 className="text-3xl font-display font-black text-slate-900 tracking-tighter uppercase leading-none">Hall of Fame</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Pejuang Absensi Kopastama</p>
                  </div>
                  <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500 shadow-inner">
                    <Trophy size={32} />
                  </div>
                </div>
                
                <div className="space-y-4">
                  {leaderboard.length === 0 && (
                    <div className="text-center py-20 bg-slate-50 rounded-[32px] border border-dashed border-slate-200">
                       <p className="font-display font-bold text-slate-400 uppercase tracking-widest text-xs">Belum ada data prestasi</p>
                    </div>
                  )}
                  {leaderboard.map((item, idx) => (
                    <motion.div 
                      key={idx} 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-center justify-between p-6 rounded-[32px] border transition-all ${idx === 0 ? 'bg-slate-900 text-white border-slate-900 shadow-2xl shadow-slate-900/20' : 'bg-white text-slate-900 border-slate-100 shadow-sm'}`}
                    >
                       <div className="flex items-center gap-6">
                         <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display font-black text-lg ${idx === 0 ? 'bg-blue-600 text-white' : idx === 1 ? 'bg-slate-200 text-slate-500' : idx === 2 ? 'bg-amber-100/50 text-amber-600' : 'bg-slate-50 text-slate-300'}`}>
                           {idx + 1}
                         </div>
                         <div>
                            <p className="font-display font-black text-lg uppercase tracking-tight">{item.name}</p>
                            <p className={`text-[10px] font-bold uppercase tracking-widest ${idx === 0 ? 'text-blue-400' : 'text-slate-400'}`}>
                              {idx === 0 ? 'Elite Attendant' : 'Verified Member'}
                            </p>
                         </div>
                       </div>
                       <div className="text-right">
                         <p className={`text-2xl font-display font-black ${idx === 0 ? 'text-white' : 'text-blue-600'}`}>{item.count}</p>
                         <p className={`text-[9px] font-bold uppercase tracking-widest ${idx === 0 ? 'text-slate-400' : 'text-slate-300'}`}>Check-ins</p>
                       </div>
                    </motion.div>
                  ))}
                </div>
             </div>
          </div>
        );
      case 'info-ads':
        return (
          <div className="space-y-12">
            <section>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <ImageIcon size={20} className="text-blue-500" /> Informasi Slider
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Muncul di carousel halaman utama</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {infoItems.map(item => (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={item.id} 
                    className="relative aspect-video rounded-[28px] overflow-hidden border border-slate-100 shadow-sm group hover:shadow-md transition-all"
                  >
                    <img src={item.imageUrl} className="w-full h-full object-cover" alt="Info" />
                    <div className="absolute top-4 right-4 z-10">
                      <button 
                        onClick={() => deleteItem('information', item.id)} 
                        className="w-10 h-10 bg-red-600/90 text-white rounded-xl flex items-center justify-center hover:bg-red-700 transition-all shadow-lg backdrop-blur-sm"
                        title="Hapus"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </motion.div>
                ))}
                <button 
                  onClick={() => handleAddInfo('info')}
                  className="aspect-video rounded-[28px] border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-400 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-500 transition-all group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus size={24} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest">Tambah Info</span>
                </button>
              </div>
            </section>

            <section>
              <div className="flex justify-between items-center mb-6 pt-6 border-t border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Upload size={20} className="text-blue-500" /> Iklan Popup
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Muncul pertama kali saat web dibuka</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {adItems.map(item => (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={item.id} 
                    className="relative aspect-[3/4] rounded-[28px] overflow-hidden border border-slate-100 shadow-sm group hover:shadow-md transition-all"
                  >
                    <img src={item.imageUrl} className="w-full h-full object-cover" alt="Ad" />
                    <div className="absolute top-4 right-4 z-10">
                      <button 
                        onClick={() => deleteItem('ads', item.id)} 
                        className="w-10 h-10 bg-red-600/90 text-white rounded-xl flex items-center justify-center hover:bg-red-700 transition-all shadow-lg backdrop-blur-sm"
                        title="Hapus"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </motion.div>
                ))}
                <button 
                  onClick={() => handleAddInfo('ad')}
                  className="aspect-[3/4] rounded-[28px] border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-400 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-500 transition-all group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus size={24} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-center">Tambah Iklan</span>
                </button>
              </div>
            </section>
          </div>
        );
      default:
        return null;
    }
  };

  const sections = [
    { id: 'members', title: 'Data Anggota', icon: Users, desc: 'Kelola database semua peserta' },
    { id: 'attendance', title: 'Rekapitulasi Absensi', icon: ClipboardList, desc: 'Laporan kehadiran harian/bulanan' },
    { id: 'peringkat', title: 'Peringkat Teraktif', icon: Trophy, desc: 'Lihat kompetisi absensi peserta' },
    { id: 'messages', title: 'Pesan Masuk', icon: MessageSquare, desc: 'Laporan login gagal dari pengguna', count: messages.length },
    { id: 'info-ads', title: 'Media & Informasi', icon: Info, desc: 'Atur carousel gambar dan iklan' },
  ];

  return (
    <div className="flex-1 flex flex-col p-4 md:p-8 max-w-[1000px] mx-auto w-full relative min-h-screen">
      <header className="flex items-center justify-between mb-8 h-16 md:h-20 glass-panel px-5 md:px-8 rounded-[24px] md:rounded-[32px] sticky top-4 z-40">
        <div className="flex items-center gap-4 md:gap-5">
          <button 
            onClick={() => activeSection ? setActiveSection(null) : navigate('/home')} 
            className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-white rounded-xl md:rounded-2xl shadow-sm border border-slate-200 text-slate-900 hover:text-blue-600 transition-all active:scale-95"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex flex-col">
            <h1 className="text-lg md:text-xl font-display font-black tracking-tight text-slate-900 leading-none">
              Control <span className="text-blue-600">Center</span>
            </h1>
            <p className="text-[8px] md:text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mt-0.5 md:mt-1">Admin OS</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 overflow-hidden">
             <div className="w-full h-full bg-linear-to-tr from-slate-200 to-slate-100 flex items-center justify-center text-slate-400">
               <Users size={18} />
             </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeSection ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-6"
          >
            <div className="flex items-center justify-between px-2 md:px-4">
              <h2 className="text-xl md:text-2xl font-display font-black text-slate-900 uppercase">
                {sections.find(s => s.id === activeSection)?.title}
              </h2>
              <button 
                onClick={() => setActiveSection(null)}
                className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors"
              >
                Close View
              </button>
            </div>
            
            <div className="pb-24">
               {renderSection()}
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-8">
            {sections.map(s => (
              <motion.button
                key={s.id}
                whileHover={{ y: -6, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveSection(s.id)}
                className="w-full text-left p-6 md:p-10 bg-white border border-slate-200/60 rounded-[32px] md:rounded-[40px] group flex flex-col gap-6 md:gap-8 hover:border-blue-500/40 hover:shadow-2xl shadow-sm transition-all duration-300"
              >
                <div className="flex justify-between items-start w-full">
                  <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-[24px] bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-all duration-500">
                    <s.icon className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                  {s.count !== undefined && s.count > 0 && (
                    <span className="bg-red-600 text-[10px] md:text-[11px] px-2.5 md:px-3 py-0.5 md:py-1 rounded-full text-white font-black shadow-lg shadow-red-200">{s.count}</span>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="font-display font-black text-xl md:text-2xl text-slate-900 mb-1.5 md:mb-2 group-hover:text-blue-600 transition-colors">{s.title}</h3>
                  <p className="text-xs md:text-sm font-medium text-slate-400 leading-relaxed max-w-[240px]">{s.desc}</p>
                </div>
                
                <div className="flex items-center justify-between border-t border-slate-100 pt-5 md:pt-6 mt-1 md:mt-2">
                  <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 group-hover:text-slate-900 transition-colors">Open</span>
                  <div className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-slate-100 flex items-center justify-center text-slate-300 group-hover:text-white group-hover:bg-blue-600 group-hover:border-blue-600 transition-all">
                    <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </main>

      {/* Member/Attendance Edit Modal */}
      <AnimatePresence>
        {(showAddMember || editingMember || editingAttendance) && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/20 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 10 }} 
              animate={{ scale: 1, y: 0 }} 
              className="bg-white border border-slate-200 p-10 rounded-[40px] w-full max-w-md shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-blue-600" />
              
              {editingAttendance ? (
                <div className="flex flex-col h-full">
                  <h3 className="text-2xl font-bold text-slate-900 mb-8">Koreksi Absensi</h3>
                  <div className="space-y-6">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Nama Member</p>
                       <p className="font-bold text-slate-800">{editingAttendance.name}</p>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Waktu Kedatangan</label>
                      <input 
                        type="datetime-local" 
                        className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-700" 
                        value={editAttendTime}
                        onChange={e => setEditAttendTime(e.target.value)}
                      />
                    </div>
                    <div className="mt-6 flex flex-col gap-3">
                      <button 
                        onClick={handleUpdateAttendance}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-5 rounded-2xl shadow-lg shadow-blue-100 transition-all active:scale-[0.98]"
                      >
                        Simpan Perubahan
                      </button>
                      <button 
                        onClick={() => deleteItem('attendance', editingAttendance.id)}
                        className="w-full py-3 text-red-500 text-[10px] font-bold uppercase tracking-widest hover:text-red-700 transition-colors"
                      >
                        Hapus Rekaman Absensi
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col h-full">
                  <h3 className="text-2xl font-bold text-slate-900 mb-8">{editingMember ? 'Ubah Data' : 'Tambah Anggota'}</h3>
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
                      <input 
                        type="text" 
                        placeholder="Contoh: Budi Santoso" 
                        className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-700" 
                        value={editingMember ? editingMember.name : newMember.name}
                        onChange={e => editingMember ? setEditingMember({...editingMember, name: e.target.value}) : setNewMember({...newMember, name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tanggal Lahir</label>
                      <input 
                        type="text" 
                        placeholder="DD/MM/YYYY" 
                        className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-700" 
                        value={editingMember ? editingMember.dob : newMember.dob}
                        onChange={e => editingMember ? setEditingMember({...editingMember, dob: e.target.value}) : setNewMember({...newMember, dob: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Alamat Domisili</label>
                      <input 
                        type="text" 
                        placeholder="Alamat lengkap..." 
                        className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-700" 
                        value={editingMember ? editingMember.address : newMember.address}
                        onChange={e => editingMember ? setEditingMember({...editingMember, address: e.target.value}) : setNewMember({...newMember, address: e.target.value})}
                      />
                    </div>
                    <div className="mt-8 flex flex-col gap-3">
                      <button 
                        onClick={editingMember ? handleUpdateMember : handleAddMember}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-5 rounded-2xl shadow-lg shadow-blue-100 transition-all active:scale-[0.98]"
                      >
                        {editingMember ? 'Simpan Perubahan' : 'Simpan Data Baru'}
                      </button>
                      {editingMember && (
                        <button 
                          onClick={() => handleDeleteMember(editingMember.id)}
                          className="w-full py-3 text-red-500 text-[10px] font-bold uppercase tracking-widest hover:text-red-700 transition-colors"
                        >
                          Hapus Permanen Anggota
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              <button 
                onClick={() => { setShowAddMember(false); setEditingMember(null); setEditingAttendance(null); }}
                className="mt-6 w-full py-2 text-slate-400 text-[10px] font-bold uppercase tracking-[0.3em] hover:text-slate-900 transition-colors"
              >
                Tutup Panel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Media Add Modal */}
      <AnimatePresence>
        {showAddMedia && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/20 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 10 }} 
              animate={{ scale: 1, y: 0 }} 
              className="bg-white border border-slate-200 p-8 rounded-[40px] w-full max-w-md shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-blue-600" />
              <h3 className="text-2xl font-bold text-slate-900 mb-6 font-sans">
                Tambah {mediaType === 'info' ? 'Informasi' : 'Iklan Popup'}
              </h3>
              
                <div className="space-y-6">
                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 mb-4">
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest leading-relaxed">
                    {mediaType === 'info' 
                      ? 'Format landscape (16:9) direkomendasikan untuk informasi utama.' 
                      : 'Format portrait (9:16) direkomendasikan untuk iklan popup.'}
                  </p>
                </div>

                <div 
                  className="border-2 border-dashed border-slate-200 rounded-[32px] p-8 flex flex-col items-center justify-center gap-4 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 transition-all cursor-pointer group"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files[0];
                    if (file && file.type.startsWith('image/')) {
                      const reader = new FileReader();
                      reader.onload = (re) => setMediaUrl(re.target?.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (re) => setMediaUrl(re.target?.result as string);
                        reader.readAsDataURL(file);
                      }
                    };
                    input.click();
                  }}
                >
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 group-hover:text-blue-500 shadow-sm transition-colors">
                    <Upload size={32} />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-slate-800">Klik atau seret gambar ke sini</p>
                    <p className="text-xs text-slate-400 mt-1">Mendukung format JPG, PNG, WEBP</p>
                  </div>
                </div>

                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-slate-100"></div>
                  <span className="flex-shrink mx-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">Atau gunakan URL</span>
                  <div className="flex-grow border-t border-slate-100"></div>
                </div>

                <div className="space-y-1.5">
                  <input 
                    type="url" 
                    placeholder="https://example.com/image.jpg"
                    className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-700 text-sm" 
                    value={mediaUrl}
                    onChange={e => setMediaUrl(e.target.value)}
                  />
                </div>

                {mediaUrl && (
                  <div className="space-y-1.5 animate-in fade-in slide-in-from-bottom-2">
                    <div className="flex justify-between items-center px-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pratinjau</label>
                      <button onClick={() => setMediaUrl('')} className="text-[10px] font-bold text-red-500 uppercase">Hapus</button>
                    </div>
                    <div className={`w-full overflow-hidden rounded-[24px] border border-slate-100 ${mediaType === 'info' ? 'aspect-video' : 'aspect-[3/4]'}`}>
                      <img src={mediaUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}

                <div className="pt-4 flex flex-col gap-3">
                  <button 
                    onClick={handleSaveMedia}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-5 rounded-2xl shadow-lg shadow-blue-100 transition-all active:scale-[0.98]"
                  >
                    Simpan Gambar
                  </button>
                  <button 
                    onClick={() => setShowAddMedia(false)}
                    className="w-full py-2 text-slate-400 text-[10px] font-bold uppercase tracking-[0.3em] hover:text-slate-900 transition-colors"
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
