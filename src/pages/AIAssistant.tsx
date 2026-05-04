import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { Send, ArrowLeft, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';

const ai = new GoogleGenAI({ apiKey: (process.env as any).GEMINI_API_KEY });

interface Message {
  role: 'user' | 'model';
  text: string;
}

export default function AIAssistant() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Halo! Saya AI Smart Kopastama. Ada yang bisa saya bantu hari ini?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setLoading(true);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [...messages, { role: 'user', text: userMessage }].map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction: "Anda adalah AI Smart Kopastama, asisten pintar untuk organisasi Kopastama. Jawablah pertanyaan dengan sopan, informatif, dan membantu anggota organisasi. Anda hanya mendukung teks, dilarang menghasilkan gambar."
        }
      });

      const aiResponse = response.text || "Maaf, saya tidak bisa memproses permintaan saat ini.";
      setMessages(prev => [...prev, { role: 'model', text: aiResponse }]);
    } catch (error) {
      console.error('AI Error:', error);
      setMessages(prev => [...prev, { role: 'model', text: "Maaf, terjadi kesalahan pada sistem AI." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen max-w-4xl mx-auto w-full bg-white/40 backdrop-blur-3xl border-x border-slate-200 shadow-2xl">
      <header className="p-6 border-b border-slate-200 bg-white/80 sticky top-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/home')} className="w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm border border-slate-200 text-slate-600 hover:text-blue-600 transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-100">
              <Sparkles size={24} className="text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl text-slate-900 leading-none">AI Smart Kopastama</h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Sistem Aktif</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide"
      >
        {messages.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-4 max-w-[80%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
               <div className={`w-8 h-8 rounded-xl flex-none flex items-center justify-center border ${
                m.role === 'user' ? 'bg-slate-200 border-slate-300 text-slate-600' : 'bg-blue-50 border-blue-100 text-blue-600'
              }`}>
                {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className={`p-5 rounded-3xl text-[13px] leading-relaxed font-medium ${
                m.role === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-100' 
                : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none shadow-sm'
              }`}>
                <div className="markdown-body">
                   <ReactMarkdown>{m.text}</ReactMarkdown>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
        {loading && (
          <div className="flex justify-start">
             <div className="flex gap-4 items-center ml-12 p-4 bg-white/60 border border-slate-200 rounded-2xl shadow-sm">
                <Loader2 size={16} className="animate-spin text-blue-500" />
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Memproses...</span>
             </div>
          </div>
        )}
      </div>

      <footer className="p-6 bg-white/80 border-t border-slate-200">
        <div className="relative flex items-center bg-slate-50 rounded-[24px] p-2 border border-slate-200 focus-within:border-blue-500 transition-all shadow-inner">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ketik pertanyaan untuk Smart Kopastama..."
            className="flex-1 bg-transparent border-0 px-5 py-3 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-hidden font-medium"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="w-12 h-12 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-100 disabled:opacity-30 hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="mt-4 text-center text-[10px] font-bold text-slate-300 uppercase tracking-widest">AI dapat membuat kesalahan, mohon verifikasi data krusial.</p>
      </footer>
    </div>
  );
}
