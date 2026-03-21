export interface User {
  id: string;
  email: string;
  name: string;
  dob?: string;
  city?: string;
  phone?: string;
  isOnboarded: boolean;
}

export interface Application {
  id: string;
  userId: string;
  status: 'draft' | 'submitted' | 'processing' | 'approved' | 'rejected';
  currentStep: number;
  formData: string | ApplicationFormData;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  documents: Document[];
  appointment?: Appointment;
}

export interface ApplicationFormData {
  firstName?: string;
  lastName?: string;
  dob?: string;
  gender?: string;
  maritalStatus?: string;
  placeOfBirth?: string;
  countryOfBirth?: string;
  fatherName?: string;
  motherName?: string;
  spouseName?: string;
  permanentAddress?: Address;
  presentAddress?: Address;
  phone?: string;
  email?: string;
  emergencyPhone?: string;
  emergencyEmail?: string;
  employmentType?: string;
  organizationName?: string;
  nationality?: string;
  otherNationalities?: string;
  markOfIdentification?: string;
  visibleDistinguishingMark?: string;
  educationalQualification?: string;
  aadharNumber?: string;
  voterId?: string;
  panNumber?: string;
}

export interface Address {
  address: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
}

export interface Document {
  id: string;
  applicationId: string;
  type: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: 'pending' | 'verified' | 'rejected';
  uploadedAt: string;
  verifiedAt?: string;
}

export interface Appointment {
  id: string;
  applicationId: string;
  center: string;
  centerAddress: string;
  date: string;
  timeSlot: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface PassportCenter {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiError {
  error: string;
}
