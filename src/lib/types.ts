export type Role = "owner" | "manager" | "auditor";

export type Profile = {
  id: string;
  name: string;
  email: string;
  role: Role;
  factory_id: string | null;
};

export type Factory = {
  id: string;
  name: string;
  location: string | null;
};

export type RawMaterial = {
  id: string;
  name: string;
  unit: string;
};

export type Item = {
  id: string;
  sku: string | null;
  name: string;
  barcode: string;
  approved: boolean;
  created_at: string;
};
