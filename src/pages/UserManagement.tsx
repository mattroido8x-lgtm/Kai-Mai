import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, UserRole } from '../types';
import { Shield, User as UserIcon, CheckCircle2, AlertCircle } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUsers(snapshot.docs.map(doc => doc.data() as User));
    });
    return () => unsubscribe();
  }, []);

  const handleUpdateRole = async (uid: string, newRole: UserRole) => {
    setUpdating(uid);
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { role: newRole });
    } catch (error) {
      console.error('Error updating role:', error);
    } finally {
      setUpdating(null);
    }
  };

  const roleLabels: Record<UserRole, string> = {
    admin: 'Quản trị viên',
    guestHouseManager: 'Quản lý Nhà khách',
    parkingManager: 'Quản lý Bãi xe',
    gardenManager: 'Quản lý Sân vườn'
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-zinc-900">Quản lý người dùng & Phân quyền</h2>
        <span className="px-4 py-2 bg-zinc-100 text-zinc-600 rounded-full text-xs font-bold uppercase tracking-widest">
          {users.length} Người dùng
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-100">
              <th className="p-6 text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Người dùng</th>
              <th className="p-6 text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Email</th>
              <th className="p-6 text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Vai trò hiện tại</th>
              <th className="p-6 text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Thay đổi vai trò</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            {users.map((u) => (
              <tr key={u.uid} className="hover:bg-zinc-50/50 transition-colors">
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center overflow-hidden border border-zinc-200">
                      {u.photoURL ? (
                        <img src={u.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <UserIcon className="w-5 h-5 text-zinc-400" />
                      )}
                    </div>
                    <span className="font-bold text-zinc-900">{u.displayName}</span>
                  </div>
                </td>
                <td className="p-6 text-sm text-zinc-500 font-mono">{u.email}</td>
                <td className="p-6">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                    u.role === 'admin' ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600"
                  )}>
                    {roleLabels[u.role]}
                  </span>
                </td>
                <td className="p-6">
                  <select
                    value={u.role}
                    disabled={updating === u.uid}
                    onChange={(e) => handleUpdateRole(u.uid, e.target.value as UserRole)}
                    className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-zinc-900 outline-none disabled:opacity-50"
                  >
                    {Object.entries(roleLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-8 bg-zinc-900 rounded-3xl text-white">
        <div className="flex items-start gap-4">
          <Shield className="w-8 h-8 text-emerald-400 shrink-0" />
          <div>
            <h3 className="text-xl font-bold mb-2">Hướng dẫn phân quyền</h3>
            <div className="space-y-4 text-zinc-400 text-sm leading-relaxed">
              <p>
                <strong className="text-white">Quản trị viên (Admin):</strong> Có toàn quyền truy cập vào tất cả các tính năng, bao gồm quản lý người dùng, xem tất cả báo cáo tài chính và cấu hình hệ thống.
              </p>
              <p>
                <strong className="text-white">Quản lý Nhà khách:</strong> Chỉ có quyền truy cập vào mục "Nhà khách". Có thể quản lý phòng, giường, thực hiện check-in/check-out và xem báo cáo liên quan đến nhà khách.
              </p>
              <p>
                <strong className="text-white">Quản lý Bãi xe:</strong> Chỉ có quyền truy cập vào mục "Bãi xe". Có thể quản lý các vị trí đỗ xe, ghi nhận xe vào/ra và xử lý thanh toán bãi xe.
              </p>
              <p>
                <strong className="text-white">Quản lý Sân vườn:</strong> Chỉ có quyền truy cập vào mục "Sân vườn". Có thể quản lý các khu vực vườn, quản lý hợp đồng thuê vườn và theo dõi thời hạn thuê.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;
