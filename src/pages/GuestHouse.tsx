import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  updateDoc, 
  addDoc, 
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { GuestHouseRoom, GuestHouseBed, Transaction } from '../types';
import { 
  Users, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Bed as BedIcon,
  Download,
  FileSpreadsheet,
  FileText,
  Settings
} from 'lucide-react';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const GuestHouse: React.FC = () => {
  const [rooms, setRooms] = useState<GuestHouseRoom[]>([]);
  const [beds, setBeds] = useState<GuestHouseBed[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [bulkCheckInCount, setBulkCheckInCount] = useState(1);
  const [guestNames, setGuestNames] = useState<string[]>(['']);

  useEffect(() => {
    const qRooms = query(collection(db, 'rooms'));
    const unsubscribeRooms = onSnapshot(qRooms, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GuestHouseRoom));
      setRooms(roomsData.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)));
      if (roomsData.length > 0 && !selectedRoom) setSelectedRoom(roomsData[0].id);
    });

    const qBeds = query(collection(db, 'beds'));
    const unsubscribeBeds = onSnapshot(qBeds, (snapshot) => {
      const bedsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GuestHouseBed));
      setBeds(bedsData);
    });

    return () => {
      unsubscribeRooms();
      unsubscribeBeds();
    };
  }, []);

  const handleCheckIn = async (bedId: string, guestName: string) => {
    const bedRef = doc(db, 'beds', bedId);
    await updateDoc(bedRef, {
      status: 'occupied',
      guestName,
      checkInDate: new Date().toISOString()
    });

    // Log transaction
    const bed = beds.find(b => b.id === bedId);
    await addDoc(collection(db, 'transactions'), {
      category: 'guestHouse',
      type: 'income',
      amount: bed?.price || 0,
      date: new Date().toISOString(),
      description: `Check-in for bed ${bed?.bedNumber} in room ${rooms.find(r => r.id === bed?.roomId)?.roomNumber}`,
      managerId: auth.currentUser?.uid,
      status: 'paid'
    });
  };

  const handleCheckOut = async (bedId: string) => {
    const bedRef = doc(db, 'beds', bedId);
    await updateDoc(bedRef, {
      status: 'available',
      guestName: null,
      checkInDate: null,
      checkOutDate: null
    });
  };

  const handleUpdateRoomPrice = async () => {
    if (!selectedRoom) return;
    const newPrice = prompt('Nhập giá mới cho tất cả giường trong phòng này:');
    if (!newPrice || isNaN(Number(newPrice))) return;

    const batch = writeBatch(db);
    selectedRoomBeds.forEach(bed => {
      const bedRef = doc(db, 'beds', bed.id);
      batch.update(bedRef, { price: Number(newPrice) });
    });
    await batch.commit();
    alert('Đã cập nhật giá thành công!');
  };

  const statusLabels: Record<string, string> = {
    available: 'Trống',
    occupied: 'Đã có khách',
    maintenance: 'Bảo trì'
  };

  const handleBulkCheckIn = async () => {
    const availableBeds = beds.filter(b => b.status === 'available');
    if (availableBeds.length < bulkCheckInCount) {
      alert('Không đủ giường trống!');
      return;
    }

    const batch = writeBatch(db);
    for (let i = 0; i < bulkCheckInCount; i++) {
      const bed = availableBeds[i];
      const bedRef = doc(db, 'beds', bed.id);
      batch.update(bedRef, {
        status: 'occupied',
        guestName: guestNames[i] || `Khách ${i + 1}`,
        checkInDate: new Date().toISOString()
      });

      const transRef = doc(collection(db, 'transactions'));
      batch.set(transRef, {
        category: 'guestHouse',
        type: 'income',
        amount: bed.price,
        date: new Date().toISOString(),
        description: `Nhận phòng hàng loạt cho giường ${bed.bedNumber}`,
        managerId: auth.currentUser?.uid,
        status: 'paid'
      });
    }

    await batch.commit();
    setShowCheckInModal(false);
    setGuestNames(['']);
    setBulkCheckInCount(1);
  };

  const exportToExcel = () => {
    const data = beds.map(bed => ({
      'Phòng': rooms.find(r => r.id === bed.roomId)?.roomNumber,
      'Giường': bed.bedNumber,
      'Trạng thái': statusLabels[bed.status],
      'Khách hàng': bed.guestName || '-',
      'Ngày nhận phòng': bed.checkInDate ? format(new Date(bed.checkInDate), 'dd/MM/yyyy HH:mm') : '-'
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Beds");
    XLSX.writeFile(wb, "Bao_cao_Nha_khach.xlsx");
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Bao cao trang thai Nha khach", 14, 15);
    const tableData = beds.map(bed => [
      rooms.find(r => r.id === bed.roomId)?.roomNumber || '',
      bed.bedNumber,
      statusLabels[bed.status],
      bed.guestName || '-',
      bed.checkInDate ? format(new Date(bed.checkInDate), 'dd/MM/yyyy HH:mm') : '-'
    ]);
    (doc as any).autoTable({
      head: [['Phong', 'Giuong', 'Trang thai', 'Khach hang', 'Nhan phong']],
      body: tableData,
      startY: 20
    });
    doc.save("Bao_cao_Nha_khach.pdf");
  };

  const selectedRoomBeds = beds.filter(b => b.roomId === selectedRoom);

  return (
    <div className="space-y-8">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowCheckInModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all font-medium"
          >
            <Plus className="w-5 h-5" />
            Nhận phòng hàng loạt
          </button>
          <button 
            onClick={handleUpdateRoomPrice}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-zinc-200 text-zinc-600 rounded-xl hover:bg-zinc-50 transition-all font-medium"
          >
            <Settings className="w-5 h-5" />
            Cài đặt giá phòng
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportToExcel} className="p-3 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all text-zinc-600">
            <FileSpreadsheet className="w-5 h-5" />
          </button>
          <button onClick={exportToPDF} className="p-3 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all text-zinc-600">
            <FileText className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Room Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {rooms.map(room => (
          <button
            key={room.id}
            onClick={() => setSelectedRoom(room.id)}
            className={cn(
              "px-6 py-3 rounded-xl border transition-all whitespace-nowrap font-medium",
              selectedRoom === room.id 
                ? "bg-zinc-900 text-white border-zinc-900 shadow-lg shadow-zinc-200" 
                : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400"
            )}
          >
            Phòng {room.roomNumber}
          </button>
        ))}
      </div>

      {/* Bed Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {selectedRoomBeds.map(bed => (
          <div 
            key={bed.id}
            className={cn(
              "p-6 rounded-2xl border transition-all relative group overflow-hidden",
              bed.status === 'occupied' 
                ? "bg-white border-zinc-200" 
                : "bg-white border-dashed border-zinc-300 hover:border-zinc-900"
            )}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-xl bg-zinc-50">
                <BedIcon className={cn("w-6 h-6", bed.status === 'occupied' ? "text-zinc-900" : "text-zinc-300")} />
              </div>
              <span className={cn(
                "text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full",
                bed.status === 'occupied' ? "bg-zinc-100 text-zinc-900" : "bg-zinc-50 text-zinc-400"
              )}>
                {statusLabels[bed.status]}
              </span>
            </div>
            
            <h3 className="text-lg font-bold text-zinc-900">Giường {bed.bedNumber}</h3>
            
            {bed.status === 'occupied' ? (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium text-zinc-600 flex items-center gap-2">
                  <Users className="w-4 h-4" /> {bed.guestName}
                </p>
                <p className="text-xs text-zinc-400">
                  Vào: {bed.checkInDate ? format(new Date(bed.checkInDate), 'dd/MM, HH:mm') : '-'}
                </p>
                <button 
                  onClick={() => handleCheckOut(bed.id)}
                  className="mt-4 w-full py-2 text-xs font-bold uppercase tracking-widest text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  Trả phòng
                </button>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-sm text-zinc-400 italic">Sẵn sàng đón khách</p>
                <button 
                  onClick={() => {
                    const name = prompt('Nhập tên khách hàng:');
                    if (name) handleCheckIn(bed.id, name);
                  }}
                  className="mt-4 w-full py-2 text-xs font-bold uppercase tracking-widest text-zinc-900 hover:bg-zinc-100 rounded-lg transition-all border border-zinc-200"
                >
                  Nhận phòng
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bulk Check-in Modal */}
      {showCheckInModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-zinc-900">Nhận phòng hàng loạt</h2>
              <button onClick={() => setShowCheckInModal(false)} className="p-2 hover:bg-zinc-100 rounded-full">
                <XCircle className="w-6 h-6 text-zinc-400" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Số lượng khách (2-20)</label>
                <input 
                  type="number" 
                  min="2" 
                  max="20" 
                  value={bulkCheckInCount}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setBulkCheckInCount(val);
                    setGuestNames(Array(val).fill(''));
                  }}
                  className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none"
                />
              </div>

              <div className="max-h-60 overflow-y-auto space-y-3 pr-2">
                {guestNames.map((name, i) => (
                  <input 
                    key={i}
                    placeholder={`Tên khách hàng ${i + 1}`}
                    value={name}
                    onChange={(e) => {
                      const newNames = [...guestNames];
                      newNames[i] = e.target.value;
                      setGuestNames(newNames);
                    }}
                    className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm"
                  />
                ))}
              </div>

              <button 
                onClick={handleBulkCheckIn}
                className="w-full py-4 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all"
              >
                Xác nhận nhận phòng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestHouse;
