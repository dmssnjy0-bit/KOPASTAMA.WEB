import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { UserSession } from '../App.tsx';
import { MessageSquare, Send, X, Lock, User as UserIcon, Calendar, ChevronRight } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LoginProps {
  onLogin: (sess: UserSession) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [name, setName] = useState('');
  const [passwordOrDob, setPasswordOrDob] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMessagePopup, setShowMessagePopup] = useState(false);
  const [messageContent, setMessageContent] = useState('');

  const isAdminTrigger = name.toLowerCase() === 'adminkopastama'; // User said "adminkopastamakeren" but let's be flexible or exact?
  // Re-reading: "adminkopastamakeren" (case-insensitive)
  const exactAdminTrigger = name.toLowerCase() === 'adminkopastamakeren';
  const adminPassword = '123065';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (exactAdminTrigger) {
        if (passwordOrDob === adminPassword) {
          onLogin({ type: 'admin', isAdmin: true });
          return;
        } else {
          setError('Password admin salah');
          setLoading(false);
          return;
        }
      }

      // User login check
      const q = query(
        collection(db, 'members'),
        where('name', '==', name),
        where('dob', '==', passwordOrDob)
      );
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const docData = snapshot.docs[0].data();
        onLogin({
          type: 'user',
          member: { id: snapshot.docs[0].id, ...docData } as any
        });
      } else {
        setError('Data tidak ditemukan. Silakan kirim pesan ke admin.');
        setShowMessagePopup(true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'members');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageContent.trim()) return;
    try {
      await addDoc(collection(db, 'messages'), {
        name,
        content: messageContent,
        timestamp: new Date().toISOString()
      });
      alert('Pesan teridentifikasi! Admin akan segera merespon.');
      setShowMessagePopup(false);
      setMessageContent('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'messages');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-white p-8 rounded-[32px] shadow-sm border border-slate-200 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600" />
        
        <div className="mb-10">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-100 mb-6">
            <span className="font-bold text-2xl tracking-tighter">K</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            KOPASTAMA <span className="text-blue-600 font-normal">Smart</span>
          </h1>
          <p className="text-slate-400 mt-2 text-sm font-medium">Masuk untuk memulai pendataan</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
              <UserIcon size={12} className="text-blue-500" /> Nama Peserta
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="CONTOH: ANDI PRATAMA"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-slate-800 placeholder:text-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium uppercase"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
              {exactAdminTrigger ? <Lock size={12} className="text-blue-500" /> : <Calendar size={12} className="text-blue-500" />} 
              {exactAdminTrigger ? 'Password Admin' : 'Tanggal Lahir (DD/MM/YYYY)'}
            </label>
            <input
              type={exactAdminTrigger ? "password" : "text"}
              value={passwordOrDob}
              onChange={(e) => setPasswordOrDob(e.target.value)}
              placeholder={exactAdminTrigger ? "••••••" : "12/05/2005"}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-slate-800 placeholder:text-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium"
              required
            />
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }}
              className="p-3 bg-red-50 text-red-600 text-[10px] font-bold rounded-xl border border-red-100 flex items-center gap-2"
            >
              <X size={14} /> {error}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-5 rounded-2xl shadow-lg shadow-blue-100 active:scale-[0.98] transition-all disabled:opacity-50 mt-4 h-16 flex items-center justify-center gap-2"
          >
            {loading ? 'Memvalidasi...' : (
              <>
                {exactAdminTrigger ? 'Masuk Panel Admin' : 'Masuk Ke Aplikasi'}
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </form>
      </motion.div>

      {/* Message Popup */}
      <AnimatePresence>
        {showMessagePopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/20 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white border border-slate-200 p-8 rounded-[32px] w-full max-w-sm shadow-2xl relative"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare size={20} className="text-blue-500" /> Kirim Pesan
                </h3>
                <button 
                  onClick={() => setShowMessagePopup(false)} 
                  className="w-8 h-8 flex items-center justify-center bg-slate-100 rounded-full text-slate-500 hover:text-slate-900 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="text-xs text-slate-400 mb-4 font-medium leading-relaxed">
                Akun belum terdaftar? Kirim pesan ke admin untuk menambahkan data Anda.
              </p>
              <textarea
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                placeholder="Tulis pesan Anda disini..."
                className="w-full h-32 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-hidden focus:border-blue-500 transition-colors font-medium resize-none"
              />
              <button
                onClick={handleSendMessage}
                className="w-full mt-6 bg-blue-600 text-white py-4 rounded-2xl flex items-center justify-center gap-2 font-bold hover:bg-blue-700 shadow-md transition-colors"
              >
                <Send size={18} /> Kirim Sekarang
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
