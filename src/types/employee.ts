import type { BaseEntity } from './common';

export type EmployeeGender = 'male' | 'female' | 'other';
export type EmployeeWorkMode = 'on_site' | 'remote' | 'hybrid';
export type EmployeeEmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern';
export type EmployeeStatus =
  | 'active'
  | 'probation'
  | 'notice_period'
  | 'resigned'
  | 'terminated';

/**
 * Matches `EmployeeResponseDto` from `apex-framework` 1:1.
 */
export interface Employee extends BaseEntity {
  id: string;
  organizationId: string;
  employeeCode: string;
  userId?: string;
  fullName: string;
  personal: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: EmployeeGender;
  };
  employment: {
    departmentId?: string;
    designationId?: string;
    reportingManagerId?: string;
    joiningDate: string;
    workMode: EmployeeWorkMode;
    employmentType: EmployeeEmploymentType;
    status: EmployeeStatus;
  };
  attendanceConfig?: {
    shiftId?: string;
    allowWebPunch?: boolean;
    biometricId?: string;
  };
}

/** Matches `createEmployeeSchema` from `apex-framework`. */
export interface CreateEmployeeDto {
  employeeCode: string;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: EmployeeGender;
  departmentId?: string;
  designationId?: string;
  reportingManagerId?: string;
  joiningDate?: string;
  workMode?: EmployeeWorkMode;
  employmentType?: EmployeeEmploymentType;
  shiftId?: string;
  allowWebPunch?: boolean;
  biometricId?: string;
}

/** Matches `updateEmployeeSchema` from `apex-framework`. */
export type UpdateEmployeeDto = Partial<Omit<CreateEmployeeDto, 'employeeCode'>> & {
  status?: EmployeeStatus;
  exitDate?: string;
};
