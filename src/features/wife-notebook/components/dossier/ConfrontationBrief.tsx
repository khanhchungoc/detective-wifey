import React from 'react';
import { IoDocumentTextOutline } from 'react-icons/io5';
import husbandPortrait from '../../../../shared/assets/husband-01-dossier-portrait.webp';
import { ContactAvatar } from '../../../../shared/ui/ContactAvatar';
import { HiddenFace } from './HiddenFace';
import { CoffeeRing, PaperSurface, FOLDER_TAB_LABEL, husbandFolderClipStyle } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_SOFT, PAPER_TEXT_STRONG } from '../../paperText';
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

/** One end of a linked pair. The shared number is printed once above both ends, so it is dropped here. */
const EvidenceEnd: React.FC<{ appId?: string; title: string; snippet?: string; sharedFact?: string; getSourceApp?: GetSourceApp }> = ({
  appId,
  title,
  snippet,
  sharedFact,
  getSourceApp,
}) => {
  const detail = (sharedFact ? snippet?.replace(sharedFact, '') : snippet)?.trim();
  return (
    <div className="flex min-w-0 items-start gap-3">
      <AppBadge appId={appId} getSourceApp={getSourceApp} />
      <div className="min-w-0 flex-1">
        <p className={`${PAPER_TEXT_STRONG} text-ios-subheadline line-clamp-2 break-words`}>{title}</p>
        {detail && detail !== title && (
          <p className={`${PAPER_TEXT_SOFT} mt-0.5 text-ios-footnote line-clamp-2 break-words`}>{detail}</p>
        )}
      </div>
    </div>
  );
};

const PIN_CLASS = 'pointer-events-none absolute -top-2 z-30 h-4 w-4 rounded-full border border-game-film-frame/70 bg-game-crimson-deep shadow-md';
const POLAROID_CLASS = 'relative z-10 w-[112px] sm:w-[130px] shrink-0 rounded-[2px] border border-game-paper-border bg-game-polaroid p-1 pb-0 shadow-lg';

const PolaroidCaption: React.FC<{ name: string }> = ({ name }) => (
  <figcaption className="flex min-h-[32px] items-center justify-center px-1 py-1 text-center">
    <span className="font-sans text-ios-footnote font-semibold leading-tight text-game-ink line-clamp-2 break-words">{name}</span>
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
          {suspect.faceHidden ? <HiddenFace /> : <ContactAvatar name={suspect.avatarName || suspect.displayName} shape="square" size={128} />}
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
      <div className={`${FOLDER_TAB_LABEL} text-ios-footnote`}>
        <span className={PAPER_TEXT}>{`HỒ SƠ #${String(caseIndex + 1).padStart(2, '0')}`}</span>
      </div>
      <CoffeeRing className="absolute -right-4 top-6 h-20 w-20 rotate-12" />

      <div className="relative flex flex-col gap-4 px-4 pb-4 pt-4">
        <FaceOff husbandName={husbandName} suspect={suspect} />

        <section className="border-t border-game-manila-edge pt-4">
          {linkedBridges.length > 0 ? (
            <EvidenceSwipeDeck
              items={linkedBridges}
              getKey={bridge => bridge.id}
              renderCard={bridge => {
                const sharedFact = findSharedPhone(bridge.sourceSnippet, bridge.targetSnippet);
                return (
                  <article className="dossier-evidence-card w-full rounded-[3px] p-4">
                    <h5 className={`${PAPER_TEXT} text-ios-footnote`}>{bridge.relationshipLabel || 'Mắt xích liên kết'}</h5>
                    {sharedFact && (
                      <p className="mt-0.5 font-sans text-ios-title-3 font-semibold tabular-nums text-game-crimson-deep">{sharedFact}</p>
                    )}
                    <div className="mt-3 space-y-3 border-t border-game-ink/15 pt-3">
                      <EvidenceEnd appId={bridge.sourceApp} title={bridge.sourceTitle} snippet={bridge.sourceSnippet} sharedFact={sharedFact} getSourceApp={getSourceApp} />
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
                <article className="dossier-evidence-card w-full rounded-[3px] p-4">
                  <EvidenceEnd appId={clue.sourceApp} title={clue.title} snippet={clue.snippet} getSourceApp={getSourceApp} />
                </article>
              )}
            />
          ) : (
            <div className="space-y-2">
              <h4 className="font-sans text-ios-subheadline font-semibold text-game-ink">
                Bằng chứng liên kết
              </h4>
              <p className="rounded-[3px] border border-dashed border-game-manila-edge bg-game-paper px-5 py-5 text-center font-sans text-ios-footnote text-game-ink-secondary">
                Chưa có mắt xích chứng cứ nào được xác thực.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
