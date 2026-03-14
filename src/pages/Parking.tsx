import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ParkingSlot } from '../types';
import { Car, Info, XCircle, QrCode, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const Parking: React.FC = () => {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'parkingSlots'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSlots(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ParkingSlot)));
    });
    return () => unsubscribe();
  }, []);

  const handleOccupy = async (slotId: string, tenantName: string, plate: string) => {
    const slotRef = doc(db, 'parkingSlots', slotId);
    await updateDoc(slotRef, {
      status: 'occupied',
      tenantName,
      licensePlate: plate,
      startDate: new Date().toISOString()
    });
  };

  const handleRelease = async (slotId: string) => {
    const slotRef = doc(db, 'parkingSlots', slotId);
    await updateDoc(slotRef, {
      status: 'available',
      tenantName: null,
      licensePlate: null,
      startDate: null
    });
  };

  const indoorSlots = slots.filter(s => s.type === 'indoor').sort((a, b) => a.slotNumber.localeCompare(b.slotNumber));
  const outdoorSlots = slots.filter(s => s.type === 'outdoor').sort((a, b) => a.slotNumber.localeCompare(b.slotNumber));

  const typeLabels: Record<string, string> = {
    indoor: 'Trong nhà',
    outdoor: 'Ngoài trời'
  };

  return (
    <div className="space-y-12">
      {/* Indoor Parking */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-zinc-900">Bãi xe trong nhà</h2>
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Tổng cộng 14 chỗ</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {indoorSlots.map(slot => (
            <SlotCard key={slot.id} slot={slot} onClick={() => setSelectedSlot(slot)} />
          ))}
        </div>
      </section>

      {/* Outdoor Parking */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-zinc-900">Bãi xe ngoài trời</h2>
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Tổng cộng 2 chỗ</span>
        </div>
        <div className="grid grid-cols-2 gap-4 max-w-md">
          {outdoorSlots.map(slot => (
            <SlotCard key={slot.id} slot={slot} onClick={() => setSelectedSlot(slot)} />
          ))}
        </div>
      </section>

      {/* Slot Detail Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-zinc-900">Vị trí {selectedSlot.slotNumber}</h2>
              <button onClick={() => setSelectedSlot(null)} className="p-2 hover:bg-zinc-100 rounded-full">
                <XCircle className="w-6 h-6 text-zinc-400" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-zinc-50 rounded-2xl">
                  <p className="text-[10px] uppercase text-zinc-400 font-bold mb-1">Loại</p>
                  <p className="font-bold text-zinc-900 capitalize">{typeLabels[selectedSlot.type]}</p>
                </div>
                <div className="p-4 bg-zinc-50 rounded-2xl">
                  <p className="text-[10px] uppercase text-zinc-400 font-bold mb-1">Giá</p>
                  <p className="font-bold text-zinc-900">${selectedSlot.price}/ngày</p>
                </div>
              </div>

              {selectedSlot.status === 'occupied' ? (
                <div className="space-y-4">
                  <div className="p-4 border border-zinc-100 rounded-2xl">
                    <p className="text-[10px] uppercase text-zinc-400 font-bold mb-2">Thông tin khách</p>
                    <p className="font-bold text-zinc-900 text-lg">{selectedSlot.tenantName}</p>
                    <p className="text-sm text-zinc-500 font-mono mt-1">{selectedSlot.licensePlate}</p>
                    <p className="text-xs text-zinc-400 mt-2">Bắt đầu: {format(new Date(selectedSlot.startDate!), 'dd/MM/yyyy')}</p>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowPaymentModal(true)}
                      className="flex-1 py-4 bg-zinc-900 text-white rounded-xl font-bold flex items-center justify-center gap-2"
                    >
                      <QrCode className="w-5 h-5" /> Thanh toán
                    </button>
                    <button 
                      onClick={() => handleRelease(selectedSlot.id)}
                      className="flex-1 py-4 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-100 transition-all"
                    >
                      Trả chỗ
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <button 
                    onClick={() => {
                      const name = prompt('Tên khách hàng:');
                      const plate = prompt('Biển số xe:');
                      if (name && plate) handleOccupy(selectedSlot.id, name, plate);
                      setSelectedSlot(null);
                    }}
                    className="w-full py-4 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all"
                  >
                    Sử dụng chỗ
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedSlot && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 text-center">
            <h3 className="text-xl font-bold mb-2">Quét mã thanh toán</h3>
            <p className="text-zinc-500 text-sm mb-6">Thanh toán cho vị trí {selectedSlot.slotNumber}</p>
            
            <div className="bg-zinc-50 p-6 rounded-2xl inline-block mb-6">
              <QRCodeSVG 
                value={`https://payment-gateway.example.com/pay?amount=${selectedSlot.price}&slot=${selectedSlot.slotNumber}&to=parking_manager`} 
                size={200}
              />
            </div>

            <div className="space-y-3">
              <button 
                onClick={() => {
                  addDoc(collection(db, 'transactions'), {
                    category: 'parking',
                    type: 'income',
                    amount: selectedSlot.price,
                    date: new Date().toISOString(),
                    description: `Thanh toán bãi xe cho vị trí ${selectedSlot.slotNumber}`,
                    managerId: auth.currentUser?.uid,
                    status: 'paid'
                  });
                  setShowPaymentModal(false);
                  setSelectedSlot(null);
                }}
                className="w-full py-4 bg-emerald-500 text-white rounded-xl font-bold"
              >
                Xác nhận thanh toán
              </button>
              <button onClick={() => setShowPaymentModal(false)} className="w-full py-4 text-zinc-400 font-medium">Hủy</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SlotCard: React.FC<{ slot: ParkingSlot, onClick: () => void }> = ({ slot, onClick }) => (
  <button 
    onClick={onClick}
    className={cn(
      "aspect-square p-4 rounded-2xl border transition-all flex flex-col items-center justify-center gap-2 relative group",
      slot.status === 'occupied' 
        ? "bg-zinc-900 text-white border-zinc-900 shadow-xl shadow-zinc-200" 
        : "bg-white text-zinc-400 border-zinc-200 hover:border-zinc-900 hover:text-zinc-900"
    )}
  >
    <Car className={cn("w-8 h-8", slot.status === 'occupied' ? "text-white" : "text-zinc-200 group-hover:text-zinc-900")} />
    <span className="text-sm font-bold">{slot.slotNumber}</span>
    {slot.status === 'occupied' && (
      <div className="absolute top-2 right-2 w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
    )}
  </button>
);

export default Parking;
