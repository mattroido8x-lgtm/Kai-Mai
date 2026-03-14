import React, { useState, useEffect, useRef } from 'react';
import { collection, query, onSnapshot, addDoc, orderBy, where, limit } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Message, User } from '../types';
import { Send, User as UserIcon, Search } from 'lucide-react';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const Chat: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const roleLabels: Record<string, string> = {
    admin: 'Quản trị viên',
    guestHouseManager: 'Quản lý Nhà khách',
    parkingManager: 'Quản lý Bãi xe',
    gardenManager: 'Quản lý Sân vườn'
  };

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => doc.data() as User);
      setUsers(usersData.filter(u => u.uid !== user?.uid));
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!selectedUser || !user) return;

    const q = query(
      collection(db, 'messages'),
      where('senderId', 'in', [user.uid, selectedUser.uid]),
      where('receiverId', 'in', [user.uid, selectedUser.uid]),
      orderBy('timestamp', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    });

    return () => unsubscribe();
  }, [selectedUser, user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || !user) return;

    await addDoc(collection(db, 'messages'), {
      senderId: user.uid,
      receiverId: selectedUser.uid,
      content: newMessage,
      timestamp: new Date().toISOString()
    });

    setNewMessage('');
  };

  return (
    <div className="h-[calc(100vh-12rem)] flex bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-sm">
      {/* Users List */}
      <div className="w-80 border-r border-zinc-100 flex flex-col">
        <div className="p-6 border-b border-zinc-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input 
              placeholder="Tìm kiếm người dùng..." 
              className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-100 rounded-xl text-sm focus:ring-2 focus:ring-zinc-900 outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {users.map(u => (
            <button
              key={u.uid}
              onClick={() => setSelectedUser(u)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-2xl transition-all",
                selectedUser?.uid === u.uid ? "bg-zinc-900 text-white shadow-lg" : "hover:bg-zinc-50 text-zinc-600"
              )}
            >
              <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center font-bold overflow-hidden">
                {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : u.displayName[0]}
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold truncate">{u.displayName}</p>
                <p className={cn("text-[10px] uppercase font-mono truncate", selectedUser?.uid === u.uid ? "text-zinc-400" : "text-zinc-400")}>{roleLabels[u.role] || u.role}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedUser ? (
          <>
            <div className="p-6 border-b border-zinc-100 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center font-bold overflow-hidden">
                {selectedUser.photoURL ? <img src={selectedUser.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : selectedUser.displayName[0]}
              </div>
              <div>
                <h3 className="font-bold text-zinc-900">{selectedUser.displayName}</h3>
                <p className="text-[10px] uppercase font-mono text-zinc-400">{roleLabels[selectedUser.role] || selectedUser.role}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              {messages.map((msg, i) => {
                const isMe = msg.senderId === user?.uid;
                return (
                  <div key={msg.id} className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                    <div className={cn(
                      "max-w-[70%] p-4 rounded-2xl text-sm",
                      isMe ? "bg-zinc-900 text-white rounded-tr-none" : "bg-zinc-100 text-zinc-900 rounded-tl-none"
                    )}>
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-zinc-400 mt-1 font-mono">
                      {format(new Date(msg.timestamp), 'HH:mm')}
                    </span>
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-6 border-t border-zinc-100 flex gap-4">
              <input 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Nhập tin nhắn..." 
                className="flex-1 p-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-2 focus:ring-zinc-900 outline-none"
              />
              <button 
                type="submit"
                className="p-4 bg-zinc-900 text-white rounded-2xl hover:bg-zinc-800 transition-all active:scale-95"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-400">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-sm font-medium">Chọn một người dùng để bắt đầu trò chuyện</p>
          </div>
        )}
      </div>
    </div>
  );
};

const MessageSquare = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
  </svg>
);

export default Chat;
