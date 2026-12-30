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

export type ProductInput = Omit<Product, 'id'>;

export interface ProductUpdate extends ProductInput {
  active: boolean;
  version: number;
}

export interface CatalogProduct extends ProductUpdate {
  id: number;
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
  /** Falta mientras la solicitud no esté verificada. */
  clientId?: number;
  verified: boolean;
  productName: string;
  /** Tasa y límites con los que se registró. */
  annualRate: number;
  minAmount: number;
  minTerm: number;
  maxTerm: number;
  assignedTo?: string | null;
  assignedAt?: string | null;
  assignedToMe: boolean;
  status: ApplicationStatus;
  version: number;
  createdAt: string;
  decisionNote?: string | null;
  decidedBy?: string | null;
  decidedAt?: string | null;
  loanId?: number | null;
  approvedAmount?: number | null;
  approvedTerm?: number | null;
}

/** Datos que la persona declaró en el portal. */
export interface Applicant extends ClientInput {
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  /** Cliente activo con el mismo documento. Es solo una sugerencia. */
  matchingClientId?: number;
}

export type InboxAssignment = 'ALL' | 'UNASSIGNED' | 'ASSIGNED' | 'MINE';
export type InboxSort = 'CREATED' | 'ID' | 'CLIENT' | 'PRODUCT' | 'AMOUNT' | 'ASSIGNEE';

export interface InboxItem extends Application {
  clientName: string;
}

export interface InboxPage {
  items: InboxItem[];
  page: number;
  size: number;
  total: number;
  counts: { all: number; unassigned: number; assigned: number; mine: number };
  products: { id: number; name: string }[];
}

export interface Assignment {
  assignedFrom?: string | null;
  assignedTo: string;
  assignedBy: string;
  assignedAt: string;
  /** Falta si la tomó la propia persona. */
  reason?: string | null;
}

export interface Reassignment {
  assigneeId: number;
  reason: string;
  version: number;
}

export interface StaffMember {
  id: number;
  displayName: string;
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
  /** Interés que dejó de cobrarse al liquidar. */
  interestWaived: number;
  totalDue: number;
  pendingAmount: number;
  status: InstallmentStatus;
}

export interface LoanSummary {
  id: number;
  clientId: number;
  principal: number;
  /** Capital abonado sin revertir. */
  principalPrepaid: number;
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
  'principalDue' | 'interestDue' | 'totalDue' | 'principalPaid' | 'interestPaid' | 'interestWaived' | 'pendingAmount'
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

/** Importe único para liquidar hoy. */
export interface SettlementQuote {
  amount: number;
  date: string;
  allocations: Allocation[];
  allocationTotals: AllocationTotals;
  interestWaived: number;
}

export interface ScheduleSituation {
  principalBalance: number;
  remainingInstallments: number;
  lastDueDate: string;
  pendingInterest: number;
}

/** Efecto de un abono a capital, sin registrarlo. */
export interface PrepaymentPreview {
  amount: number;
  before: ScheduleSituation;
  after: ScheduleSituation;
  interestSaved: number;
}

/** Pago normal, liquidación o abono a capital. */
export type PaymentKind = 'REGULAR' | 'SETTLEMENT' | 'PRINCIPAL';

export interface Reversal {
  id: number;
  reversedAt: string;
  reversedBy: string;
  reason: string;
  principalBalanceAfter: number;
}

export interface Payment {
  /** Número de recibo. */
  id: number;
  loanId: number;
  kind: PaymentKind;
  /** Solo en una liquidación. */
  interestWaived?: number;
  reversal?: Reversal;
  amount: number;
  paidAt: string;
  receivedBy: string;
  allocations: Allocation[];
  allocationTotals: AllocationTotals;
  principalBalanceAfter: number;
}
