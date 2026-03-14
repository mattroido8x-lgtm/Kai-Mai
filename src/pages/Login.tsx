import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';

const Login: React.FC = () => {
  const { user, login } = useAuth();

  if (user) return <Navigate to="/" />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50">
      <div className="max-w-md w-full p-8 bg-white rounded-2xl shadow-xl border border-zinc-200">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 mb-2">OmniManager</h1>
          <p className="text-zinc-500 italic serif">Hệ thống quản lý chuyên nghiệp</p>
        </div>
        
        <button
          onClick={login}
          className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all active:scale-95 font-medium"
        >
          <LogIn className="w-5 h-5" />
          Đăng nhập với Google
        </button>
        
        <p className="mt-6 text-center text-xs text-zinc-400 uppercase tracking-widest">
          Truy cập bảo mật
        </p>
      </div>
    </div>
  );
};

export default Login;
