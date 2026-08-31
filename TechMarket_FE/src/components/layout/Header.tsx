'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  Search,
  Bot,
  PlusCircle,
  MessageSquare,
  User as UserIcon,
  MapPin,
  Menu,
  X,
  Cpu,
  LogOut,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [themeMode, setThemeMode] = useState<'dark' | 'light' | 'system'>('light');
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [mounted, setMounted] = useState(false);

  const { user, isAuthenticated, logout, initAuthFromStorage } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    initAuthFromStorage();
  }, [initAuthFromStorage]);

  useEffect(() => {
    // Sync document class on theme change
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else if (themeMode === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      // System preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  }, [themeMode]);

  return (
    <header className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-wide shrink-0">
            <div className="p-2 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <span className="bg-gradient-to-r from-white via-slate-200 to-cyan-400 bg-clip-text text-transparent">
              TechMarket<span className="text-cyan-400 font-extrabold">.AI</span>
            </span>
          </Link>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xl relative">
            <input
              type="text"
              placeholder="Tìm kiếm CPU, VGA, Mainboard, Laptop..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-800/80 border border-slate-700 rounded-full text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          </div>

          {/* Action Navigation */}
          <nav className="hidden lg:flex items-center gap-3">
            {/* AI Assistant Highlighted Button */}
            <Link
              href="/ai-assistant"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white text-xs font-semibold shadow-md shadow-purple-500/20 transition transform hover:-translate-y-0.5"
            >
              <Bot className="w-4 h-4 animate-pulse" />
              <span>Trợ lý AI PC</span>
            </Link>

            {/* Map Search */}
            <Link
              href="/map"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>Tìm quanh đây</span>
            </Link>

            {/* Chat */}
            <Link
              href="/chat"
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg relative transition"
              title="Tin nhắn"
            >
              <MessageSquare className="w-5 h-5" />
            </Link>

            {/* Create Listing */}
            <Link
              href="/listings/create"
              className="flex items-center gap-1.5 px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-cyan-600/30 transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Đăng tin</span>
            </Link>

            {/* Theme Selector Dropdown (Dark / Light / System) */}
            <div className="relative">
              <button
                onClick={() => setShowThemeMenu(!showThemeMenu)}
                className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition"
                title="Chế độ giao diện (Dark / Light / System)"
              >
                {themeMode === 'dark' && <Moon className="w-4 h-4 text-cyan-400" />}
                {themeMode === 'light' && <Sun className="w-4 h-4 text-amber-400" />}
                {themeMode === 'system' && <Monitor className="w-4 h-4 text-slate-300" />}
              </button>

              {showThemeMenu && (
                <div className="absolute right-0 mt-2 w-36 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1 text-xs space-y-0.5 z-50">
                  <button
                    onClick={() => {
                      setThemeMode('dark');
                      setShowThemeMenu(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition ${
                      themeMode === 'dark' ? 'bg-cyan-600/30 text-cyan-300 font-bold' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> Dark Mode
                  </button>
                  <button
                    onClick={() => {
                      setThemeMode('light');
                      setShowThemeMenu(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition ${
                      themeMode === 'light' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> Light Mode
                  </button>
                  <button
                    onClick={() => {
                      setThemeMode('system');
                      setShowThemeMenu(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition ${
                      themeMode === 'system' ? 'bg-slate-800 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" /> System
                  </button>
                </div>
              )}
            </div>

            {/* User Profile / Auth (Rendered only after mount to prevent hydration mismatch) */}
            {!mounted ? (
              <div className="w-20 h-8 border-l border-slate-700 pl-3" />
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 text-xs font-medium text-slate-200 hover:text-cyan-400"
                >
                  <div className="w-7 h-7 rounded-full bg-cyan-600/30 border border-cyan-500 flex items-center justify-center font-bold text-cyan-300">
                    {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="max-w-[100px] truncate">{user.fullName}</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg transition"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
                <Link
                  href="/login"
                  className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-200 transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 text-slate-300 hover:text-white"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMenuOpen && (
        <div className="lg:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-6 space-y-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Tìm kiếm linh kiện..."
              className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/ai-assistant"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-gradient-to-r from-purple-900/50 to-cyan-900/50 border border-purple-500/30 text-cyan-300 text-sm font-semibold"
            >
              <Bot className="w-5 h-5 text-purple-400" />
              <span>Trợ lý AI PC & Tư vấn cấu hình</span>
            </Link>
            <Link
              href="/listings/create"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-cyan-600 text-white text-sm font-semibold"
            >
              <PlusCircle className="w-5 h-5" />
              <span>Đăng tin Mua / Bán</span>
            </Link>
            <Link
              href="/map"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 p-2 text-slate-300 text-sm"
            >
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>Tìm kiếm linh kiện quanh đây</span>
            </Link>
            <Link
              href="/chat"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 p-2 text-slate-300 text-sm"
            >
              <MessageSquare className="w-4 h-4 text-slate-400" />
              <span>Tin nhắn</span>
            </Link>

            {mounted && isAuthenticated ? (
              <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400">{user?.email}</span>
                <button onClick={logout} className="text-xs text-rose-400 font-medium">
                  Đăng xuất
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-800 flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex-1 text-center py-2 bg-slate-800 rounded-lg text-sm text-slate-200"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex-1 text-center py-2 bg-cyan-600 rounded-lg text-sm text-white font-medium"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
