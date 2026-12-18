import { useMotionState } from '../../shared/motion/useMotionState';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  IoCard,
  IoCardOutline,
  IoChevronBack,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoNotificationsOutline,
  IoPieChartOutline,
  IoSearchOutline,
} from 'react-icons/io5';
import type { AppDefinition, VirtualAppProps } from '../../shared/contracts/app-contracts';
import { StoryEvidenceTarget, UniversalEvidenceModal, type UniversalEvidenceItem } from '../../features/investigation';
import { useSwipeBack } from '../../shared/gestures/useSwipeBack';
import { SlideStackView } from '../../shared/ui/SlideStackView';
import { bankingAppChallenge, bankingSubAccountChallenge, bankingVaultChallenge, readBankingData } from './bankingData';
import { subAccountEvidence } from './bankingEvidence';
import { BankingDashboard, BankingProfile } from './components/BankingDashboard';
import { BankingHistory } from './components/BankingHistory';
import { BankingReceipt } from './components/BankingReceipt';
import { BankingVaultDetail, BankingVaults } from './components/BankingVaults';
import type { BankingSubAccount, BankingTab, BankingTransaction, BankingVault, TransactionFilter } from './types';
import './banking.css';
import bankingLogo from './assets/banking-logo.svg';
import { getAppBrand } from '../../shared/branding';

const BRAND = getAppBrand('banking');

export function isSubAccountLocked(
  caseData: VirtualAppProps['caseData'],
  sub: BankingSubAccount,
  unlockedChallenges: ReadonlySet<string>,
): boolean {
  const challenge = bankingSubAccountChallenge(caseData, sub);
  return (
    caseData.levelNumber > 1 &&
    Boolean(sub.lockChallengeId || challenge) &&
    (!challenge || !unlockedChallenges.has(challenge.challengeId))
  );
}

function TechcornHeaderLogo() {
  return (
    <span aria-hidden="true" className="flex h-8 w-10 shrink-0 items-center justify-center overflow-hidden">
      <img src={bankingLogo} alt="" draggable={false} className="h-14 w-14 max-w-none shrink-0" />
    </span>
  );
}

function TechcornHomeIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center overflow-hidden ${className ?? 'h-5 w-7'}`}>
      <img src={bankingLogo} alt="" draggable={false} className="h-9 w-9 max-w-none shrink-0" />
    </span>
  );
}

const tabs: { id: BankingTab; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Trang chủ', icon: TechcornHomeIcon },
  { id: 'history', label: 'Tài khoản & Thẻ', icon: IoCardOutline },
  { id: 'vaults', label: 'Tổng quan tài sản', icon: IoPieChartOutline },
];

export function BankingApp({ caseData, onTagSuspect, onReturnHome, onRequestUnlock, unlockedChallenges }: VirtualAppProps) {
  const rawData: unknown = caseData.appsData?.banking;
  const data = useMemo(() => readBankingData(rawData), [rawData]);
  const [activeTab, setActiveTab] = useState<BankingTab>('home');
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [selectedTx, setSelectedTx] = useMotionState<BankingTransaction | null>(null, 'sheet');
  const [selectedVaultId, setSelectedVaultId] = useState<string | null>(null);
  const [selectedSubAccountId, setSelectedSubAccountId] = useState<string | null>(null);
  const pendingUnlockSubAccountRef = useRef<{ subAccountId: string; challengeId: string } | null>(null);
  const [evidenceItem, setEvidenceItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');

  const rootChallenge = data ? bankingAppChallenge(caseData, data) : undefined;
  const appLocked = caseData.levelNumber > 1 && Boolean(rootChallenge || data?.isAppLocked) && (!rootChallenge || !unlockedChallenges.has(rootChallenge.challengeId));
  const candidate = data?.vaults.find(vault => vault.id === selectedVaultId);
  const vaultChallenge = candidate ? bankingVaultChallenge(caseData, candidate) : undefined;
  const vaultLocked = caseData.levelNumber > 1 && Boolean(candidate?.lockChallengeId || vaultChallenge) && (!vaultChallenge || !unlockedChallenges.has(vaultChallenge.challengeId));
  const selectedVault = !vaultLocked ? candidate : undefined;

  useEffect(() => {
    const pending = pendingUnlockSubAccountRef.current;
    if (pending && unlockedChallenges.has(pending.challengeId)) {
      pendingUnlockSubAccountRef.current = null;
      setSelectedSubAccountId(pending.subAccountId);
      setFilter('all');
    }
  }, [unlockedChallenges]);

  const activeSubAccount = useMemo(() => {
    if (!data || !selectedSubAccountId) return undefined;
    const found = data.subAccounts.find(sub => sub.id === selectedSubAccountId);
    if (!found || isSubAccountLocked(caseData, found, unlockedChallenges)) return undefined;
    return found;
  }, [data, selectedSubAccountId, unlockedChallenges, caseData]);

  const navigate = (tab: BankingTab) => {
    setActiveTab(tab);
    setSelectedVaultId(null);
    if (tab !== 'history') {
      setSelectedSubAccountId(null);
    }
    setSelectedTx(null);
    setEvidenceItem(null);
  };

  const handleBack = () => {
    if (evidenceItem) setEvidenceItem(null);
    else if (selectedTx) setSelectedTx(null);
    else if (selectedVaultId) setSelectedVaultId(null);
    else if (activeTab === 'history' && selectedSubAccountId) setSelectedSubAccountId(null);
    else if (activeTab !== 'home') navigate('home');
    else onReturnHome();
  };

  const selectSubAccount = (sub: BankingSubAccount) => {
    const challenge = bankingSubAccountChallenge(caseData, sub);
    if (isSubAccountLocked(caseData, sub, unlockedChallenges)) {
      if (challenge && onRequestUnlock) {
        pendingUnlockSubAccountRef.current = { subAccountId: sub.id, challengeId: challenge.challengeId };
        onRequestUnlock(challenge.challengeId);
      }
      return;
    }
    setSelectedSubAccountId(sub.id);
    setFilter('all');
  };

  const profileSwipe = useSwipeBack({ onBack: () => navigate('home'), enabled: activeTab === 'profile' && !selectedTx && !evidenceItem && !selectedVault });

  const selectVault = (vault: BankingVault) => {
    setSelectedVaultId(vault.id);
    const challenge = bankingVaultChallenge(caseData, vault);
    if (challenge && !unlockedChallenges.has(challenge.challengeId)) onRequestUnlock?.(challenge.challengeId);
  };

  const title = appLocked || activeTab === 'home' ? BRAND.brandName
    : selectedVault ? 'Chi tiết hũ quỹ'
    : activeTab === 'profile' ? 'Thông tin tài khoản'
    : tabs.find(tab => tab.id === activeTab)?.label || BRAND.brandName;

  const initials = caseData.husband.shortName.split(' ').filter(Boolean).slice(-2).map(p => p[0]).join('').toUpperCase();

  const tier = data?.tier ? data.tier.charAt(0).toUpperCase() + data.tier.slice(1) : 'Inspire';

  return (
    <div
      {...(activeTab === 'profile' ? profileSwipe : {})}
      className="app-banking relative flex h-full min-h-0 w-full flex-col overflow-hidden select-none font-sans bg-[#F5F6F8]"
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); handleBack(); } }}
      onKeyDownCapture={event => { if (event.key === 'Escape' && evidenceItem) { event.stopPropagation(); setEvidenceItem(null); } }}
    >
      <SlideStackView
        detailKey={selectedVault?.id ?? null}
        onDismissDetail={() => setSelectedVaultId(null)}
        swipeEnabled={!selectedTx && !evidenceItem}
        base={
          <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-2.5 py-1.5 shadow-xs">
          <div className="flex items-center gap-1">
            {activeTab !== 'home' && !appLocked && (
              <button
                type="button"
                aria-label="Quay lại"
                onClick={handleBack}
                className="bank-control flex shrink-0 items-center justify-center text-[#111827] hover:bg-neutral-100"
              >
                <IoChevronBack aria-hidden="true" className="h-6 w-6" />
              </button>
            )}

            {/* Left User Avatar + Tier (On Home view) */}
            {activeTab === 'home' && !appLocked && (
              <button
                type="button"
                onClick={() => navigate('profile')}
                aria-label={`Hồ sơ ${caseData.husband.shortName}, Hạng ${tier}`}
                className="bank-control flex items-center gap-1.5 rounded-full p-1 hover:bg-neutral-100"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C81018] text-xs font-bold text-white shadow-xs">
                  {initials}
                </span>
                <span className="rounded-full bg-[#C81018]/10 px-2 py-0.5 text-ios-caption-2 font-semibold text-[#C81018]">
                  {tier}
                </span>
              </button>
            )}
          </div>

          <div className="flex min-w-0 items-center justify-center gap-1.5">
            <TechcornHeaderLogo />
            <h1 className="min-w-0 truncate text-center text-base font-bold tracking-tight text-[#111827]">
              {title}
            </h1>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              disabled
              aria-label="Tìm kiếm giao dịch"
              className="bank-control flex shrink-0 items-center justify-center text-[#6B7280] opacity-60"
            >
              <IoSearchOutline aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled
              aria-label={`Thông báo${data?.unreadCount ? `: ${data.unreadCount}` : ''}`}
              className="bank-control relative flex shrink-0 items-center justify-center text-[#6B7280]"
            >
              <IoNotificationsOutline aria-hidden="true" className="h-5 w-5" />
              {!!data?.unreadCount && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C81018] px-1 text-ios-caption-2 font-bold text-white shadow-xs"
                >
                  {data.unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main key={activeTab} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {!data ? (
            <p role="status" className="p-8 text-center text-base text-[#6B7280]">
              {BRAND.emptyStateMessage ?? `Chưa có dữ liệu ${BRAND.brandName} cho màn này.`}
            </p>
          ) : appLocked ? (
            <section className="space-y-4 p-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#B71C1C]/10 text-[#B71C1C]">
                <IoLockClosedOutline aria-hidden="true" className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold text-[#111827]">
                {BRAND.lockedMessage ?? `${BRAND.brandName} đang khóa`}
              </h2>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                Vui lòng xác thực mã PIN bảo mật để truy cập ứng dụng {BRAND.brandName}.
              </p>
              <button
                type="button"
                disabled={!rootChallenge || !onRequestUnlock}
                onClick={() => rootChallenge && onRequestUnlock?.(rootChallenge.challengeId)}
                className="bank-control inline-flex items-center justify-center rounded-xl bg-[#C81018] px-6 text-sm font-semibold text-white shadow-md hover:bg-[#B71C1C] transition-colors disabled:opacity-40"
              >
                Mở khóa {BRAND.brandName}
              </button>
              {!rootChallenge && (
                <p role="status" className="text-ios-footnote text-[#6B7280]">
                  Chưa có cấu hình mở khóa.
                </p>
              )}
            </section>
          ) : (
            <>
              {activeTab === 'home' && (
                <BankingDashboard
                  data={data}
                  subAccountCount={data.subAccounts.length}
                  onOpenHistory={() => navigate('history')}
                  onOpenVaults={() => navigate('vaults')}
                />
              )}
              {activeTab === 'history' && (
                <BankingHistory
                  caseData={caseData}
                  transactions={activeSubAccount ? activeSubAccount.transactions : data.transactions}
                  filter={filter}
                  onFilter={setFilter}
                  onOpen={setSelectedTx}
                  onEvidence={setEvidenceItem}
                  accountSwitcher={data.subAccounts.length > 0 ? (
                    <div
                      role="tablist"
                      aria-label="Chọn tài khoản hoặc thẻ"
                      className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E5E7EB] bg-[#F5F6F8] p-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={!activeSubAccount}
                        data-banking-account="primary"
                        onClick={() => {
                          setSelectedSubAccountId(null);
                          setFilter('all');
                        }}
                        className={`bank-control flex flex-col items-start justify-center rounded-xl px-3 py-2 text-left transition-all ${
                          !activeSubAccount
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#52525B] hover:text-[#111827]'
                        }`}
                      >
                        <span className="text-xs font-bold leading-tight">TK Chính</span>
                        <span className="bank-amount mt-0.5 text-ios-caption-2 text-[#6B7280] truncate max-w-full">
                          {data.accountNumber || '1903****8899'}
                        </span>
                      </button>

                      {data.subAccounts.map(sub => {
                        const locked = isSubAccountLocked(caseData, sub, unlockedChallenges);
                        const isActive = activeSubAccount?.id === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            data-banking-account={sub.id}
                            onClick={() => selectSubAccount(sub)}
                            className={`bank-control flex flex-col items-start justify-center rounded-xl px-3 py-2 text-left transition-all ${
                              isActive
                                ? 'bg-white text-[#111827] shadow-xs'
                                : 'text-[#52525B] hover:text-[#111827]'
                            }`}
                          >
                            <span className="flex w-full items-center justify-between gap-1 text-xs font-bold leading-tight">
                              <span className="flex items-center gap-1 truncate">
                                {locked ? (
                                  <IoLockClosedOutline aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                ) : (
                                  <IoLockOpenOutline aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                )}
                                <span className="truncate">{locked ? 'Thẻ phụ' : sub.name}</span>
                              </span>
                              {locked && (
                                <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-ios-caption-2 font-bold uppercase text-amber-700">
                                  PIN
                                </span>
                              )}
                            </span>
                            <span className="bank-amount mt-0.5 text-ios-caption-2 text-[#6B7280] truncate max-w-full">
                              {locked ? sub.maskedAccountNumber : sub.accountNumber}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : undefined}
                  accountBanner={activeSubAccount ? (
                    <StoryEvidenceTarget
                      item={subAccountEvidence(caseData, activeSubAccount)}
                      onTriggerEvidence={setEvidenceItem}
                    >
                      <div className="rounded-2xl bg-gradient-to-br from-[#121212] via-[#1E242E] to-[#2B3240] p-4 text-white shadow-md cursor-pointer">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-ios-caption-2 font-semibold text-[#FFA07A]">
                            <IoCardOutline aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>{activeSubAccount.name}</span>
                          </span>
                          <span className="bank-amount text-ios-caption-1 font-semibold text-neutral-300">
                            STK: {activeSubAccount.accountNumber}
                          </span>
                        </div>
                        <p className="mt-3 text-ios-caption-2 text-neutral-400">Số dư thẻ phụ</p>
                        <p className="bank-amount mt-0.5 text-xl font-bold tracking-tight text-white">
                          {activeSubAccount.balance}
                        </p>
                        {activeSubAccount.details && (
                          <p className="mt-2 border-t border-white/10 pt-2 text-ios-footnote text-neutral-300 leading-relaxed">
                            {activeSubAccount.details}
                          </p>
                        )}
                      </div>
                    </StoryEvidenceTarget>
                  ) : undefined}
                />
              )}
              {activeTab === 'vaults' && (
                <>
                  <BankingVaults
                    caseData={caseData}
                    vaults={data.vaults}
                    unlockedChallenges={unlockedChallenges}
                    onSelect={selectVault}
                    onEvidence={setEvidenceItem}
                  />
                  {vaultLocked && (
                    <p role="status" className="px-4 text-center text-ios-footnote text-[#6B7280]">
                      Hũ tiết kiệm đang khóa.
                    </p>
                  )}
                </>
              )}
              {activeTab === 'profile' && (
                <BankingProfile data={data} husbandName={caseData.husband.shortName} />
              )}
            </>
          )}
        </main>

        {/* 3-Tab Sticky Bottom Navigation Bar */}
        {!appLocked && (
          <nav
            aria-label={`Điều hướng ${BRAND.brandName}`}
            className="app-bottom-nav grid grid-cols-3 border-t border-[#E5E7EB] bg-white px-1 py-1 shadow-lg"
          >
            {tabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => navigate(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`bank-control flex min-w-0 flex-col items-center justify-center gap-1 text-center transition-colors ${
                    isActive ? 'text-[#C81018]' : 'text-[#52525B] hover:text-[#111827]'
                  }`}
                >
                  <Icon
                    className={
                      id === 'home'
                        ? `h-5 w-7 shrink-0 transition-opacity ${isActive ? '' : 'opacity-55 grayscale'}`
                        : 'h-5 w-5 shrink-0'
                    }
                  />
                  <span className={`max-w-full truncate text-ios-caption-2 leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

          </div>
        }
        renderDetail={(requestClose) =>
          selectedVault ? (
            <div className="flex flex-col h-full w-full bg-white overflow-hidden">
              <header className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-3 py-1.5 shadow-xs">
                <button
                  type="button"
                  aria-label="Quay lại danh sách hũ"
                  onClick={requestClose}
                  className="bank-control flex shrink-0 items-center justify-center text-[#111827] hover:bg-neutral-100"
                >
                  <IoChevronBack aria-hidden="true" className="h-6 w-6" />
                </button>
                <div className="flex min-w-0 items-center justify-center gap-1.5">
                  <TechcornHeaderLogo />
                  <h1 className="min-w-0 truncate text-center text-base font-bold tracking-tight text-[#111827]">
                    Chi tiết hũ quỹ
                  </h1>
                </div>
                <div className="w-10" />
              </header>
              <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#F5F6F8]">
                <BankingVaultDetail caseData={caseData} vault={selectedVault} onEvidence={setEvidenceItem} />
              </main>
            </div>
          ) : null
        }
      />

      {!appLocked && selectedTx && (
        <BankingReceipt
          caseData={caseData}
          transaction={selectedTx}
          onClose={() => setSelectedTx(null)}
          onEvidence={setEvidenceItem}
          evidenceOpen={Boolean(evidenceItem)}
        />
      )}
      {!appLocked && evidenceItem && (
        <UniversalEvidenceModal
          isOpen
          item={evidenceItem}
          onPinEvidence={suspect => onTagSuspect(suspect, 'banking', evidenceItem.source)}
          onClose={() => setEvidenceItem(null)}
        />
      )}
    </div>
  );
}

export const appDefinition: AppDefinition = {
  dataKeys: ['banking'],
  appId: 'banking',
  displayName: BRAND.brandName,
  icon: IoCard,
  iconAsset: bankingLogo,
  themeGradient: 'from-[#ED1C24] to-[#B71C1C]',
  themeColor: '#ED1C24',
  bottomBarColor: '#FFFFFF',
  isLocked: false,
  component: BankingApp,
};

export default BankingApp;
