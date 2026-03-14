import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  Bed, 
  Car, 
  Trees, 
  MessageSquare, 
  LogOut,
  Bell,
  Shield
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Tổng quan', path: '/', icon: LayoutDashboard, roles: ['admin', 'guestHouseManager', 'parkingManager', 'gardenManager'] },
    { name: 'Nhà khách', path: '/guest-house', icon: Bed, roles: ['admin', 'guestHouseManager'] },
    { name: 'Bãi xe', path: '/parking', icon: Car, roles: ['admin', 'parkingManager'] },
    { name: 'Sân vườn', path: '/garden', icon: Trees, roles: ['admin', 'gardenManager'] },
    { name: 'Trò chuyện', path: '/chat', icon: MessageSquare, roles: ['admin', 'guestHouseManager', 'parkingManager', 'gardenManager'] },
    { name: 'Người dùng', path: '/users', icon: Shield, roles: ['admin'] },
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(user?.role || ''));

  const roleLabels: Record<string, string> = {
    admin: 'Quản trị viên',
    guestHouseManager: 'Quản lý Nhà khách',
    parkingManager: 'Quản lý Bãi xe',
    gardenManager: 'Quản lý Sân vườn'
  };

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-zinc-200 flex flex-col">
        <div className="p-6 border-bottom border-zinc-100">
          <h1 className="text-xl font-bold text-zinc-900">OmniManager</h1>
          <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-mono mt-1">Hệ thống v1.0</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
                location.pathname === item.path 
                  ? "bg-zinc-900 text-white shadow-lg shadow-zinc-200" 
                  : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-100">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 mb-4">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full border border-zinc-200" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-500 font-bold">
                {user?.displayName?.[0]}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-zinc-900 truncate">{user?.displayName}</p>
              <p className="text-[10px] uppercase text-zinc-400 font-mono truncate">{roleLabels[user?.role || ''] || user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-all font-medium"
          >
            <LogOut className="w-5 h-5" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-8">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">
            {navItems.find(item => item.path === location.pathname)?.name || 'Tổng quan'}
          </h2>
          <div className="flex items-center gap-4">
            <button className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
