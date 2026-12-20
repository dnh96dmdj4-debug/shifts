export type Role = 'owner' | 'admin' | 'worker' | 'supervisor';
export type Profile = {
  id: string;
  agency_id: string | null;
  role: Role;
  full_name: string;
  email: string | null;
  phone: string | null;
  photo_path: string | null;
  status: 'invited' | 'active' | 'suspended';
  must_change_password: boolean;
  client_id: string | null;
};
export type Shift = {
  id: string;
  agency_id: string;
  client_id: string;
  title: string;
  location: string | null;
  start_at: string;
  end_at: string;
  unpaid_break_minutes: number;
  pay_rate: number;
  slots: number;
  booking_mode: 'instant' | 'approval';
  status: 'draft' | 'published' | 'cancelled';
  notes: string | null;
};
export type BookingStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'waitlist';
