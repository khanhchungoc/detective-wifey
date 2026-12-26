import { useState } from 'react';
import { useMotionState } from '../../shared/motion/useMotionState';
import { readAppData } from './data';
import { VirtualAppProps, AppDefinition } from '../../shared/contracts/app-contracts';
import { getAppBrand } from '../../shared/branding';

const BRAND = getAppBrand('email');
import { IoChevronBack, IoDocumentTextOutline, IoMailOutline, IoStar } from 'react-icons/io5';
import { IoMail } from 'react-icons/io5';
import { SlideStackView } from '../../shared/ui/SlideStackView';
import { StoryEvidenceTarget } from '../../features/investigation';
import { UniversalEvidenceModal, UniversalEvidenceItem } from '../../features/investigation';
import type { EmailContractDocument, EmailContractParty } from './data';
import emailIcon from './assets/email-icon.svg';

const ContractPartyBlock: React.FC<{ party: EmailContractParty }> = ({ party }) => (
  <div className="rounded-lg bg-slate-50/90 border border-slate-200 p-3 space-y-1">
    <p className="text-ios-caption-1 font-bold uppercase tracking-wide text-slate-900">
      {party.roleTitle}
    </p>
    {party.orgName && (
      <p className="text-ios-caption-1 text-slate-700">
        <span className="font-semibold text-slate-900">Đơn vị:</span> {party.orgName}
      </p>
    )}
    <p className="text-ios-caption-1 text-slate-800">
      <span className="font-semibold text-slate-900">Đại diện:</span> {party.representative}
      {party.position ? ` (${party.position})` : ''}
    </p>
    {party.dob && (
      <p className="text-ios-caption-1 text-slate-800">
        <span className="font-semibold text-slate-900">Ngày sinh:</span> {party.dob}
      </p>
    )}
    {party.idNumber && (
      <p className="text-ios-caption-1 text-slate-800">
        <span className="font-semibold text-slate-900">Số CCCD:</span> {party.idNumber}
      </p>
    )}
    {party.phone && (
      <p className="text-ios-caption-1 text-slate-800">
        <span className="font-semibold text-slate-900">Số điện thoại:</span> {party.phone}
      </p>
    )}
    {party.address && (
      <p className="text-ios-caption-1 text-slate-800">
        <span className="font-semibold text-slate-900">Địa chỉ cư trú:</span> {party.address}
      </p>
    )}
    {party.bankAccount && (
      <p className="text-ios-caption-1 text-slate-800">
        <span className="font-semibold text-slate-900">Số tài khoản:</span>{' '}
        <span className="font-semibold tabular-nums text-slate-950">{party.bankAccount}</span>
        {party.bankName ? ` (${party.bankName})` : ''}
      </p>
    )}
  </div>
);

const OfficialContractView: React.FC<{ doc: EmailContractDocument }> = ({ doc }) => (
  <section
    data-email-contract="true"
    className="mt-3 rounded-xl border border-slate-300 bg-[#FFFEFA] shadow-sm overflow-hidden"
  >
    {doc.fileName && (
      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2 text-ios-caption-1 font-semibold text-slate-700">
        <IoDocumentTextOutline className="w-4 h-4 text-[#EA4335] shrink-0" />
        <span className="truncate">{doc.fileName}</span>
      </div>
    )}

    <div className="p-4 space-y-3 text-[#1F2937]">
      {/* Quốc hiệu - Tiêu ngữ chuẩn thể thức văn bản hành chính Việt Nam */}
      <div className="text-center space-y-0.5">
        <p className="text-ios-caption-1 font-bold uppercase tracking-wide text-slate-900">
          {doc.nationalHeader}
        </p>
        <p className="text-ios-caption-1 font-semibold text-slate-800">
          {doc.nationalMotto}
        </p>
        <div className="mx-auto w-28 border-b border-slate-800 pt-0.5" />
      </div>

      {/* Số văn bản & địa danh ngày tháng */}
      <div className="flex flex-wrap items-center justify-between gap-1 text-ios-caption-2 text-slate-600 pt-1">
        <span className="font-semibold text-slate-800">Số: {doc.documentNumber}</span>
        {doc.dateLocation && <span className="italic">{doc.dateLocation}</span>}
      </div>

      {/* Tên hợp đồng */}
      <div className="text-center pt-1">
        <h4 className="text-ios-subheadline font-bold uppercase tracking-tight text-slate-950">
          {doc.documentTitle}
        </h4>
      </div>

      {/* Căn cứ pháp lý */}
      {doc.legalBases.length > 0 && (
        <ul className="space-y-1 text-ios-caption-2 italic text-slate-600 border-l-2 border-slate-300 pl-2.5">
          {doc.legalBases.map((basis, idx) => (
            <li key={idx}>- {basis}</li>
          ))}
        </ul>
      )}

      {/* Các bên tham gia */}
      <div className="space-y-2.5 pt-1">
        <ContractPartyBlock party={doc.partyA} />
        {doc.partyB && <ContractPartyBlock party={doc.partyB} />}
      </div>

      {/* Điều khoản giá trị hợp đồng */}
      {(doc.contractValue || doc.paymentTerms) && (
        <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 p-3 space-y-1 text-ios-caption-1 text-slate-800">
          <p className="font-bold text-slate-900 uppercase">ĐIỀU 1. GIÁ TRỊ HỢP ĐỒNG & THANH TOÁN</p>
          {doc.contractValue && (
            <p>
              <span className="font-semibold">Phí dịch vụ:</span> {doc.contractValue}
            </p>
          )}
          {doc.paymentTerms && <p>{doc.paymentTerms}</p>}
        </div>
      )}

      {/* Khu vực chữ ký / dấu mộc */}
      {doc.stampLabel && (
        <div className="pt-2 flex items-end justify-between text-ios-caption-2 text-slate-600">
          <div className="text-center">
            <p className="font-bold text-slate-800 uppercase">ĐẠI DIỆN BÊN A</p>
            <div className="mt-1.5 inline-block px-2.5 py-1 rounded border-2 border-rose-600/70 text-rose-700 font-bold uppercase tracking-wider -rotate-3">
              {doc.stampLabel}
            </div>
            <p className="mt-1 font-semibold text-slate-900">{doc.partyA.representative}</p>
          </div>
          {doc.partyB && (
            <div className="text-center">
              <p className="font-bold text-slate-800 uppercase">ĐẠI DIỆN BÊN B</p>
              <p className="mt-6 font-semibold text-slate-900">{doc.partyB.representative}</p>
            </div>
          )}
        </div>
      )}
    </div>
  </section>
);

export const EmailApp: React.FC<VirtualAppProps> = ({
  caseData,
  onTagSuspect,
}) => {
  const emailData = readAppData(caseData.appsData?.email || {});
  const emails = emailData.emails || [];
  const [selectedMail, setSelectedMail] = useState<(typeof emails)[number] | null>(null);
  const [evidenceItem, setEvidenceItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');

  const inboxLayer = (
    <div className="flex flex-col h-full w-full bg-[#FFFFFF] min-h-0 relative overflow-hidden">
      <header className="flex items-center justify-between px-3 h-14 bg-[#EA4335] text-white shadow-md shrink-0">
        <div className="w-11" />
        <div className="flex items-center gap-2">
          <IoMailOutline className="w-5 h-5 text-white" />
          <h1 className="text-ios-headline font-bold tracking-tight">{BRAND.brandName}</h1>
        </div>
        <div className="w-11" />
      </header>

      <main className="flex-1 overflow-y-auto p-3 space-y-2 pb-24">
        <div className="flex items-center justify-between px-1 text-ios-caption-1 font-semibold text-[#52525B]">
          <span>HỘP THƯ ĐẾN</span>
        </div>

        {emails.length === 0 ? (
          <div className="p-8 text-center text-ios-subheadline text-[#52525B]">
            Hộp thư đến trống.
          </div>
        ) : (
          emails.map((mail) => (
            <StoryEvidenceTarget
              key={mail.id}
              item={{
                title: mail.subject,
                profileName: mail.sender,
                subtitle: mail.time,
                snippet: mail.snippet,
                suspectToTag: mail.suspectName || mail.subject || 'Email chứng cứ',
                source: {
                  caseId: caseData.caseId,
                  recordId: mail.id,
                  clueRefId: mail.clueRefId || undefined,
                  title: mail.subject,
                  subtitle: mail.sender,
                  snippet: mail.snippet,
                  rawTimestamp: mail.time || undefined,
                },
              }}
              onTriggerEvidence={setEvidenceItem}
            >
              <div
                onClick={() => setSelectedMail(mail)}
                className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 hover:bg-slate-100 cursor-pointer transition-all space-y-1.5 min-h-[72px]"
              >
                <div className="flex justify-between items-center text-ios-subheadline">
                  <span className="font-bold text-[#202124]">{mail.sender}</span>
                  <IoStar className="w-4 h-4 text-amber-400" />
                </div>
                <h4 className="font-semibold text-ios-footnote text-[#1A73E8]">{mail.subject}</h4>
                <p className="text-ios-caption-1 text-[#52525B] line-clamp-2">{mail.snippet}</p>
                {mail.attachmentDocument?.fileName && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 border border-red-200/80 text-ios-caption-2 font-semibold text-[#C5221F]">
                    <IoDocumentTextOutline className="w-3.5 h-3.5 shrink-0" />
                    <span>{mail.attachmentDocument.fileName}</span>
                  </div>
                )}
              </div>
            </StoryEvidenceTarget>
          ))
        )}
      </main>
    </div>
  );

  return (
    <div className="relative flex flex-col h-full w-full bg-[#FFFFFF] text-[#202124] select-none font-sans overflow-hidden">
      <SlideStackView
        base={inboxLayer}
        detailKey={selectedMail?.id ?? null}
        onDismissDetail={() => setSelectedMail(null)}
        swipeEnabled={!evidenceItem}
        renderDetail={(requestClose) =>
          selectedMail ? (
            <div className="flex flex-col h-full w-full bg-[#FFFFFF] overflow-hidden">
              <header className="flex items-center justify-between px-3 h-14 bg-[#EA4335] text-white shadow-md shrink-0">
                <button
                  type="button"
                  onClick={requestClose}
                  className="flex items-center gap-1 min-w-[44px] min-h-[44px] px-2 text-ios-subheadline font-semibold rounded-lg hover:bg-white/10 active:scale-95 transition-all"
                  aria-label="Quay lại hộp thư"
                >
                  <IoChevronBack className="w-5 h-5" />
                  <span>Hộp thư</span>
                </button>
                <div className="flex items-center gap-2">
                  <IoMailOutline className="w-5 h-5 text-white" />
                  <h1 className="text-ios-headline font-bold tracking-tight">{BRAND.brandName}</h1>
                </div>
                <div className="w-11" />
              </header>

              <main className="flex-1 overflow-y-auto p-3 space-y-2 pb-24">
                <StoryEvidenceTarget
                  item={{
                    title: selectedMail.subject,
                    profileName: selectedMail.sender,
                    subtitle: selectedMail.time,
                    snippet: selectedMail.snippet,
                    suspectToTag: selectedMail.suspectName || selectedMail.subject || 'Email chứng cứ',
                    source: {
                      caseId: caseData.caseId,
                      recordId: selectedMail.id,
                      clueRefId: selectedMail.clueRefId || undefined,
                      title: selectedMail.subject,
                      subtitle: selectedMail.sender,
                      snippet: selectedMail.snippet,
                      rawTimestamp: selectedMail.time || undefined,
                    },
                  }}
              onTriggerEvidence={setEvidenceItem}
            >
              <div className="p-4 bg-white rounded-xl shadow-sm border border-slate-200 space-y-3 cursor-pointer hover:bg-slate-50 transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-ios-subheadline text-[#202124]">{selectedMail.subject}</h3>
                    <p className="text-ios-caption-1 text-[#52525B] mt-0.5">{selectedMail.sender}</p>
                  </div>
                  <span className="text-ios-caption-2 text-[#64748B]">{selectedMail.time || 'Hôm nay'}</span>
                </div>
                <div className="pt-2 border-t border-slate-100 text-ios-body text-[#3C4043] leading-relaxed whitespace-pre-wrap">
                  {selectedMail.snippet}
                </div>
                {selectedMail.attachmentDocument && (
                  <OfficialContractView doc={selectedMail.attachmentDocument} />
                )}
              </div>
            </StoryEvidenceTarget>
          </main>
        </div>
          ) : null
        }
      />

      {/* Universal Blurred Pop-up on Long Press */}
      {evidenceItem && (
        <UniversalEvidenceModal
          isOpen={Boolean(evidenceItem)}
          item={evidenceItem}
          onPinEvidence={(suspect) => onTagSuspect(suspect, 'email', evidenceItem.source)}
          onClose={() => setEvidenceItem(null)}
        />
      )}
    </div>
  );
};

export const appDefinition: AppDefinition = {
  dataKeys: ['email'],
  appId: 'email',
  displayName: BRAND.brandName,
  icon: IoMail,
  iconAsset: emailIcon,
  themeGradient: 'from-red-500 to-rose-600',
  themeColor: '#EA4335', bottomBarColor: '#FFFFFF',
  isLocked: false,
  component: EmailApp,
};

export default EmailApp;

