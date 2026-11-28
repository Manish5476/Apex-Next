import type {
  ApiResponse,
  BulkDeletePayload,
  BulkDeleteResponse,
  HttpMethod,
  ListQueryParams,
  PaginatedResponse,
} from '@/types/api';

/**
 * Typed metadata descriptor for a single backend API endpoint.
 * Phantom `_types` carries request/response types for compile-time inference
 * without adding runtime overhead.
 */
export interface EndpointSpec<TRequest = void, TResponse = unknown> {
  readonly method: HttpMethod;
  readonly path: string;
  readonly moduleOwner: string;
  readonly requestType: string;
  readonly responseType: string;
  readonly _types?: {
    request: TRequest;
    response: TResponse;
  };
}

function defineEndpoint<TRequest = void, TResponse = unknown>(
  spec: Omit<EndpointSpec<TRequest, TResponse>, '_types'>
): EndpointSpec<TRequest, TResponse> {
  return spec;
}

function createCrudEndpoints<TEntity = Record<string, unknown>, TCreate = Partial<TEntity>, TUpdate = Partial<TEntity>>(
  moduleOwner: string,
  basePath: string,
  entityName: string
) {
  return {
    list: defineEndpoint<ListQueryParams | void, PaginatedResponse<TEntity>>({
      method: 'GET',
      path: basePath,
      moduleOwner,
      requestType: 'ListQueryParams',
      responseType: `PaginatedResponse<${entityName}>`,
    }),
    getById: defineEndpoint<{ id: string }, ApiResponse<TEntity>>({
      method: 'GET',
      path: `${basePath}/:id`,
      moduleOwner,
      requestType: '{ id: string }',
      responseType: `ApiResponse<${entityName}>`,
    }),
    create: defineEndpoint<TCreate, ApiResponse<TEntity>>({
      method: 'POST',
      path: basePath,
      moduleOwner,
      requestType: `Create${entityName}Dto`,
      responseType: `ApiResponse<${entityName}>`,
    }),
    update: defineEndpoint<TUpdate, ApiResponse<TEntity>>({
      method: 'PUT',
      path: `${basePath}/:id`,
      moduleOwner,
      requestType: `Update${entityName}Dto`,
      responseType: `ApiResponse<${entityName}>`,
    }),
    patch: defineEndpoint<Partial<TUpdate>, ApiResponse<TEntity>>({
      method: 'PATCH',
      path: `${basePath}/:id`,
      moduleOwner,
      requestType: `Partial<Update${entityName}Dto>`,
      responseType: `ApiResponse<${entityName}>`,
    }),
    delete: defineEndpoint<{ id: string }, ApiResponse<void>>({
      method: 'DELETE',
      path: `${basePath}/:id`,
      moduleOwner,
      requestType: '{ id: string }',
      responseType: 'ApiResponse<void>',
    }),
    bulkDelete: defineEndpoint<BulkDeletePayload, ApiResponse<BulkDeleteResponse>>({
      method: 'POST',
      path: `${basePath}/bulk-delete`,
      moduleOwner,
      requestType: 'BulkDeletePayload',
      responseType: 'ApiResponse<BulkDeleteResponse>',
    }),
  } as const;
}

/**
 * ONE central endpoint registry mapping every Apex Framework API.
 * Base URL `/api/v1` is applied automatically by `apiClient`.
 */
export const API_ENDPOINTS = {
  health: {
    check: defineEndpoint<void, { status: string; services: Record<string, string> }>({
      method: 'GET',
      path: '/health',
      moduleOwner: 'systemOps',
      requestType: 'void',
      responseType: 'HealthStatus',
    }),
  },

  auth: {
    login: defineEndpoint<{ email: string; password: string }, ApiResponse<{ token: string; refreshToken?: string; cacheKey?: string; user: unknown }>>({
      method: 'POST',
      path: '/auth/login',
      moduleOwner: 'auth',
      requestType: 'LoginDto',
      responseType: 'AuthSessionResponse',
    }),
    cacheKey: defineEndpoint<void, ApiResponse<{ cacheKey: string; sessionId: string; organizationId: string }>>({
      method: 'GET',
      path: '/auth/cache-key',
      moduleOwner: 'auth',
      requestType: 'void',
      responseType: 'ApiResponse<CacheKeyResponse>',
    }),
    register: defineEndpoint<Record<string, unknown>, ApiResponse<unknown>>({
      method: 'POST',
      path: '/auth/register',
      moduleOwner: 'auth',
      requestType: 'RegisterDto',
      responseType: 'AuthSessionResponse',
    }),
    refresh: defineEndpoint<{ refreshToken?: string }, ApiResponse<{ token: string; refreshToken?: string }>>({
      method: 'POST',
      path: '/auth/refresh-token',
      moduleOwner: 'auth',
      requestType: 'RefreshTokenDto',
      responseType: 'TokenPairResponse',
    }),
    forgotPassword: defineEndpoint<{ email: string }, ApiResponse<void>>({
      method: 'POST',
      path: '/auth/forgot-password',
      moduleOwner: 'auth',
      requestType: 'ForgotPasswordDto',
      responseType: 'ApiResponse<void>',
    }),
    resetPassword: defineEndpoint<{ password: string }, ApiResponse<void>>({
      method: 'PATCH',
      path: '/auth/reset-password/:token',
      moduleOwner: 'auth',
      requestType: 'ResetPasswordDto',
      responseType: 'ApiResponse<void>',
    }),
    logout: defineEndpoint<void, ApiResponse<void>>({
      method: 'POST',
      path: '/auth/logout',
      moduleOwner: 'auth',
      requestType: 'void',
      responseType: 'ApiResponse<void>',
    }),
    me: defineEndpoint<void, ApiResponse<unknown>>({
      method: 'GET',
      path: '/auth/me',
      moduleOwner: 'auth',
      requestType: 'void',
      responseType: 'ApiResponse<AuthUser>',
    }),
    updatePassword: defineEndpoint<{ currentPassword: string; newPassword: string }, ApiResponse<void>>({
      method: 'PATCH',
      path: '/auth/update-my-password',
      moduleOwner: 'auth',
      requestType: 'UpdatePasswordDto',
      responseType: 'ApiResponse<void>',
    }),
  },

  users: createCrudEndpoints('auth', '/users', 'User'),
  roles: createCrudEndpoints('auth', '/roles', 'Role'),
  sessions: createCrudEndpoints('auth', '/sessions', 'Session'),

  organizations: {
    ...createCrudEndpoints('organization', '/organizations', 'Organization'),
    myOrganization: defineEndpoint<void, ApiResponse<unknown>>({
      method: 'GET',
      path: '/organizations/my-organization',
      moduleOwner: 'organization',
      requestType: 'void',
      responseType: 'ApiResponse<Organization>',
    }),
    toggleStatus: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
      method: 'PATCH',
      path: '/organizations/:id/toggle-status',
      moduleOwner: 'organization',
      requestType: '{ id: string }',
      responseType: 'ApiResponse<Organization>',
    }),
    duplicate: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
      method: 'POST',
      path: '/organizations/:id/duplicate',
      moduleOwner: 'organization',
      requestType: '{ id: string }',
      responseType: 'ApiResponse<Organization>',
    }),
    export: defineEndpoint<ListQueryParams | void, ApiResponse<unknown[]>>({
      method: 'GET',
      path: '/organizations/export',
      moduleOwner: 'organization',
      requestType: 'ListQueryParams',
      responseType: 'ApiResponse<Organization[]>',
    }),
  },
  branches: createCrudEndpoints('organization', '/branches', 'Branch'),
  ownership: {
    transfer: defineEndpoint<{ newOwnerId: string }, ApiResponse<void>>({
      method: 'POST',
      path: '/ownership/transfer',
      moduleOwner: 'organization',
      requestType: 'TransferOwnershipDto',
      responseType: 'ApiResponse<void>',
    }),
  },

  hrms: {
    employees: {
      ...createCrudEndpoints('hrms', '/hrms/employees', 'Employee'),
      toggleStatus: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
        method: 'PATCH',
        path: '/hrms/employees/:id/toggle-status',
        moduleOwner: 'hrms',
        requestType: '{ id: string }',
        responseType: 'ApiResponse<Employee>',
      }),
      deactivate: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
        method: 'PATCH',
        path: '/hrms/employees/:id/deactivate',
        moduleOwner: 'hrms',
        requestType: '{ id: string }',
        responseType: 'ApiResponse<Employee>',
      }),
      duplicate: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
        method: 'POST',
        path: '/hrms/employees/:id/duplicate',
        moduleOwner: 'hrms',
        requestType: '{ id: string }',
        responseType: 'ApiResponse<Employee>',
      }),
      export: defineEndpoint<ListQueryParams | void, ApiResponse<unknown[]>>({
        method: 'GET',
        path: '/hrms/employees/export',
        moduleOwner: 'hrms',
        requestType: 'ListQueryParams',
        responseType: 'ApiResponse<Employee[]>',
      }),
    },
    attendance: createCrudEndpoints('hrms', '/hrms/attendance', 'AttendanceRecord'),
    leaves: createCrudEndpoints('hrms', '/hrms/leaves', 'LeaveRequest'),
    shifts: createCrudEndpoints('hrms', '/hrms/shifts', 'Shift'),
    payroll: createCrudEndpoints('hrms', '/hrms/payroll', 'PayrollRun'),
  },

  crm: {
    leads: createCrudEndpoints('crm', '/crm/leads', 'Lead'),
    opportunities: createCrudEndpoints('crm', '/crm/opportunities', 'Opportunity'),
    customers: createCrudEndpoints('crm', '/customers', 'Customer'),
    suppliers: createCrudEndpoints('crm', '/suppliers', 'Supplier'),
  },

  inventory: {
    products: createCrudEndpoints('inventory', '/products', 'Product'),
    stock: createCrudEndpoints('inventory', '/stock', 'StockEntry'),
    purchases: createCrudEndpoints('inventory', '/purchases', 'Purchase'),
    sales: createCrudEndpoints('inventory', '/sales', 'Sale'),
    salesReturns: createCrudEndpoints('inventory', '/sales-returns', 'SalesReturn'),
  },

  accounting: {
    invoices: createCrudEndpoints('accounting', '/invoices', 'Invoice'),
    invoicePdf: defineEndpoint<{ id: string }, Blob>({
      method: 'GET',
      path: '/invoices/pdf/:id',
      moduleOwner: 'accounting',
      requestType: '{ id: string }',
      responseType: 'Blob',
    }),
    payments: createCrudEndpoints('accounting', '/payments', 'Payment'),
    accounts: createCrudEndpoints('accounting', '/accounts', 'Account'),
    ledgers: createCrudEndpoints('accounting', '/ledgers', 'LedgerEntry'),
    emi: createCrudEndpoints('accounting', '/emi', 'EmiPlan'),
    statements: createCrudEndpoints('accounting', '/statements', 'Statement'),
    reconciliation: createCrudEndpoints('accounting', '/reconciliation', 'Reconciliation'),
    transactions: createCrudEndpoints('accounting', '/transactions', 'Transaction'),
    partyTransactions: createCrudEndpoints('accounting', '/partytransactions', 'PartyTransaction'),
  },

  storefront: {
    pages: createCrudEndpoints('storefront', '/admin/storefront/pages', 'StorefrontPage'),
    smartRules: createCrudEndpoints('storefront', '/admin/storefront/smart-rules', 'SmartRule'),
    forms: createCrudEndpoints('storefront', '/admin/storefront/forms', 'StorefrontForm'),
    publicStore: defineEndpoint<{ slug: string }, ApiResponse<unknown>>({
      method: 'GET',
      path: '/store/:slug',
      moduleOwner: 'storefront',
      requestType: '{ slug: string }',
      responseType: 'ApiResponse<PublicStorePage>',
    }),
    deliveryAgent: createCrudEndpoints('storefront', '/delivery-agent', 'DeliveryTask'),
    platformDelivery: createCrudEndpoints('storefront', '/platform-delivery', 'PlatformDelivery'),
  },

  notifications: createCrudEndpoints('notification', '/notifications', 'Notification'),
  announcements: createCrudEndpoints('notification', '/announcements', 'Announcement'),
  webhooks: createCrudEndpoints('webhook', '/webhooks', 'WebhookSubscription'),

  master: {
    items: createCrudEndpoints('master', '/master', 'MasterItem'),
    syncState: defineEndpoint<void, ApiResponse<Record<string, { version: number }>>>({
      method: 'GET',
      path: '/master/sync-state',
      moduleOwner: 'master',
      requestType: 'void',
      responseType: 'ApiResponse<Record<string, { version: number }>>',
    }),
    invalidate: defineEndpoint<{ organizationId?: string | 'all'; categories?: string[] }, ApiResponse<unknown>>({
      method: 'POST',
      path: '/master/invalidate',
      moduleOwner: 'master',
      requestType: 'InvalidateMasterDto',
      responseType: 'ApiResponse<unknown>',
    }),
    lock: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
      method: 'POST',
      path: '/master/:id/lock',
      moduleOwner: 'master',
      requestType: '{ id: string }',
      responseType: 'ApiResponse<{ master: MasterItem }>',
    }),
    unlock: defineEndpoint<{ id: string }, ApiResponse<unknown>>({
      method: 'POST',
      path: '/master/:id/unlock',
      moduleOwner: 'master',
      requestType: '{ id: string }',
      responseType: 'ApiResponse<{ master: MasterItem }>',
    }),
    lists: createCrudEndpoints('master', '/master-list', 'MasterList'),
    types: createCrudEndpoints('master', '/master-types', 'MasterType'),
    dropdowns: {
      organizations: defineEndpoint<{ search?: string }, ApiResponse<unknown[]>>({
        method: 'GET',
        path: '/dropdowns/organizations',
        moduleOwner: 'master',
        requestType: '{ search?: string }',
        responseType: 'ApiResponse<DropdownOption[]>',
      }),
      employees: defineEndpoint<{ search?: string; status?: string; departmentId?: string }, ApiResponse<unknown[]>>({
        method: 'GET',
        path: '/dropdowns/employees',
        moduleOwner: 'master',
        requestType: '{ search?: string; status?: string; departmentId?: string }',
        responseType: 'ApiResponse<DropdownOption[]>',
      }),
      departments: defineEndpoint<{ search?: string }, ApiResponse<unknown[]>>({
        method: 'GET',
        path: '/dropdowns/departments',
        moduleOwner: 'master',
        requestType: '{ search?: string }',
        responseType: 'ApiResponse<DropdownOption[]>',
      }),
      designations: defineEndpoint<{ search?: string }, ApiResponse<unknown[]>>({
        method: 'GET',
        path: '/dropdowns/designations',
        moduleOwner: 'master',
        requestType: '{ search?: string }',
        responseType: 'ApiResponse<DropdownOption[]>',
      }),
      shifts: defineEndpoint<{ search?: string }, ApiResponse<unknown[]>>({
        method: 'GET',
        path: '/dropdowns/shifts',
        moduleOwner: 'master',
        requestType: '{ search?: string }',
        responseType: 'ApiResponse<DropdownOption[]>',
      }),
    },
  },

  collaboration: {
    notes: createCrudEndpoints('collaboration', '/notes', 'Note'),
    tasks: createCrudEndpoints('collaboration', '/tasks', 'Task'),
    meetings: createCrudEndpoints('collaboration', '/meetings', 'Meeting'),
  },

  fieldService: {
    workAssignments: createCrudEndpoints('fieldService', '/field-service/work-assignments', 'WorkAssignment'),
  },

  mediaAssets: createCrudEndpoints('mediaAssets', '/assets', 'MediaAsset'),
  logistics: createCrudEndpoints('logistics', '/logistics', 'Shipment'),

  analytics: {
    overview: defineEndpoint<ListQueryParams | void, ApiResponse<unknown>>({
      method: 'GET',
      path: '/analytics',
      moduleOwner: 'analytics',
      requestType: 'ListQueryParams',
      responseType: 'ApiResponse<AnalyticsSummary>',
    }),
    charts: defineEndpoint<ListQueryParams | void, ApiResponse<unknown>>({
      method: 'GET',
      path: '/charts',
      moduleOwner: 'analytics',
      requestType: 'ListQueryParams',
      responseType: 'ApiResponse<ChartSeries>',
    }),
    customerAnalytics: defineEndpoint<ListQueryParams | void, ApiResponse<unknown>>({
      method: 'GET',
      path: '/customer-analytics',
      moduleOwner: 'analytics',
      requestType: 'ListQueryParams',
      responseType: 'ApiResponse<CustomerAnalytics>',
    }),
    feed: defineEndpoint<ListQueryParams | void, PaginatedResponse<unknown>>({
      method: 'GET',
      path: '/feed',
      moduleOwner: 'analytics',
      requestType: 'ListQueryParams',
      responseType: 'PaginatedResponse<ActivityFeedItem>',
    }),
  },

  aiAgent: {
    prompt: defineEndpoint<{ prompt: string; context?: Record<string, unknown> }, ApiResponse<unknown>>({
      method: 'POST',
      path: '/ai',
      moduleOwner: 'aiAgent',
      requestType: 'AiPromptDto',
      responseType: 'ApiResponse<AiResponse>',
    }),
  },

  chat: createCrudEndpoints('chat', '/chat', 'ChatMessage'),

  search: {
    global: defineEndpoint<{ q: string }, ApiResponse<unknown[]>>({
      method: 'GET',
      path: '/search',
      moduleOwner: 'search',
      requestType: '{ q: string }',
      responseType: 'ApiResponse<SearchResult[]>',
    }),
  },

  systemOps: {
    dashboard: defineEndpoint<void, ApiResponse<unknown>>({
      method: 'GET',
      path: '/dashboard',
      moduleOwner: 'systemOps',
      requestType: 'void',
      responseType: 'ApiResponse<DashboardSummary>',
    }),
    logs: createCrudEndpoints('systemOps', '/logs', 'SystemLog'),
    cron: createCrudEndpoints('systemOps', '/cron', 'CronJob'),
  },

  adminPlatform: {
    tenants: createCrudEndpoints('adminPlatform', '/admin/platform', 'Tenant'),
  },
} as const;
