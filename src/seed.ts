import { collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { db } from './firebase';

export const seedInitialData = async () => {
  const roomsSnapshot = await getDocs(collection(db, 'rooms'));
  if (!roomsSnapshot.empty) return; // Already seeded

  const batch = writeBatch(db);

  // Seed Rooms
  const rooms = [
    { roomNumber: '101', floor: 1, bedCount: 8 },
    { roomNumber: '201', floor: 2, bedCount: 2 },
    { roomNumber: '202', floor: 2, bedCount: 2 },
    { roomNumber: '203', floor: 2, bedCount: 2 },
    { roomNumber: '204', floor: 2, bedCount: 2 },
    { roomNumber: '205', floor: 2, bedCount: 2 },
    { roomNumber: '206', floor: 2, bedCount: 2 },
    { roomNumber: '207', floor: 2, bedCount: 2 },
    { roomNumber: '208', floor: 2, bedCount: 2 },
  ];

  rooms.forEach(roomData => {
    const roomRef = doc(collection(db, 'rooms'));
    batch.set(roomRef, roomData);

    // Seed Beds for each room
    for (let i = 1; i <= roomData.bedCount; i++) {
      const bedRef = doc(collection(db, 'beds'));
      batch.set(bedRef, {
        roomId: roomRef.id,
        bedNumber: `${roomData.roomNumber}-${i}`,
        status: 'available',
        price: roomData.floor === 1 ? 10 : 15
      });
    }
  });

  // Seed Parking Slots
  // Indoor: 14 slots
  for (let i = 1; i <= 14; i++) {
    const slotRef = doc(collection(db, 'parkingSlots'));
    batch.set(slotRef, {
      slotNumber: `I-${i.toString().padStart(2, '0')}`,
      type: 'indoor',
      status: 'available',
      price: 20
    });
  }
  // Outdoor: 2 slots
  for (let i = 1; i <= 2; i++) {
    const slotRef = doc(collection(db, 'parkingSlots'));
    batch.set(slotRef, {
      slotNumber: `O-${i.toString().padStart(2, '0')}`,
      type: 'outdoor',
      status: 'available',
      price: 15
    });
  }

  // Seed Garden Zones: 5 zones
  const gardenZones = [
    { zoneName: 'Zone A', area: 100, price: 50, status: 'available' },
    { zoneName: 'Zone B', area: 150, price: 75, status: 'available' },
    { zoneName: 'Zone C', area: 200, price: 100, status: 'available' },
    { zoneName: 'Zone D', area: 120, price: 60, status: 'available' },
    { zoneName: 'Zone E', area: 180, price: 90, status: 'available' },
  ];

  gardenZones.forEach(zone => {
    const zoneRef = doc(collection(db, 'gardenZones'));
    batch.set(zoneRef, zone);
  });

  await batch.commit();
  console.log('Initial data seeded successfully');
};
