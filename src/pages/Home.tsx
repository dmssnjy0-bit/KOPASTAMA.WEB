import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { UserSession } from '../App.tsx';
import { 
  ClipboardCheck, 
  Info, 
  Sparkles, 
  Trophy, 
  LogOut, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Settings as SettingsIcon 
} from 'lucide-react';

interface HomeProps {
  session: UserSession;
  onLogout: () => void;
}

export default function Home({ session, onLogout }: HomeProps) {
  const navigate = useNavigate();
  const [showAd, setShowAd] = useState(true);
  const [adImage, setAdImage] = useState<string | null>(null);
  const [infoImages, setInfoImages] = useState<string[]>([]);
  const [currentInfoIndex, setCurrentInfoIndex] = useState(0);

  // Fetch Ads and Info
  useEffect(() => {
    const unsubAds = onSnapshot(query(collection(db, 'ads'), orderBy('createdAt', 'desc')), (snap) => {
      if (!snap.empty) {
        const imageUrl = snap.docs[0].data().imageUrl;
        setAdImage(imageUrl);
        // We only auto-show the ad once per component mount if it exists
        setShowAd(true);
      } else {
        setAdImage(null);
        setShowAd(false);
      }
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'ads'));

    const unsubInfo = onSnapshot(query(collection(db, 'information'), orderBy('createdAt', 'desc')), (snap) => {
      const urls = snap.docs.map(doc => doc.data().imageUrl);
      setInfoImages(urls);
      // Reset index if out of bounds or empty
      setCurrentInfoIndex(0);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'information'));

    return () => {
      unsubAds();
      unsubInfo();
    };
  }, []);

  // Carousel auto-slide
  useEffect(() => {
    if (infoImages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentInfoIndex((prev) => (prev + 1) % infoImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [infoImages]);

  const apps = [
    { id: 'absensi', name: 'Absensi', icon: ClipboardCheck, path: '/absensi', color: 'from-blue-500 to-indigo-600' },
    { id: 'ai', name: 'AI Smart', icon: Sparkles, path: '/ai', color: 'from-purple-500 to-pink-600' },
  ];

  return (
    <div className="flex-1 flex flex-col p-4 md:p-8 max-w-[1200px] mx-auto w-full relative min-h-screen">
      {/* Top Navigation Bar - High Contrast Glass */}
      <nav className="flex justify-between items-center mb-6 md:mb-8 h-16 md:h-20 glass-panel px-5 md:px-8 rounded-[24px] md:rounded-[32px] sticky top-4 z-40">
        <div className="flex items-center gap-3 md:gap-4">
          <motion.div 
            whileHover={{ rotate: 90 }}
            className="w-8 h-8 md:w-10 md:h-10 bg-linear-to-tr from-blue-600 to-indigo-600 rounded-lg md:rounded-xl flex items-center justify-center text-white shadow-xl shadow-blue-500/20"
          >
            <span className="font-display font-black text-base md:text-lg">K</span>
          </motion.div>
          <div className="flex flex-col">
            <h1 className="text-sm md:text-xl font-display font-extrabold tracking-tight text-slate-900 leading-none uppercase">
              KOPASTAMA
            </h1>
            <span className="text-[8px] md:text-[9px] font-mono font-bold uppercase tracking-[0.2em] md:tracking-[0.3em] text-blue-600 mt-0.5 md:mt-1">
              Smart OS
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 md:gap-6">
          <div className="hidden lg:flex gap-8 text-[11px] font-bold uppercase tracking-widest text-slate-500">
            <button className="text-slate-900 hover:text-blue-600 transition-colors border-b-2 border-blue-600 pb-1">Dashboard</button>
            <button className="hover:text-blue-600 transition-colors pb-1">Activity</button>
            <button className="hover:text-blue-600 transition-colors pb-1">Support</button>
          </div>
          
          <div className="h-6 w-[1px] bg-slate-200 mx-1 md:mx-2 hidden md:block" />
          
          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden md:flex flex-col items-end mr-1 md:mr-2 text-right">
               <span className="text-xs md:text-sm font-display font-black text-slate-900 leading-tight uppercase tracking-tight">{session.member?.name || 'Administrator'}</span>
               <span className="text-[8px] md:text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400">{session.type}</span>
            </div>
            {session.type === 'admin' && (
              <button 
                onClick={() => navigate('/admin')}
                className="p-2 md:p-3 bg-slate-900 text-white rounded-xl md:rounded-2xl hover:bg-blue-600 shadow-xl shadow-slate-900/10 transition-all"
                title="Admin Center"
              >
                <SettingsIcon size={16} />
              </button>
            )}
            <button 
              onClick={onLogout}
              className="p-2 md:p-3 bg-red-50 text-red-600 rounded-xl md:rounded-2xl hover:bg-red-600 hover:text-white border border-red-100 transition-all"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex flex-col gap-6 md:gap-8">
        
        {/* Dynamic Information Feature */}
        <section className="relative group overflow-hidden rounded-[32px] md:rounded-[40px] shadow-2xl bg-slate-900 aspect-16/9 md:aspect-[21/9] border border-slate-800">
          {infoImages.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12 bg-linear-to-br from-slate-900 to-indigo-950">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 backdrop-blur-md">
                <Info size={32} className="text-white/20" />
              </div>
              <p className="font-display font-bold text-white/40 uppercase tracking-[0.4em] text-xs">Awaiting Information Updates</p>
            </div>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentInfoIndex}
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full h-full relative"
                  transition={{ duration: 0.8, ease: "easeOut" }}
                >
                  <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-slate-900/20 to-transparent z-10" />
                  <img
                    src={infoImages[currentInfoIndex]}
                    className="w-full h-full object-cover"
                    alt="OS Information"
                  />
                  
                  <div className="absolute bottom-6 left-6 md:bottom-16 md:left-16 z-20 max-w-xl">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <span className="inline-block px-3 py-0.5 md:px-4 md:py-1 bg-blue-600 text-white text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] rounded-full mb-3 md:mb-4">
                        Featured Update
                      </span>
                      <h2 className="text-xl md:text-5xl font-display font-extrabold text-white leading-tight tracking-tighter">
                        Integritas Hari Ini, <br/>Kesuksesan Esok
                      </h2>
                    </motion.div>
                  </div>
                </motion.div>
              </AnimatePresence>
              
              {/* Controls */}
              <div className="absolute bottom-6 right-6 md:bottom-10 md:right-10 z-30 flex items-center gap-3 md:gap-4">
                <div className="hidden sm:flex gap-1.5 md:gap-2">
                  {infoImages.map((_, i) => (
                    <button 
                      key={i} 
                      onClick={() => setCurrentInfoIndex(i)}
                      className={`h-1 md:h-1.5 rounded-full transition-all duration-500 ${i === currentInfoIndex ? 'w-6 md:w-10 bg-white' : 'w-1.5 md:w-2 bg-white/30 hover:bg-white/60'}`} 
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setCurrentInfoIndex((prev) => (prev - 1 + infoImages.length) % infoImages.length)}
                    className="w-10 h-10 md:w-12 md:h-12 glass-panel rounded-xl md:rounded-2xl flex items-center justify-center text-slate-800 hover:bg-white transition-all shadow-xl"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    onClick={() => setCurrentInfoIndex((prev) => (prev + 1) % infoImages.length)}
                    className="w-10 h-10 md:w-12 md:h-12 glass-panel rounded-xl md:rounded-2xl flex items-center justify-center text-slate-800 hover:bg-white transition-all shadow-xl"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* System Tiles Workspace */}
        <div className="grid grid-cols-12 gap-5 md:gap-8">
          
          {/* Main App Grid */}
          <div className="col-span-12 md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-8">
            {apps.map((app) => (
              <motion.button
                key={app.id}
                whileHover={{ y: -6, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(app.path)}
                className="os-card group p-6 md:p-10 flex flex-col items-start gap-6 md:gap-8 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-6 md:p-8 text-slate-100 group-hover:text-blue-500/10 transition-colors">
                  <app.icon className="w-20 h-20 md:w-[120px] md:h-[120px]" strokeWidth={1.5} />
                </div>
                
                <div className={`w-14 h-14 md:w-20 md:h-20 rounded-xl md:rounded-[24px] bg-linear-to-br ${app.color} flex items-center justify-center text-white shadow-2xl shadow-blue-500/20 group-hover:scale-110 transition-transform duration-500`}>
                  <app.icon className="w-6 h-6 md:w-8 md:h-8" />
                </div>
                
                <div className="relative z-10">
                  <h3 className="font-display font-black text-2xl md:text-3xl text-slate-900 group-hover:text-blue-600 transition-colors uppercase tracking-tight">{app.name}</h3>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1 md:mt-2 flex items-center gap-2">
                    Launch <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* AI Focus Tile */}
          <div className="col-span-12 md:col-span-4 h-full">
            <motion.div 
              whileHover={{ y: -6 }}
              className="h-full bg-slate-900 rounded-[32px] md:rounded-[40px] p-8 md:p-10 text-white relative overflow-hidden flex flex-col justify-between shadow-2xl shadow-slate-900/20 min-h-[280px] md:min-h-[320px]"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.2),transparent_70%)]" />
              
              <div className="relative z-10">
                <div className="w-12 h-12 md:w-14 md:h-14 bg-white/10 backdrop-blur-xl rounded-xl md:rounded-2xl flex items-center justify-center mb-6 md:mb-10 border border-white/10">
                  <Sparkles className="text-blue-400 w-6 h-6 md:w-7 md:h-7" />
                </div>
                <h3 className="text-3xl md:text-4xl font-display font-black mb-3 md:mb-4 tracking-tight uppercase">AI <span className="text-blue-400">Node</span></h3>
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed font-medium">Real-time smart attendance analysis node.</p>
              </div>
              
              <button 
                onClick={() => navigate('/ai')}
                className="relative z-10 w-full bg-blue-600 hover:bg-blue-700 text-white py-4 md:py-5 rounded-xl md:rounded-[24px] text-xs md:text-sm font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] mt-8 md:mt-12"
              >
                Connect AI
              </button>
            </motion.div>
          </div>
        </div>

        {/* System Footer Bar */}
        <footer className="mt-8 mb-12 flex flex-col md:flex-row justify-between items-center gap-6 px-4">
          <div className="flex items-center gap-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              System Status: Optimal
            </div>
            <span>V 2.0.4 - Enterprise Edition</span>
          </div>
          
          <div className="flex gap-4">
             <button className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors">Privacy Policy</button>
             <button className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors">Legal Terms</button>
          </div>
        </footer>

      </main>

      {/* High-Impact Ad System Overlay */}
      <AnimatePresence>
        {showAd && adImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-950/90 backdrop-blur-2xl"
          >
            <motion.div
              initial={{ scale: 0.9, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative max-w-5xl w-full h-[85vh] flex items-center justify-center bg-white rounded-[48px] shadow-[0_0_80px_rgba(0,0,0,0.5)] overflow-hidden"
            >
              <img 
                src={adImage} 
                className="w-full h-full object-contain" 
                alt="System Priority Ad" 
              />
              <button
                onClick={() => setShowAd(false)}
                className="absolute top-8 right-8 w-16 h-16 bg-white text-slate-950 rounded-full shadow-2xl flex items-center justify-center hover:bg-red-600 hover:text-white transition-all transform hover:rotate-90"
                title="Dismiss Broadcast"
              >
                <X size={32} strokeWidth={2.5} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
