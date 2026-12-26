import { record, records, text, textFields } from '../../shared/data/read';

export interface EmailContractParty {
  roleTitle: string;
  orgName?: string;
  representative: string;
  position?: string;
  dob?: string;
  idNumber?: string;
  phone?: string;
  address?: string;
  bankAccount?: string;
  bankName?: string;
}

export interface EmailContractDocument {
  fileName?: string;
  nationalHeader: string;
  nationalMotto: string;
  documentNumber: string;
  dateLocation?: string;
  documentTitle: string;
  legalBases: string[];
  partyA: EmailContractParty;
  partyB?: EmailContractParty;
  contractValue?: string;
  paymentTerms?: string;
  stampLabel?: string;
}

export interface EmailMessage {
  id: string;
  subject: string;
  sender: string;
  time: string;
  snippet: string;
  suspectName: string;
  clueRefId: string;
  attachmentDocument?: EmailContractDocument;
}

function readParty(value: unknown): EmailContractParty | undefined {
  const raw = record(value);
  const representative = text(raw.representative);
  const roleTitle = text(raw.roleTitle);
  if (!representative && !roleTitle) return undefined;
  return {
    roleTitle: roleTitle || 'BÊN A',
    orgName: text(raw.orgName) || undefined,
    representative,
    position: text(raw.position) || undefined,
    dob: text(raw.dob) || undefined,
    idNumber: text(raw.idNumber) || undefined,
    phone: text(raw.phone) || undefined,
    address: text(raw.address) || undefined,
    bankAccount: text(raw.bankAccount) || undefined,
    bankName: text(raw.bankName) || undefined,
  };
}

function readAttachmentDocument(value: unknown): EmailContractDocument | undefined {
  const raw = record(value);
  const documentTitle = text(raw.documentTitle);
  const partyA = readParty(raw.partyA);
  if (!documentTitle || !partyA) return undefined;
  const legalBases = Array.isArray(raw.legalBases)
    ? raw.legalBases.map((item) => text(item)).filter(Boolean)
    : [];
  return {
    fileName: text(raw.fileName) || undefined,
    nationalHeader: text(raw.nationalHeader) || 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    nationalMotto: text(raw.nationalMotto) || 'Độc lập - Tự do - Hạnh phúc',
    documentNumber: text(raw.documentNumber),
    dateLocation: text(raw.dateLocation) || undefined,
    documentTitle,
    legalBases,
    partyA,
    partyB: readParty(raw.partyB),
    contractValue: text(raw.contractValue) || undefined,
    paymentTerms: text(raw.paymentTerms) || undefined,
    stampLabel: text(raw.stampLabel) || undefined,
  };
}

export function readAppData(value: unknown): { emails: EmailMessage[] } {
  const data = record(value);
  return {
    emails: records(data.emails).map((row) => ({
      ...textFields(row, ['id', 'subject', 'sender', 'time', 'snippet', 'suspectName', 'clueRefId'] as const),
      attachmentDocument: readAttachmentDocument(row.attachmentDocument),
    })),
  };
}
