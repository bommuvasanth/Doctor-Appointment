// Mock data store for development without database
import { getTodayInAppointmentTimeZone } from '../utils/appointmentTime.js';

export const mockData = {
  users: [
    {
      id: 1,
      email: 'doctor@test.com',
      password: '$2b$10$yD1KP5oHTv28kLOOymzGJ.mRbq9ls0v6xXvlZ2SPAOY8fWisF71e.', // "password123"
      role: 'doctor',
      fullName: 'Dr. John Smith',
      phone: '1234567890',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 2,
      email: 'patient@test.com',
      password: '$2b$10$yD1KP5oHTv28kLOOymzGJ.mRbq9ls0v6xXvlZ2SPAOY8fWisF71e.', // "password123"
      role: 'patient',
      fullName: 'Jane Doe',
      phone: '9876543210',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 3,
      email: 'admin252@gmail.com',
      password: '$2b$10$ySM0Df3lHW7dh5UOrAj/nem1nF80Z4m0vMFeeMNzBtC6Y9Q4qmwXy', // "patient" (local mock only)
      role: 'admin',
      fullName: 'System Administrator',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
  doctorProfiles: [
    {
      id: 1,
      userId: 1,
      fullName: 'Dr. John Smith',
      specialization: 'Cardiologist',
      qualification: 'MBBS, MD',
      experience: 10,
      contactNumber: '1234567890',
      clinicAddress: '123 Medical Street, City',
      about: 'Experienced cardiologist with 10 years of practice',
      approvalStatus: 'approved',
      specialty: 'Cardiology',
      biography: 'Experienced cardiologist with 10 years of practice',
      consultationFee: 150,
      adminCommissionRate: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
  patientProfiles: [
    {
      id: 1,
      userId: 2,
      fullName: 'Jane Doe',
      dateOfBirth: '1990-01-01',
      gender: 'female',
      contactNumber: '9876543210',
      address: '456 Patient Avenue, City',
      emergencyContact: '9876543211',
      bloodGroup: 'O+',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
  certificates: [],
  availabilitySlots: [
    {
      id: 1,
      doctorProfileId: 1,
      slotDate: getTodayInAppointmentTimeZone(Date.now() + 2 * 24 * 60 * 60 * 1000),
      startTime: '09:00',
      endTime: '09:30',
      status: 'available',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 2,
      doctorProfileId: 1,
      slotDate: getTodayInAppointmentTimeZone(Date.now() + 2 * 24 * 60 * 60 * 1000),
      startTime: '11:00',
      endTime: '11:30',
      status: 'available',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
  appointments: [
    {
      id: 1,
      doctorProfileId: 1,
      patientId: 2,
      availabilitySlotId: null,
      scheduledDate: getTodayInAppointmentTimeZone(Date.now() + 2 * 24 * 60 * 60 * 1000),
      startTime: '10:00',
      endTime: '10:30',
      status: 'confirmed',
      patientNotes: 'Regular checkup, slight chest pain',
      createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
    {
      id: 2,
      doctorProfileId: 1,
      patientId: 2,
      availabilitySlotId: null,
      scheduledDate: getTodayInAppointmentTimeZone(Date.now() - 3 * 24 * 60 * 60 * 1000),
      startTime: '14:00',
      endTime: '14:30',
      status: 'completed',
      patientNotes: 'Follow-up after medication',
      createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
    {
      id: 3,
      doctorProfileId: 1,
      patientId: 2,
      availabilitySlotId: null,
      scheduledDate: getTodayInAppointmentTimeZone(Date.now() + 5 * 24 * 60 * 60 * 1000),
      startTime: '09:00',
      endTime: '09:30',
      status: 'pending',
      patientNotes: 'First consultation',
      createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
  ],
  prescriptions: [],
  notifications: [],
  appSettings: [
    {
      id: 1,
      key: 'platform_name',
      value: { label: 'HealthCare', logoUrl: null },
      description: 'Public application branding.',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ],
};

let nextId = {
  users: 4,
  doctorProfiles: 2,
  patientProfiles: 2,
  certificates: 1,
  availabilitySlots: 3,
  appointments: 4,
  prescriptions: 1,
  notifications: 1,
  appSettings: 2,
};

export function getNextId(table) {
  return nextId[table]++;
}

export function findOne(table, condition) {
  return mockData[table].find((item) => {
    return Object.keys(condition).every((key) => item[key] === condition[key]);
  });
}

export function findAll(table, condition = {}) {
  if (Object.keys(condition).length === 0) {
    return mockData[table];
  }
  return mockData[table].filter((item) => {
    return Object.keys(condition).every((key) => item[key] === condition[key]);
  });
}

export function create(table, data) {
  const id = getNextId(table);
  const newItem = {
    id,
    ...data,
    createdAt: data.createdAt ?? new Date(),
    updatedAt: new Date(),
  };
  mockData[table].push(newItem);
  return newItem;
}

export function update(table, condition, data) {
  const item = findOne(table, condition);
  if (item) {
    Object.assign(item, data, { updatedAt: new Date() });
    return item;
  }
  return null;
}

export function destroy(table, condition) {
  const index = mockData[table].findIndex((item) => {
    return Object.keys(condition).every((key) => item[key] === condition[key]);
  });
  if (index !== -1) {
    mockData[table].splice(index, 1);
    return true;
  }
  return false;
}

export default mockData;
