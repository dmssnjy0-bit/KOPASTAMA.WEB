import React from 'react';
import { motion } from 'motion/react';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen w-full bg-slate-50 text-slate-800 overflow-x-hidden font-sans">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-[400px] h-[400px] bg-blue-100 rounded-full blur-[100px] opacity-40" />
        <div className="absolute bottom-[5%] right-[-5%] w-[500px] h-[500px] bg-blue-200/30 rounded-full blur-[120px] opacity-50" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full min-h-screen flex flex-col">
        {children}
      </div>
    </div>
  );
}
