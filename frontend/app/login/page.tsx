"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';

function createDummyToken(uname: string) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({
    sub: uname || "Demo User",
    username: uname || "Demo User",
    email: `${(uname || "demo").toLowerCase().replace(/\s+/g, '')}@queryvault.ai`,
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60)
  }));
  const signature = btoa("demo_signature");
  return `${header}.${payload}.${signature}`;
}

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [offlineNotice, setOfflineNotice] = useState(false);
  const router = useRouter();

  const handleDemoLogin = (demoName?: string) => {
    const finalName = demoName || username.trim() || 'Demo User';
    const dummyToken = createDummyToken(finalName);
    localStorage.setItem('token', dummyToken);
    router.push('/chat');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setOfflineNotice(false);

    // If user enters demo credentials directly, proceed to demo mode
    if (username.toLowerCase() === 'demo' || username.toLowerCase() === 'test') {
      handleDemoLogin(username);
      return;
    }

    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    // Clean API URL
    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .replace(/\/+$/, '');

    try {
      const res = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('token', data.access_token);
        router.push('/chat');
      } else {
        alert("Invalid credentials. You can use 'Continue in Demo Mode' below to test locally.");
      }
    } catch (err) {
      console.warn("Backend offline or connection failed. Offering Demo Mode fallback:", err);
      setOfflineNotice(true);
      // Automatically allow demo login so user is never blocked
      setTimeout(() => {
        handleDemoLogin(username || 'Demo User');
      }, 1000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0e0e10] text-zinc-100 px-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-[#161618] border border-zinc-800 rounded-3xl shadow-2xl relative">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-zinc-800 border border-zinc-700/80 rounded-2xl flex items-center justify-center text-indigo-400 mx-auto mb-3 shadow-md">
            <Sparkles size={22} />
          </div>
          <h1
            className="text-3xl font-serif font-bold text-zinc-100 tracking-tight"
            style={{ fontFamily: 'Georgia, Cambria, serif' }}
          >
            Query Vault
          </h1>
          <p className="text-xs text-zinc-400">Welcome back. Please sign in to continue.</p>
        </div>

        {offlineNotice && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-300 text-xs flex items-center gap-2">
            <ShieldCheck size={16} className="shrink-0" />
            <span>Backend server is offline. Redirecting with Demo Credentials for local testing...</span>
          </div>
        )}

        {/* DEMO / DUMMY LOGIN (ONE-CLICK) */}
        <button
          type="button"
          onClick={() => handleDemoLogin('Demo User')}
          className="w-full p-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 text-sm group"
        >
          <UserCheck size={18} />
          <span>⚡ One-Click Demo Mode (Local Testing)</span>
          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-[1px] bg-zinc-800" />
          <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">Or use credentials</span>
          <div className="flex-1 h-[1px] bg-zinc-800" />
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5 px-1">
              Username
            </label>
            <input
              type="text"
              placeholder="e.g. demo"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl focus:border-indigo-500 outline-none transition-all text-sm text-zinc-100 placeholder-zinc-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5 px-1">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl focus:border-indigo-500 outline-none transition-all text-sm text-zinc-100 placeholder-zinc-600"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full p-3.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-semibold rounded-2xl transition-all text-sm shadow-md"
          >
            {isLoading ? "Signing in..." : "Sign In with Backend"}
          </button>
        </form>

        <div className="pt-2 flex items-center justify-between text-xs text-zinc-500">
          <button
            type="button"
            onClick={() => { setUsername('demo'); setPassword('demo123'); }}
            className="text-zinc-400 hover:text-indigo-400 transition-colors"
          >
            Fill Test Account
          </button>
          <p>
            No account?{' '}
            <Link href="/register" className="text-indigo-400 hover:underline font-semibold">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
