export type ID = string;

export type Nullable<T> = T | null;

export type SortDirection = 'asc' | 'desc';

export interface SelectOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export interface BaseEntity {
  _id: ID;
  createdAt?: string;
  updatedAt?: string;
}
