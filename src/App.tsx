/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.tsx';
import Login from './pages/Login.tsx';
import Home from './pages/Home.tsx';
import Absensi from './pages/Absensi.tsx';
import AIAssistant from './pages/AIAssistant.tsx';
import Admin from './pages/Admin.tsx';
import { Member } from './types.ts';

export interface UserSession {
  type: 'user' | 'admin';
  member?: Member;
  isAdmin?: boolean;
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);

  // Check storage on boot
  useEffect(() => {
    const saved = localStorage.getItem('kopastama_session');
    if (saved) {
      try {
        setSession(JSON.parse(saved));
      } catch (e) {
        localStorage.removeItem('kopastama_session');
      }
    }
  }, []);

  const login = (sess: UserSession) => {
    setSession(sess);
    localStorage.setItem('kopastama_session', JSON.stringify(sess));
  };

  const logout = () => {
    setSession(null);
    localStorage.removeItem('kopastama_session');
  };

  return (
    <Router>
      <Layout>
        <Routes>
          <Route 
            path="/" 
            element={session ? <Navigate to="/home" /> : <Login onLogin={login} />} 
          />
          <Route 
            path="/home" 
            element={session ? <Home session={session} onLogout={logout} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/absensi" 
            element={session ? <Absensi session={session} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/ai" 
            element={session ? <AIAssistant /> : <Navigate to="/" />} 
          />
          <Route 
            path="/admin" 
            element={session?.type === 'admin' ? <Admin /> : <Navigate to="/home" />} 
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </Router>
  );
}

