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
  ShieldAlert,
  ChevronDown,
  Store,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mounted, setMounted] = useState(false);

  const { user, isAuthenticated, logout, initAuthFromStorage } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    initAuthFromStorage();
  }, [initAuthFromStorage]);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm text-slate-900 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 font-bold text-xl tracking-wide shrink-0">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-600/20">
              <Cpu className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-slate-900 text-lg">
              TechMarket<span className="text-cyan-600">.AI</span>
            </span>
          </Link>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xl relative">
            <input
              type="text"
              placeholder="Tìm kiếm CPU, VGA, Mainboard, Laptop, Gaming Gear..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100/90 border border-slate-200 rounded-full text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white focus:ring-2 focus:ring-cyan-600/10 transition"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          </div>

          {/* Action Navigation */}
          <nav className="hidden lg:flex items-center gap-3">
            {/* AI Assistant Highlighted Button */}
            <Link
              href="/ai-assistant"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-xs font-bold shadow-md shadow-purple-500/20 transition transform hover:-translate-y-0.5"
            >
              <Bot className="w-4 h-4 animate-pulse" />
              <span>Trợ lý AI PC</span>
            </Link>

            {/* Map Search */}
            <Link
              href="/map"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-cyan-600 hover:bg-slate-100 rounded-xl transition"
            >
              <MapPin className="w-4 h-4 text-cyan-600" />
              <span>Tìm quanh đây</span>
            </Link>

            {/* User-Only Features: Chat & Create Listing / Register Seller */}
            {mounted && isAuthenticated && (
              <>
                {/* Direct Chat */}
                <Link
                  href="/chat"
                  className="p-2 text-slate-600 hover:text-cyan-600 hover:bg-slate-100 rounded-xl relative transition"
                  title="Tin nhắn"
                >
                  <MessageSquare className="w-5 h-5" />
                </Link>

                {/* Seller Guard: SELLER/ADMIN can post listings directly, USER is prompted to register */}
                {user?.role === 'SELLER' || user?.role === 'ADMIN' ? (
                  <Link
                    href="/listings/create"
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-md shadow-cyan-600/20 transition"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Đăng tin bán</span>
                  </Link>
                ) : (
                  <Link
                    href="/seller/register"
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 transition"
                  >
                    <Store className="w-4 h-4" />
                    <span>Đăng ký Bán hàng (Seller)</span>
                  </Link>
                )}
              </>
            )}

            {/* Auth Section */}
            {!mounted ? (
              <div className="w-24 h-8 border-l border-slate-200 pl-3" />
            ) : isAuthenticated && user ? (
              <div className="relative border-l border-slate-200 pl-3">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition"
                >
                  <div className="w-8 h-8 rounded-full bg-cyan-600 text-white flex items-center justify-center font-bold text-xs shadow-sm overflow-hidden">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <span>{user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}</span>
                    )}
                  </div>
                  <span className="max-w-[100px] truncate text-xs font-bold text-slate-800">{user.fullName}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* User Dropdown Menu */}
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white border border-slate-200 shadow-2xl p-1.5 text-xs space-y-1 z-50">
                    <Link
                      href="/profile"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-cyan-50 hover:text-cyan-600 font-semibold transition"
                    >
                      <UserIcon className="w-4 h-4" /> Hồ sơ cá nhân
                    </Link>

                    {user.role === 'USER' && (
                      <Link
                        href="/seller/register"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-amber-700 hover:bg-amber-50 font-bold transition"
                      >
                        <Store className="w-4 h-4 text-amber-600" /> Nâng cấp lên Seller
                      </Link>
                    )}

                    {user.role === 'ADMIN' && (
                      <Link
                        href="/admin"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-purple-700 hover:bg-purple-50 font-bold transition"
                      >
                        <ShieldAlert className="w-4 h-4 text-purple-600" /> Trang Admin
                      </Link>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold transition text-left"
                    >
                      <LogOut className="w-4 h-4" /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 text-xs font-bold text-cyan-600 hover:bg-cyan-50 border border-cyan-200 rounded-xl transition"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="px-3.5 py-1.5 text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl shadow-md shadow-cyan-600/20 transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 text-slate-700 hover:text-slate-900"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Tìm kiếm linh kiện..."
              className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/ai-assistant"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-xs font-bold"
            >
              <Bot className="w-4 h-4" />
              <span>Trợ lý AI PC & Tư vấn cấu hình</span>
            </Link>

            <Link
              href="/map"
              onClick={() => setIsMenuOpen(false)}
              className="flex items-center gap-2 p-2 text-slate-700 text-xs font-semibold"
            >
              <MapPin className="w-4 h-4 text-cyan-600" />
              <span>Tìm kiếm linh kiện quanh đây</span>
            </Link>

            {mounted && isAuthenticated ? (
              <>
                {user?.role === 'SELLER' || user?.role === 'ADMIN' ? (
                  <Link
                    href="/listings/create"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-cyan-600 text-white text-xs font-bold"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Đăng tin Mua / Bán</span>
                  </Link>
                ) : (
                  <Link
                    href="/seller/register"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold"
                  >
                    <Store className="w-4 h-4" />
                    <span>Đăng ký Bán hàng (Seller)</span>
                  </Link>
                )}

                <Link
                  href="/chat"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-2 p-2 text-slate-700 text-xs font-semibold"
                >
                  <MessageSquare className="w-4 h-4 text-cyan-600" />
                  <span>Tin nhắn</span>
                </Link>

                <Link
                  href="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-2 p-2 text-slate-700 text-xs font-semibold"
                >
                  <UserIcon className="w-4 h-4 text-cyan-600" />
                  <span>Hồ sơ cá nhân</span>
                </Link>

                {user?.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-2 p-2 text-purple-700 text-xs font-bold"
                  >
                    <ShieldAlert className="w-4 h-4 text-purple-600" />
                    <span>Trang Quản trị Admin</span>
                  </Link>
                )}

                <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium">{user?.email}</span>
                  <button onClick={logout} className="text-xs text-rose-600 font-bold">
                    Đăng xuất
                  </button>
                </div>
              </>
            ) : (
              <div className="pt-2 border-t border-slate-100 flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex-1 text-center py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex-1 text-center py-2 bg-cyan-600 text-white rounded-xl text-xs font-bold shadow-md"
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
