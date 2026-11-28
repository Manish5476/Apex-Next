import type { BaseEntity } from './common';

export interface OrganizationAddress {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface OrganizationSettings {
  currency?: string;
  timezone?: string;
  financialYearStart?: string;
}

export interface Organization extends BaseEntity {
  id?: string;
  name: string;
  slug: string;
  uniqueShopId: string;
  primaryEmail?: string;
  primaryPhone?: string;
  secondaryEmail?: string;
  secondaryPhone?: string;
  gstNumber?: string;
  logo?: string;
  address?: OrganizationAddress;
  settings?: OrganizationSettings;
  branches?: string[];
  whatsappWallet?: { credits?: number };
  isActive: boolean;
}

export interface CreateOrganizationDto {
  organizationName: string;
  slug?: string;
  uniqueShopId?: string;
  primaryEmail?: string;
  primaryPhone?: string;
  gstNumber?: string;
  mainBranchName?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
}

export interface UpdateOrganizationDto {
  name?: string;
  primaryEmail?: string;
  primaryPhone?: string;
  gstNumber?: string;
  uniqueShopId?: string;
  address?: OrganizationAddress;
  settings?: OrganizationSettings;
}
