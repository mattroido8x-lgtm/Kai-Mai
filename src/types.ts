export type UserRole = 'admin' | 'guestHouseManager' | 'parkingManager' | 'gardenManager';

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
}

export interface GuestHouseBed {
  id: string;
  roomId: string;
  bedNumber: string;
  status: 'available' | 'occupied' | 'maintenance';
  guestName?: string;
  checkInDate?: string;
  checkOutDate?: string;
  price: number;
}

export interface GuestHouseRoom {
  id: string;
  roomNumber: string;
  floor: number;
  bedCount: number;
}

export interface ParkingSlot {
  id: string;
  slotNumber: string;
  type: 'indoor' | 'outdoor';
  status: 'available' | 'occupied';
  price: number;
  tenantName?: string;
  licensePlate?: string;
  startDate?: string;
  endDate?: string;
}

export interface GardenZone {
  id: string;
  zoneName: string;
  area: number;
  price: number;
  tenantName?: string;
  status: 'available' | 'occupied';
  startDate?: string;
  endDate?: string;
}

export interface Transaction {
  id: string;
  category: 'guestHouse' | 'parking' | 'garden';
  type: 'income' | 'expense';
  amount: number;
  date: string;
  description: string;
  managerId: string;
  status: 'paid' | 'pending';
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'payment' | 'checkIn' | 'checkOut' | 'chat';
  timestamp: string;
  read: boolean;
}
