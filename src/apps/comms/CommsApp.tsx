import { useMotionState } from '../../shared/motion/useMotionState';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  IoCall,
  IoCallOutline,
  IoChatbubble,
  IoInformationCircleOutline,
  IoTimeOutline,
  IoPeopleOutline,
  IoArrowUpOutline,
  IoArrowDownOutline,
  IoChevronDownOutline,
} from 'react-icons/io5';
import type { VirtualAppProps, AppDefinition } from '../../shared/contracts/app-contracts';
import { BottomSheet } from '../../shared/ui/BottomSheet';
import { readCommunicationData, findContact, matchThread, type Contact } from './data';
import { CommunicationHeader, EmptyState, useCommunicationEvidence } from './components/CommunicationChrome';
import {
  ContactAvatarButton,
  ContactAvatarPhotoPreview,
  hasContactAvatarPhoto,
  type AvatarPreviewTarget,
} from '../../shared/ui/ContactAvatar';
import {
  FullscreenImageViewer,
  measureImageOriginDelta,
  type ImageOriginDelta,
} from '../../shared/ui/FullscreenImageViewer';
import './communications.css';

const callLabels: Record<string, string> = { incoming: 'Cuộc gọi đến', outgoing: 'Cuộc gọi đi', missed: 'Cuộc gọi nhỡ' };

function contactEvidenceSnippet(contact: Contact): string {
  const phones = [contact.phone, contact.secondaryPhone].filter(Boolean).join(' · ');
  const parts = [
    phones,
    contact.notes ? `Ghi chú: ${contact.notes}` : '',
  ].filter(Boolean);
  return parts.join('\n') || contact.name;
}

export function CommsApp(props: VirtualAppProps) {
  const { onViewChange } = props;
  const data = readCommunicationData(props.caseData);
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'calls' | 'contacts'>('calls');
  const [missedOnly, setMissedOnly] = useState(false);
  const [contact, setContact] = useMotionState<Contact | null>(null, 'sheet');
  const [notesOpen, setNotesOpen] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<{
    name: string;
    avatarIndex?: number;
    isGroup?: boolean;
    originDelta: ImageOriginDelta | null;
  } | null>(null);
  const evidence = useCommunicationEvidence(props.caseData.caseId, props.onTagSuspect, 'phone');
  const calls = data.calls.filter(call => !missedOnly || call.direction === 'missed');
  const openContact = (next: Contact) => { setContact(next); setFeedback(''); setNotesOpen(true); };

  const openAvatarPreview = useCallback((target: AvatarPreviewTarget) => {
    setAvatarPreview({
      name: target.name,
      avatarIndex: target.avatarIndex,
      isGroup: target.isGroup,
      originDelta: measureImageOriginDelta(rootRef.current, target.originElement),
    });
  }, []);

  useEffect(() => {
    onViewChange?.({ tab, detailId: contact?.id ?? null });
  }, [onViewChange, tab, contact?.id]);
  return <div ref={rootRef} className="min-h-[44px] communication-app phone-app">
    <CommunicationHeader title="Điện thoại" />
    <main className="communication-scroll">
      <h2 className="communication-large-title">{tab === 'calls' ? 'Gần đây' : 'Danh bạ'}</h2>
      {tab === 'calls' ? <>
        <div className="phone-filter" role="group" aria-label="Lọc cuộc gọi">
          <button type="button" aria-pressed={!missedOnly} onClick={() => setMissedOnly(false)}>Tất cả</button>
          <button type="button" aria-pressed={missedOnly} onClick={() => setMissedOnly(true)}>Gọi nhỡ</button>
        </div>
        {calls.length ? calls.map(call => (
          <div className="phone-call-row" key={call.id}>
            <div className="phone-call-content">
              {evidence.wrap(
                call,
                call.name || call.phone,
                [
                  call.phone || findContact(call, data.contacts).phone,
                  [callLabels[call.direction], call.direction !== 'missed' ? call.duration : ''].filter(Boolean).join(' · '),
                ].filter(Boolean).join('\n'),
                <div className="phone-call-narrative">
                  <span className={`phone-direction ${call.direction === 'missed' ? 'is-missed' : ''}`}>
                    {call.direction === 'outgoing' ? <IoArrowUpOutline /> : <IoArrowDownOutline />}
                  </span>
                  <ContactAvatarButton
                    name={call.name || call.phone}
                    avatarIndex={call.avatarIndex}
                    size={40}
                    buttonClassName="-m-0.5"
                    onPreview={openAvatarPreview}
                  />
                  <div className="communication-flex-copy">
                    <strong className={call.direction === 'missed' ? 'is-missed' : ''}>{call.name || call.phone}</strong>
                    <small>{callLabels[call.direction] || ''}{call.direction !== 'missed' && call.duration ? ` · ${call.duration}` : ''}</small>
                  </div>
                  <time>{call.time}</time>
                </div>,
                { eventTime: call.time },
              )}
            </div>
            <button className="phone-info" type="button" aria-label={`Chi tiết ${call.name || call.phone}`} onClick={() => openContact(findContact(call, data.contacts))}><IoInformationCircleOutline aria-hidden="true" /></button>
          </div>
        )) : <EmptyState>{missedOnly ? 'Không có cuộc gọi nhỡ' : 'Chưa có cuộc gọi'}</EmptyState>}
      </> : data.contacts.length ? <div>{data.contacts.map(c => (
        <div className="phone-contact-row" key={c.id}>
          <div className="phone-contact-content">
            {evidence.wrap(
              c,
              c.name,
              contactEvidenceSnippet(c),
              <div className="phone-contact-narrative" onClick={() => openContact(c)}>
                <ContactAvatarButton
                  name={c.name}
                  avatarIndex={c.avatarIndex}
                  onPreview={openAvatarPreview}
                />
                <div className="communication-flex-copy">
                  <strong>{c.name}</strong>
                  {c.phone && <small className="phone-contact-preview">{c.phone}</small>}
                </div>
              </div>,
            )}
          </div>
          <button
            className="phone-info"
            type="button"
            aria-label={`Chi tiết ${c.name}`}
            onClick={() => openContact(c)}
          >
            <IoInformationCircleOutline aria-hidden="true" />
          </button>
        </div>
      ))}</div> : <EmptyState>Chưa có liên hệ</EmptyState>}
    </main>
    <nav className="app-bottom-nav phone-tabs" aria-label="Điều hướng Điện thoại">
      <button type="button" aria-current={tab === 'calls' ? 'page' : undefined} onClick={() => setTab('calls')}><IoTimeOutline />Gần đây</button>
      <button type="button" aria-current={tab === 'contacts' ? 'page' : undefined} onClick={() => setTab('contacts')}><IoPeopleOutline />Danh bạ</button>
    </nav>
    {contact && <BottomSheet title="Chi tiết liên hệ" onClose={() => setContact(null)} suspended={evidence.active || Boolean(avatarPreview)}>
      <div className="phone-contact-profile">
        <ContactAvatarButton
          name={contact.name}
          avatarIndex={contact.avatarIndex}
          size={84}
          className={hasContactAvatarPhoto(contact.name, contact.avatarIndex) ? '' : 'mb-3'}
          buttonClassName="mx-auto mb-3"
          onPreview={openAvatarPreview}
        />
        <h3>{contact.name}</h3>
      </div>
      <div className="phone-contact-actions"><button type="button" onClick={() => {
        const thread = matchThread(contact, data.threads);
        if (!thread || !props.onOpenMessages?.(thread.id)) setFeedback('Không có cuộc trò chuyện');
      }}><IoChatbubble />Nhắn tin</button><button type="button" onClick={() => setFeedback('Không thể gọi điện trong chế độ điều tra.')}><IoCallOutline />Gọi điện</button></div>
      {feedback && <p className="communication-feedback" role="status">{feedback}</p>}
      {(contact.phone || contact.secondaryPhone) && evidence.wrap(
        contact,
        contact.name,
        contactEvidenceSnippet(contact),
        <dl className="phone-contact-fields phone-evidence-card">
          {contact.phone && <><dt>Di động</dt><dd>{contact.phone}</dd></>}
          {contact.secondaryPhone && <><dt>Công việc</dt><dd>{contact.secondaryPhone}</dd></>}
        </dl>,
      )}
      <section className={`phone-notes ${contact.notes ? 'phone-notes-interactive' : ''}`}>
        <button
          type="button"
          className="phone-notes-toggle"
          aria-expanded={notesOpen}
          onClick={() => setNotesOpen(!notesOpen)}
        >
          <span>Ghi chú</span>
          <IoChevronDownOutline aria-hidden="true" className={`phone-notes-chevron ${notesOpen ? 'is-open' : ''}`} />
        </button>
        {notesOpen && (contact.notes
          ? evidence.wrap(
              contact,
              contact.name,
              contactEvidenceSnippet(contact),
              <div className="phone-notes-card">
                <p>{contact.notes}</p>
              </div>,
            )
          : <p className="phone-notes-empty">Chưa có ghi chú</p>)}
      </section>
    </BottomSheet>}
    <AnimatePresence>
      {avatarPreview && (
        <FullscreenImageViewer
          key={`avatar-${avatarPreview.name}-${avatarPreview.avatarIndex ?? 'auto'}`}
          contentKey={`avatar-${avatarPreview.name}-${avatarPreview.avatarIndex ?? 'auto'}`}
          title={avatarPreview.name}
          backLabel="Quay lại"
          backAriaLabel="Đóng ảnh đại diện"
          onBack={() => setAvatarPreview(null)}
          originDelta={avatarPreview.originDelta}
          zIndexClassName="z-50"
        >
          <ContactAvatarPhotoPreview
            name={avatarPreview.name}
            avatarIndex={avatarPreview.avatarIndex}
            isGroup={avatarPreview.isGroup}
            className="w-full h-full"
          />
        </FullscreenImageViewer>
      )}
    </AnimatePresence>
    {evidence.modal}
  </div>;
}
export const phoneDefinition: AppDefinition = {
  appId: 'phone', dataKeys: ['comms', 'phone', 'messages'], displayName: 'Điện thoại', icon: IoCall,
  themeGradient: 'from-green-400 to-green-600', themeColor: '#FFFFFF', bottomBarColor: '#FFFFFF', isLocked: false, component: CommsApp,
};
export const appDefinition: AppDefinition = { ...phoneDefinition, appId: 'comms' };
export default CommsApp;
