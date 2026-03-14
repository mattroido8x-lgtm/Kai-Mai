import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Transaction } from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Bed, 
  Car, 
  Trees,
  Calendar
} from 'lucide-react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, isWithinInterval } from 'date-fns';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    let q = query(collection(db, 'transactions'));
    if (user?.role !== 'admin') {
      const category = user?.role === 'guestHouseManager' ? 'guestHouse' : 
                       user?.role === 'parkingManager' ? 'parking' : 'garden';
      q = query(collection(db, 'transactions'), where('category', '==', category));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction)));
    });

    return () => unsubscribe();
  }, [user]);

  const filterTransactions = (txs: Transaction[]) => {
    const now = new Date();
    let interval: { start: Date; end: Date };

    if (timeframe === 'week') {
      interval = { start: startOfWeek(now), end: endOfWeek(now) };
    } else if (timeframe === 'month') {
      interval = { start: startOfMonth(now), end: endOfMonth(now) };
    } else {
      interval = { start: startOfYear(now), end: endOfYear(now) };
    }

    return txs.filter(tx => isWithinInterval(new Date(tx.date), interval));
  };

  const filteredTxs = filterTransactions(transactions);
  const totalIncome = filteredTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = filteredTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netProfit = totalIncome - totalExpense;

  const chartData = filteredTxs.reduce((acc: any[], tx) => {
    const dateKey = format(new Date(tx.date), timeframe === 'year' ? 'MMM' : 'dd MMM');
    const existing = acc.find(d => d.name === dateKey);
    if (existing) {
      if (tx.type === 'income') existing.income += tx.amount;
      else existing.expense += tx.amount;
    } else {
      acc.push({ name: dateKey, income: tx.type === 'income' ? tx.amount : 0, expense: tx.type === 'expense' ? tx.amount : 0 });
    }
    return acc;
  }, []).sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());

  const timeframeLabels: Record<string, string> = {
    week: 'Tuần',
    month: 'Tháng',
    year: 'Năm'
  };

  const categoryLabels: Record<string, string> = {
    guestHouse: 'Nhà khách',
    parking: 'Bãi xe',
    garden: 'Sân vườn'
  };

  const categoryData = [
    { name: 'Nhà khách', value: filteredTxs.filter(t => t.category === 'guestHouse' && t.type === 'income').reduce((sum, t) => sum + t.amount, 0), color: '#18181b' },
    { name: 'Bãi xe', value: filteredTxs.filter(t => t.category === 'parking' && t.type === 'income').reduce((sum, t) => sum + t.amount, 0), color: '#71717a' },
    { name: 'Sân vườn', value: filteredTxs.filter(t => t.category === 'garden' && t.type === 'income').reduce((sum, t) => sum + t.amount, 0), color: '#a1a1aa' },
  ].filter(c => c.value > 0);

  return (
    <div className="space-y-8">
      {/* Timeframe Selector */}
      <div className="flex items-center justify-between">
        <div className="flex bg-white p-1 rounded-xl border border-zinc-200">
          {(['week', 'month', 'year'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTimeframe(t)}
              className={`px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                timeframe === t ? 'bg-zinc-900 text-white shadow-lg' : 'text-zinc-400 hover:text-zinc-900'
              }`}
            >
              {timeframeLabels[t]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-zinc-400 text-xs font-medium">
          <Calendar className="w-4 h-4" />
          {format(new Date(), 'MMMM yyyy')}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Tổng thu nhập" value={totalIncome} icon={TrendingUp} color="emerald" />
        <StatCard title="Tổng chi phí" value={totalExpense} icon={TrendingDown} color="red" />
        <StatCard title="Lợi nhuận ròng" value={netProfit} icon={DollarSign} color="zinc" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-zinc-900">Tổng quan doanh thu</h3>
            <div className="flex items-center gap-4 text-xs font-medium">
              <div className="flex items-center gap-2"><span className="w-3 h-3 bg-zinc-900 rounded-full"></span> Thu</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 bg-zinc-200 rounded-full"></span> Chi</div>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a1a1aa' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a1a1aa' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e4e4e7', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar dataKey="income" fill="#18181b" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="expense" fill="#e4e4e7" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
          <h3 className="text-lg font-bold text-zinc-900 mb-8">Theo danh mục</h3>
          <div className="h-[200px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] uppercase font-bold text-zinc-400">Tổng</span>
              <span className="text-xl font-bold text-zinc-900">${totalIncome}</span>
            </div>
          </div>
          <div className="mt-8 space-y-4">
            {categoryData.map((cat, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }}></div>
                  <span className="text-sm font-medium text-zinc-600">{cat.name}</span>
                </div>
                <span className="text-sm font-bold text-zinc-900">${cat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-zinc-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">Giao dịch gần đây</h3>
          <button className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900 transition-colors">Xem tất cả</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-zinc-50">
                <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Ngày</th>
                <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Danh mục</th>
                <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Mô tả</th>
                <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Số tiền</th>
                <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredTxs.slice(0, 5).map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-8 py-4 text-sm text-zinc-500">{format(new Date(tx.date), 'dd/MM/yyyy')}</td>
                  <td className="px-8 py-4">
                    <span className="flex items-center gap-2 text-sm font-medium text-zinc-900">
                      {tx.category === 'guestHouse' ? <Bed className="w-4 h-4" /> : 
                       tx.category === 'parking' ? <Car className="w-4 h-4" /> : <Trees className="w-4 h-4" />}
                      {categoryLabels[tx.category]}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-sm text-zinc-600">{tx.description}</td>
                  <td className={`px-8 py-4 text-sm font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {tx.type === 'income' ? '+' : '-'}${tx.amount}
                  </td>
                  <td className="px-8 py-4">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full ${
                      tx.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {tx.status === 'paid' ? 'Đã thanh toán' : 'Chờ xử lý'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }: { title: string, value: number, icon: any, color: string }) => (
  <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-3 rounded-2xl bg-${color}-50`}>
        <Icon className={`w-6 h-6 text-${color}-600`} />
      </div>
      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Live</span>
    </div>
    <p className="text-sm font-medium text-zinc-500 mb-1">{title}</p>
    <p className="text-3xl font-bold text-zinc-900">${Math.abs(value).toLocaleString()}</p>
  </div>
);

export default Dashboard;
