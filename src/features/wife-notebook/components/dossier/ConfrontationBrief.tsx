import React from 'react';
import { IoDocumentTextOutline, IoFlashOutline } from 'react-icons/io5';
import husbandPortrait from '../../../../shared/assets/husband-01-dossier-portrait.webp';
import { ContactAvatar } from '../../../../shared/ui/ContactAvatar';
import {
  CoffeeRing,
  INK_TEXT,
  PaperSurface,
  RubberStamp,
  Staple,
  husbandFolderClipStyle,
} from '../../../../shared/ui/DossierFolderParts';
import type { AppDefinition } from '../../../../shared/contracts/app-contracts';
import type { ConfrontationPreflightInfo, SuspectOnBoard } from '../../confrontationEngine';
import { findSharedPhone } from '../../confrontationProof';
import { EvidenceSwipeDeck } from './EvidenceSwipeDeck';

export type GetSourceApp = (id: string) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'> | undefined;

const AppBadge: React.FC<{ appId?: string; getSourceApp?: GetSourceApp }> = ({ appId, getSourceApp }) => {
  const app = appId ? getSourceApp?.(appId) : undefined;
  if (!app) return <IoDocumentTextOutline aria-hidden="true" className="h-5 w-5 shrink-0 text-game-ink-secondary" />;
  return (
    <span
      role="img"
      aria-label={app.displayName}
      className={`flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-game-ink/15 bg-slate-800 text-white shadow-sm bg-gradient-to-br ${app.themeGradient}`}
    >
      {app.iconAsset ? <img src={app.iconAsset} alt="" className="h-full w-full object-cover" /> : <app.icon className="h-3 w-3" />}
    </span>
  );
};

/** One end of a linked pair: title plus the line of evidence that makes it matter. */
const EvidenceEnd: React.FC<{ appId?: string; title: string; snippet?: string; sharedFact?: string; getSourceApp?: GetSourceApp }> = ({
  appId,
  title,
  snippet,
  sharedFact,
  getSourceApp,
}) => (
  <div className="flex min-w-0 items-start gap-2.5">
    <AppBadge appId={appId} getSourceApp={getSourceApp} />
    <div className="min-w-0 flex-1">
      <p className="font-sans text-ios-footnote font-semibold text-game-ink line-clamp-2 break-words">{title}</p>
      {sharedFact && <p className="mt-0.5 font-typewriter text-ios-footnote text-game-crimson-deep">{sharedFact}</p>}
      {snippet && snippet !== title && (
        <p className="mt-0.5 font-sans text-ios-caption-1 text-game-ink-secondary line-clamp-2 break-words">{snippet}</p>
      )}
    </div>
  </div>
);

const PIN_CLASS = 'pointer-events-none absolute -top-2 z-30 h-4 w-4 rounded-full border border-game-film-frame/70 bg-game-crimson-deep shadow-md';
const POLAROID_CLASS = 'relative z-10 w-[112px] sm:w-[130px] shrink-0 rounded-[2px] border border-game-paper-border bg-game-polaroid p-1 pb-0 shadow-lg';

const PolaroidCaption: React.FC<{ name: string }> = ({ name }) => (
  <figcaption className="flex min-h-[32px] items-center justify-center px-1 py-1 text-center">
    <span className="font-handwriting text-ios-footnote font-semibold leading-tight text-game-ink line-clamp-2 break-words">{name}</span>
  </figcaption>
);

/** Husband and suspect Polaroids pinned side by side, with red string hanging from pin to pin. */
const FaceOff: React.FC<{ husbandName: string; suspect: SuspectOnBoard }> = ({ husbandName, suspect }) => (
  <div className="flex shrink-0 justify-center pt-2">
    <div className="relative flex items-start gap-8 sm:gap-10">
      <figure className={`${POLAROID_CLASS} -rotate-[1.8deg]`}>
        <div
          role="img"
          aria-label={husbandName}
          className="aspect-square w-full bg-game-backdrop"
          style={{ backgroundImage: `url(${husbandPortrait})`, backgroundSize: '160%', backgroundPosition: '51% 25%' }}
        />
        <PolaroidCaption name={husbandName} />
      </figure>
      <figure className={`${POLAROID_CLASS} rotate-[1.6deg]`}>
        <div className="flex aspect-square w-full items-center justify-center overflow-hidden bg-game-backdrop">
          <ContactAvatar name={suspect.avatarName || suspect.displayName} shape="square" size={128} />
        </div>
        <PolaroidCaption name={suspect.displayName} />
      </figure>

      <svg
        aria-hidden="true"
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute left-14 right-14 top-0 z-20 h-6 w-[calc(100%-7rem)] text-game-crimson-deep sm:left-[65px] sm:w-[calc(100%-130px)]"
      >
        <path d="M0 1Q50 36 100 1" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden="true" className={`${PIN_CLASS} left-12 sm:left-[57px]`} />
      <span aria-hidden="true" className={`${PIN_CLASS} right-12 sm:right-[57px]`} />
    </div>
  </div>
);

interface ConfrontationBriefProps {
  suspect: SuspectOnBoard;
  caseIndex: number;
  husbandName: string;
  preflight: ConfrontationPreflightInfo;
  getSourceApp?: GetSourceApp;
}

/** Step 2: the same manila folder as the suspect picker, holding the face-off and the linked proof. */
export const ConfrontationBrief: React.FC<ConfrontationBriefProps> = ({
  suspect,
  caseIndex,
  husbandName,
  preflight,
  getSourceApp,
}) => {
  const { verifiedCluesList = [], verifiedStringsList = [] } = preflight;
  const linkedBridges = verifiedStringsList.filter(item => item.isConnectedToSuspect !== false);

  return (
    <div style={husbandFolderClipStyle(caseIndex)} className="relative shrink-0 rounded-[4px] bg-game-manila">
      <PaperSurface />
      <div className="relative flex h-7 w-[44%] min-w-[7.25rem] items-center justify-center px-3 text-ios-caption-1 uppercase tracking-wider">
        <span className={INK_TEXT}>{`HỒ SƠ #${String(caseIndex + 1).padStart(2, '0')}`}</span>
      </div>
      <CoffeeRing className="absolute -right-4 top-6 h-20 w-20 rotate-12" />

      <div className="relative flex flex-col gap-3 px-3 pb-4 pt-3 sm:px-5">
        <FaceOff husbandName={husbandName} suspect={suspect} />

        <section className="border-t border-dashed border-game-manila-edge pt-3">
          {linkedBridges.length > 0 ? (
            <EvidenceSwipeDeck
              items={linkedBridges}
              getKey={bridge => bridge.id}
              renderCard={bridge => {
                const isRedHighlight = bridge.isSmokingGun || bridge.relationship === 'contradicts_alibi';
                const slipLabel = bridge.relationship === 'contradicts_alibi'
                  ? 'Phản bác ngoại phạm'
                  : bridge.isSmokingGun
                    ? 'Đối chiếu then chốt'
                    : 'Mắt xích chứng cứ';
                const sharedFact = findSharedPhone(bridge.sourceSnippet, bridge.targetSnippet);
                return (
                  <article className="dossier-evidence-card relative w-full overflow-hidden rounded-[3px] border border-game-paper-border px-3.5 pb-3.5 pt-3 text-game-ink sm:px-4 sm:pb-4">
                    <PaperSurface worn />
                    <Staple className="pointer-events-none absolute left-3 top-2.5 h-2.5 w-7 -rotate-6 opacity-90" />

                    <div className="relative flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-game-paper-border pb-2 pl-8">
                      <span className="whitespace-nowrap font-typewriter text-ios-caption-2 uppercase tracking-[0.08em] text-game-ink-secondary">
                        {slipLabel}
                      </span>
                      <RubberStamp
                        tone={isRedHighlight ? 'red' : 'slate'}
                        className="shrink-0 -rotate-2 bg-game-paper/75 px-1.5 py-0.5 tracking-wider"
                      >
                        {bridge.relationshipLabel || 'Mắt xích liên kết'}
                      </RubberStamp>
                    </div>

                    <div className="relative mt-2.5">
                      <EvidenceEnd appId={bridge.sourceApp} title={bridge.sourceTitle} snippet={bridge.sourceSnippet} sharedFact={sharedFact} getSourceApp={getSourceApp} />
                      <div aria-hidden="true" className="my-1 flex w-5 justify-center">
                        {bridge.relationship === 'contradicts_alibi' ? (
                          <IoFlashOutline className="h-3 w-3 text-game-crimson-deep" />
                        ) : (
                          <span className={`h-2.5 w-[1.5px] rounded-full ${bridge.isSmokingGun ? 'bg-game-crimson-deep/75' : 'bg-game-ink/30'}`} />
                        )}
                      </div>
                      <EvidenceEnd appId={bridge.targetApp} title={bridge.targetTitle} snippet={bridge.targetSnippet} sharedFact={sharedFact} getSourceApp={getSourceApp} />
                    </div>
                  </article>
                );
              }}
            />
          ) : verifiedCluesList.length > 0 ? (
            <EvidenceSwipeDeck
              items={verifiedCluesList}
              getKey={clue => clue.id}
              renderCard={clue => (
                <article className="dossier-evidence-card relative w-full overflow-hidden rounded-[3px] border border-game-paper-border px-3.5 pb-3.5 pt-5 text-game-ink sm:px-4 sm:pb-4">
                  <PaperSurface worn />
                  <Staple className="pointer-events-none absolute left-3 top-2 h-2.5 w-7 -rotate-6 opacity-90" />
                  <div className="relative">
                    <EvidenceEnd appId={clue.sourceApp} title={clue.title} snippet={clue.snippet} getSourceApp={getSourceApp} />
                  </div>
                </article>
              )}
            />
          ) : (
            <div className="space-y-2">
              <h4 className="font-typewriter text-ios-caption-2 uppercase tracking-[0.12em] text-game-ink">
                Bằng chứng liên kết
              </h4>
              <p className="rounded-[3px] border border-dashed border-game-manila-edge bg-game-paper px-4 py-4 text-center font-sans text-ios-caption-1 text-game-ink-secondary">
                Chưa có mắt xích chứng cứ nào được xác thực.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
