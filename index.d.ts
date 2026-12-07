/** Every amount is an integer in paise (₹1 = 100). */
export type Paise = number;
/** Two-digit GST state code, the first two digits of a GSTIN, e.g. '27' (Maharashtra). */
export type StateCode = string;
export type Currency = 'INR' | 'USD' | 'GBP' | 'EUR' | 'AED' | 'SGD' | 'CAD' | 'AUD';

export interface TaxSplit {
  taxable: Paise;
  cgst: Paise;
  sgst: Paise;
  igst: Paise;
  /** GST rate in percent. */
  rate: number;
  total: Paise;
}

/** Split a GST-inclusive amount. clientState null = client outside India (IGST). rate 0 = exempt, unregistered or LUT export. */
export function splitTax(amount: Paise, rate: number, supplierState: StateCode, clientState: StateCode | null): TaxSplit;
/** Add GST on top of a pre-tax amount. */
export function addTax(taxable: Paise, rate: number, supplierState: StateCode, clientState: StateCode | null): TaxSplit;
/** Format and check digit only; does not ask the GST portal. */
export function validateGstin(gstin: unknown): boolean;
/** '2026-27' for a timestamp, in India time. Defaults to now. */
export function financialYear(ms?: number): string;
/** 'INV/2026-27/0007'. Throws RangeError past the 16-character GST limit. */
export function invoiceNumber(prefix: string, fy: string, seq: number): string;
export function formatMoney(minor: number, currency?: Currency): string;
/** Lakh/crore for INR, million/billion for the rest. */
export function amountInWords(minor: number, currency?: Currency): string;
export const CURRENCIES: Record<Currency, [one: string, many: string, hundredth: string, hundredths: string]>;
export const GST_STATES: Readonly<Record<StateCode, string>>;

export interface UpiLinkOptions {
  /** UPI ID, e.g. 'shop@okhdfc'. */
  vpa: string;
  name?: string;
  amount?: Paise;
  note?: string;
  ref?: string;
}
export function upiLink(options: UpiLinkOptions): string;
export function qrSvg(text: string, options?: { px?: number; label?: string }): string;
/** Rows of modules, true = dark. */
export function qrMatrix(text: string): boolean[][];

export interface EInvoiceParty {
  /** 'URP' for a buyer outside India (exports default to it). */
  gstin?: string;
  legalName: string;
  tradeName?: string;
  address1: string;
  address2?: string;
  city: string;
  /** Six digits. Exports default to 999999. */
  pin?: number;
  /** Exports default to '96'. */
  state?: StateCode;
}
export interface EInvoiceBuyer extends EInvoiceParty {
  /** Defaults to the buyer's state, or '96' for exports. */
  placeOfSupply?: StateCode;
}
export interface EInvoiceItem {
  description?: string;
  /** HSN for goods or SAC for services: 4, 6 or 8 digits. */
  hsn: string;
  service?: boolean;
  /** Required for goods. */
  qty?: number;
  /** Unit quantity code, e.g. 'NOS', 'KGS'. Required for goods. */
  unit?: string;
  unitPrice: Paise;
  discount?: Paise;
  /** GST rate in percent. */
  rate: number;
}
export interface EInvoiceInput {
  /** Defaults to 'INV'. */
  type?: 'INV' | 'CRN' | 'DBN';
  /** Defaults to 'B2B'. */
  supplyType?: 'B2B' | 'SEZWP' | 'SEZWOP' | 'EXPWP' | 'EXPWOP';
  reverseCharge?: boolean;
  /** 1-16 characters: letters, digits, / and -, not starting with 0, / or -. */
  number: string;
  /** Timestamp or Date; written as DD/MM/YYYY in India time. */
  date: number | Date;
  seller: EInvoiceParty & { gstin: string; pin: number; state: StateCode };
  buyer: EInvoiceBuyer;
  items: EInvoiceItem[];
}

/** The IRP's schema 1.1 JSON. Amounts are in rupees. */
export interface EInvoiceJson {
  Version: '1.1';
  TranDtls: { TaxSch: 'GST'; SupTyp: string; RegRev: 'Y' | 'N' };
  DocDtls: { Typ: 'INV' | 'CRN' | 'DBN'; No: string; Dt: string };
  SellerDtls: { Gstin: string; LglNm: string; TrdNm?: string; Addr1: string; Addr2?: string; Loc: string; Pin: number; Stcd: string };
  BuyerDtls: EInvoiceJson['SellerDtls'] & { Pos: string };
  ItemList: Array<{
    SlNo: string; PrdDesc?: string; IsServc: 'Y' | 'N'; HsnCd: string; Qty?: number; Unit?: string;
    UnitPrice: number; TotAmt: number; Discount?: number; AssAmt: number; GstRt: number;
    IgstAmt: number; CgstAmt: number; SgstAmt: number; TotItemVal: number;
  }>;
  ValDtls: { AssVal: number; CgstVal: number; SgstVal: number; IgstVal: number; TotInvVal: number };
}

/** Build and check an e-invoice for the IRP. Throws TypeError naming the first field the IRP would reject. */
export function eInvoice(input: EInvoiceInput): EInvoiceJson;
