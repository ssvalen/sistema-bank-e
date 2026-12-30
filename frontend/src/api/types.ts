export type Role = 'OFFICER' | 'CASHIER' | 'SUPERVISOR';
export type ApplicationStatus = 'IN_PROCESS' | 'APPROVED' | 'REJECTED';
export type DocumentType = 'DPI' | 'PASSPORT';
export type LoanStatus = 'ACTIVE' | 'PAID_OFF';
export type PaymentCondition = 'CURRENT' | 'OVERDUE';
export type InstallmentStatus = 'PENDING' | 'PARTIAL' | 'PAID';

export interface FieldError {
  field?: string;
  message?: string;
}

export interface Me {
  displayName: string;
  roles: Role[];
}

export interface Product {
  id: number;
  name: string;
  annualRate: number;
  minAmount: number;
  maxAmount: number;
  minTerm: number;
  maxTerm: number;
}

export interface ClientInput {
  documentType: DocumentType;
  documentNumber: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  address: string;
  email: string;
  phone: string;
  nit?: string | null;
}

export interface ClientUpdate extends ClientInput {
  version: number;
}

export interface Client extends ClientUpdate {
  id: number;
}

export interface ClientPage {
  items: Client[];
  page: number;
  size: number;
  total: number;
}

export interface DeletionPreview {
  applicationCount: number;
  loanCount: number;
  outcome: 'PHYSICAL' | 'LOGICAL' | 'BLOCKED';
}

export interface ApplicationInput {
  productId: number;
  requestedAmount: number;
  requestedTerm: number;
  purpose: string;
  monthlyIncome: number;
  occupation: string;
  notes?: string | null;
}

export interface Application extends ApplicationInput {
  id: number;
  clientId: number;
  status: ApplicationStatus;
  version: number;
  createdAt: string;
  decisionNote?: string | null;
  decidedBy?: string | null;
  decidedAt?: string | null;
  loanId?: number | null;
}

export interface Approval {
  approvedAmount: number;
  approvedTerm: number;
  comment?: string;
  version: number;
}

export interface Rejection {
  reason: string;
  version: number;
}

export interface Installment {
  number: number;
  dueDate: string;
  principalDue: number;
  interestDue: number;
  principalPaid: number;
  interestPaid: number;
  totalDue: number;
  pendingAmount: number;
  status: InstallmentStatus;
}

export interface LoanSummary {
  id: number;
  clientId: number;
  principal: number;
  annualRate: number;
  termMonths: number;
  installmentAmount: number;
  disbursementDate: string;
  status: LoanStatus;
  paymentCondition?: PaymentCondition | null;
  principalBalance: number;
  overdueAmount: number;
  dueToday: number;
  totalScheduledPending: number;
  maxPayable: number;
  nextInstallment?: Installment | null;
}

/** Sumas del cronograma completo, calculadas por el servidor. */
export type ScheduleTotals = Pick<
  Installment,
  'principalDue' | 'interestDue' | 'totalDue' | 'principalPaid' | 'interestPaid' | 'pendingAmount'
>;

export interface LoanDetail extends LoanSummary {
  schedule: Installment[];
  scheduleTotals: ScheduleTotals;
}

export interface Allocation {
  installmentNumber: number;
  interest: number;
  principal: number;
}

/** Sumas de la distribución de un pago, calculadas por el servidor. */
export type AllocationTotals = Pick<Allocation, 'interest' | 'principal'>;

export interface PaymentPreview {
  amount: number;
  maxPayable: number;
  allocations: Allocation[];
  allocationTotals: AllocationTotals;
  principalBalanceAfter: number;
}

export interface Payment {
  id: number;
  loanId: number;
  amount: number;
  paidAt: string;
  receivedBy: string;
  allocations: Allocation[];
  allocationTotals: AllocationTotals;
  principalBalanceAfter: number;
}
