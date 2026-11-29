import React from 'react';
import {
  IoInformationCircleOutline,
  IoInformationCircle,
} from 'react-icons/io5';
import type { PhotoItem } from '../types';
import { buildPhotoEvidenceItem } from '../data';
import { PhotoPreview } from './PhotoPreview';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { FullscreenImageViewer, type ImageOriginDelta } from '../../../shared/ui/FullscreenImageViewer';

export type PhotoOriginDelta = ImageOriginDelta;

interface PhotoLightboxViewProps {
  photo: PhotoItem;
  prevPhoto?: PhotoItem | null;
  nextPhoto?: PhotoItem | null;
  caseId: string;
  husbandName: string;
  onBack: () => void;
  onToggleInfo: () => void;
  isInfoOpen: boolean;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
  onShowToast?: (message: string) => void;
  originDelta?: PhotoOriginDelta | null;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrevPhoto?: () => void;
  onNextPhoto?: () => void;
}

export const PhotoLightboxView: React.FC<PhotoLightboxViewProps> = ({
  photo,
  prevPhoto = null,
  nextPhoto = null,
  caseId,
  husbandName,
  onBack,
  onToggleInfo,
  isInfoOpen,
  onTriggerEvidence,
  originDelta,
  hasPrev = false,
  hasNext = false,
  onPrevPhoto,
  onNextPhoto,
}) => {
  const evidenceItem = buildPhotoEvidenceItem(photo, caseId, husbandName, 'lightbox');

  const infoButton = (
    <button
      type="button"
      onClick={onToggleInfo}
      onPointerDown={(e) => e.stopPropagation()}
      className={`relative -mr-2 min-w-[52px] min-h-[52px] px-3 flex items-center justify-center rounded-full cursor-pointer touch-manipulation transition-colors active:scale-95 after:absolute after:-inset-2 after:content-[''] ${
        isInfoOpen ? 'text-[#2979FF] bg-white/10' : 'text-white/85 hover:text-white'
      }`}
      aria-label="Thông tin ảnh"
    >
      {isInfoOpen ? (
        <IoInformationCircle className="w-[26px] h-[26px]" />
      ) : (
        <IoInformationCircleOutline className="w-[26px] h-[26px]" />
      )}
    </button>
  );

  return (
    <FullscreenImageViewer
      contentKey={photo.id}
      title={photo.date || 'Ảnh'}
      backLabel="Thư viện"
      backAriaLabel="Quay lại Thư viện"
      onBack={onBack}
      originDelta={originDelta}
      rightHeaderSlot={infoButton}
      suspended={isInfoOpen}
      zIndexClassName="z-30"
      hasPrev={hasPrev}
      hasNext={hasNext}
      onPrevSlide={onPrevPhoto}
      onNextSlide={onNextPhoto}
      onSwipeUp={onToggleInfo}
      prevSlideContent={
        prevPhoto ? (
          <PhotoPreview
            photo={prevPhoto}
            fit="contain"
            className="w-full h-full"
            zoomLevel={1}
          />
        ) : undefined
      }
      nextSlideContent={
        nextPhoto ? (
          <PhotoPreview
            photo={nextPhoto}
            fit="contain"
            className="w-full h-full"
            zoomLevel={1}
          />
        ) : undefined
      }
      wrapStageContent={(content, { manipulating }) => (
        <StoryEvidenceTarget
          item={evidenceItem}
          disabled={manipulating}
          onTriggerEvidence={onTriggerEvidence}
          className="w-full h-full flex items-center justify-center"
        >
          {content}
        </StoryEvidenceTarget>
      )}
    >
      <PhotoPreview
        photo={photo}
        fit="contain"
        className="w-full h-full"
        zoomLevel={1}
      />
    </FullscreenImageViewer>
  );
};

export default PhotoLightboxView;
