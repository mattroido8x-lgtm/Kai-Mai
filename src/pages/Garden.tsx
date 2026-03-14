import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { GardenZone } from '../types';
import { Trees, User, Calendar, DollarSign, XCircle, MapPin, Edit } from 'lucide-react';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const Garden: React.FC = () => {
  const [zones, setZones] = useState<GardenZone[]>([]);
  const [selectedZone, setSelectedZone] = useState<GardenZone | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'gardenZones'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setZones(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GardenZone)));
    });
    return () => unsubscribe();
  }, []);

  const handleRent = async (zoneId: string, tenantName: string) => {
    const zoneRef = doc(db, 'gardenZones', zoneId);
    await updateDoc(zoneRef, {
      status: 'occupied',
      tenantName,
      startDate: new Date().toISOString()
    });
  };

  const handleRelease = async (zoneId: string) => {
    const zoneRef = doc(db, 'gardenZones', zoneId);
    await updateDoc(zoneRef, {
      status: 'available',
      tenantName: null,
      startDate: null
    });
  };

  const handleEditZone = async (zone: GardenZone) => {
    const newName = prompt('Tên khu vườn:', zone.zoneName);
    const newArea = prompt('Diện tích (m²):', zone.area.toString());
    const newPrice = prompt('Giá thuê ($/tháng):', zone.price.toString());
    const newImage = prompt('URL hình ảnh (để trống nếu giữ nguyên):');

    if (newName && newArea && newPrice) {
      const zoneRef = doc(db, 'gardenZones', zone.id);
      const updates: any = {
        zoneName: newName,
        area: Number(newArea),
        price: Number(newPrice)
      };
      if (newImage) updates.imageUrl = newImage;
      
      await updateDoc(zoneRef, updates);
      alert('Đã cập nhật thông tin khu vườn!');
      setSelectedZone(null);
    }
  };

  const statusLabels: Record<string, string> = {
    available: 'Trống',
    occupied: 'Đã thuê'
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-zinc-900">Quản lý khu vườn</h2>
        <span className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full text-xs font-bold uppercase tracking-widest">Tổng cộng 5 khu</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {zones.map(zone => (
          <div 
            key={zone.id}
            onClick={() => setSelectedZone(zone)}
            className={cn(
              "group cursor-pointer bg-white rounded-3xl border border-zinc-200 overflow-hidden transition-all hover:shadow-2xl hover:-translate-y-1",
              zone.status === 'occupied' ? "border-emerald-100" : ""
            )}
          >
            <div className="h-48 bg-zinc-100 relative overflow-hidden">
              <img 
                src={(zone as any).imageUrl || `https://picsum.photos/seed/garden-${zone.zoneName}/800/600`} 
                alt="" 
                className="w-full h-full object-cover opacity-80 group-hover:scale-110 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
              <div className="absolute bottom-6 left-6 text-white">
                <h3 className="text-2xl font-bold">{zone.zoneName}</h3>
                <p className="text-xs font-mono opacity-80 uppercase tracking-widest">Diện tích {zone.area} m²</p>
              </div>
              <div className={cn(
                "absolute top-6 right-6 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                zone.status === 'occupied' ? "bg-emerald-500 text-white" : "bg-white/20 backdrop-blur-md text-white"
              )}>
                {statusLabels[zone.status]}
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-500">
                  <DollarSign className="w-4 h-4" />
                  <span className="text-sm font-bold text-zinc-900">${zone.price}/tháng</span>
                </div>
                {zone.status === 'occupied' && (
                  <div className="flex items-center gap-2 text-zinc-500">
                    <User className="w-4 h-4" />
                    <span className="text-sm font-medium text-zinc-900">{zone.tenantName}</span>
                  </div>
                )}
              </div>

              {zone.status === 'occupied' ? (
                <div className="pt-4 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-400">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Từ {format(new Date(zone.startDate!), 'dd/MM')}
                  </div>
                  <button className="text-emerald-600 font-bold hover:underline">Xem chi tiết</button>
                </div>
              ) : (
                <div className="pt-4 border-t border-zinc-100">
                  <p className="text-sm text-zinc-400 italic">Sẵn sàng cho thuê</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Zone Detail Modal */}
      {selectedZone && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-zinc-900">{selectedZone.zoneName}</h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleEditZone(selectedZone)}
                  className="p-2 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-900"
                >
                  <Edit className="w-5 h-5" />
                </button>
                <button onClick={() => setSelectedZone(null)} className="p-2 hover:bg-zinc-100 rounded-full">
                  <XCircle className="w-6 h-6 text-zinc-400" />
                </button>
              </div>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-zinc-50 rounded-2xl">
                  <p className="text-[10px] uppercase text-zinc-400 font-bold mb-1">Diện tích</p>
                  <p className="font-bold text-zinc-900">{selectedZone.area} m²</p>
                </div>
                <div className="p-4 bg-zinc-50 rounded-2xl">
                  <p className="text-[10px] uppercase text-zinc-400 font-bold mb-1">Giá thuê tháng</p>
                  <p className="font-bold text-zinc-900">${selectedZone.price}</p>
                </div>
              </div>

              {selectedZone.status === 'occupied' ? (
                <div className="space-y-4">
                  <div className="p-6 border border-zinc-100 rounded-2xl bg-zinc-50/50">
                    <p className="text-[10px] uppercase text-zinc-400 font-bold mb-3">Khách thuê hiện tại</p>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-500 font-bold text-xl">
                        {selectedZone.tenantName?.[0]}
                      </div>
                      <div>
                        <p className="font-bold text-zinc-900 text-lg">{selectedZone.tenantName}</p>
                        <p className="text-xs text-zinc-400">Bắt đầu thuê từ {format(new Date(selectedZone.startDate!), 'dd/MM/yyyy')}</p>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleRelease(selectedZone.id)}
                    className="w-full py-4 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-100 transition-all"
                  >
                    Chấm dứt hợp đồng
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <button 
                    onClick={() => {
                      const name = prompt('Tên khách thuê:');
                      if (name) handleRent(selectedZone.id, name);
                      setSelectedZone(null);
                    }}
                    className="w-full py-4 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all"
                  >
                    Bắt đầu cho thuê
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Garden;
