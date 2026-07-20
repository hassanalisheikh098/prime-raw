export type Role = "owner" | "manager" | "auditor";

export type Profile = {
  id: string;
  name: string;
  email: string;
  role: Role;
  factory_id: string | null;
  active?: boolean;
};

export type Factory = {
  id: string;
  name: string;
  location: string | null;
  raw_stock?: number;
};

export type Item = {
  id: string;
  sku: string | null;
  name: string;
  barcode: string;
  approved: boolean;
  active: boolean;
  raw_per_unit: number;
  created_at: string;
};

// Unit label for the single raw material (change here if the client uses a different unit).
export const RAW_UNIT = "kg";
