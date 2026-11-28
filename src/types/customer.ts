import type { BaseEntity } from './common';

export type CustomerType = 'individual' | 'business';
export type CustomerStatus = 'active' | 'inactive' | 'churned';

export interface CustomerAddress {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface Customer extends BaseEntity {
  name: string;
  email?: string;
  phone?: string;
  altPhone?: string;
  type?: CustomerType;
  contactPerson?: string;
  gstNumber?: string;
  panNumber?: string;
  billingAddress?: CustomerAddress;
  shippingAddress?: CustomerAddress;
  openingBalance?: number;
  creditLimit?: number;
  paymentTerms?: string;
  notes?: string;
  tags?: string[];
  status?: CustomerStatus;
}

export type CreateCustomerDto = Omit<Customer, '_id' | 'createdAt' | 'updatedAt'>;
export type UpdateCustomerDto = Partial<CreateCustomerDto>;
