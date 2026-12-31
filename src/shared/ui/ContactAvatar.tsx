import { useId, type CSSProperties } from 'react';
import {
  IoBusinessOutline,
  IoFlowerOutline,
  IoPeopleOutline,
  IoStorefrontOutline,
} from 'react-icons/io5';
import contactAvatarCommunitySheet from '../assets/contact-avatar-community-sheet.webp';
import contactAvatarSheet from '../assets/contact-avatar-persona-sheet.webp';
import doThanhHangAvatar from '../assets/do-thanh-hang-avatar.webp';
import kindergartenChildAvatar from '../assets/kindergarten-child-avatar.webp';
import nguyenThiThuHuongAvatar from '../assets/nguyen-thi-thu-huong-avatar.webp';
import tranKieuOanhAvatar from '../assets/tran-kieu-oanh-avatar.webp';
import { avatarIndexForName, normalizeAvatarName as normalize } from './avatarDirectory';

const groupNames = new Set([
  'Alpha Team BA & Dev',
  'Team Dev Technosoft',
  'Gia Đình Ngoại',
  'Cư dân tầng 8',
  'Cư dân tầng 12 CT2',
  'Technosoft - Toàn công ty',
]);

const flowerShopNames = new Set(['Tiệm Hoa Tươi Mimosa']);
const propertyOfficeNames = new Set([
  'Ban Quản Lý',
  'BQL CT2 An Bình',
  'Anh Bách QLDA - Ban Quản Lý Toà Nhà',
  'Bác Bảo Vệ Chung Cư',
]);
const serviceNames = new Set([
  'California Fitness',
  'Chăm sóc thuê bao',
  'EVN_HANOI',
  'Giao Hàng',
  'Giao Nước',
  'HOTEL_SAOMAI',
  'Mua sắm',
  'Nhà mạng',
  'Quán Cơm Thúy',
  'Shipper Mua sắm (0971***333)',
  'SPX_EXPRESS',
  'Thông tin gói cước',
  'Tổng đài nhà mạng',
  'VIETCOMBANK',
  'VIETTEL_QC',
  'Viettel CSKH',
]);

for (const names of [groupNames, flowerShopNames, propertyOfficeNames, serviceNames]) {
  const normalized = [...names].map(normalize);
  names.clear();
  normalized.forEach((name) => names.add(name));
}

const standaloneAvatarByIndex: Record<number, string> = {
  15: nguyenThiThuHuongAvatar,
  29: tranKieuOanhAvatar,
  30: doThanhHangAvatar,
};

/**
 * Slots whose cell shows more than the person. Square crop as fractions of the sheet.
 * Slot 6 is the wife's couple photo: cropped to her face, because the man beside her is not the husband art.
 */
const spriteCropByIndex: Record<number, { x: number; y: number; size: number }> = {
  6: { x: 770 / 1254, y: 378 / 1254, size: 150 / 1254 },
};

export type ResolvedContactAvatar =
  | { kind: 'photo'; src: string }
  | { kind: 'sprite'; src: string; column: number; row: number; index: number }
  | { kind: 'icon'; icon: 'group' | 'flower' | 'property' | 'service' }
  | { kind: 'initial'; initial: string };

export function resolveContactAvatar(
  name: string,
  avatarIndex?: number,
  isGroup = false,
): ResolvedContactAvatar {
  const normalizedName = normalize(name);

  if (normalizedName === normalize('Lớp Mầm Non Tuổi Thơ')) {
    return { kind: 'photo', src: kindergartenChildAvatar };
  }

  if (isGroup || groupNames.has(normalizedName)) {
    return { kind: 'icon', icon: 'group' };
  }

  if (flowerShopNames.has(normalizedName)) {
    return { kind: 'icon', icon: 'flower' };
  }

  if (propertyOfficeNames.has(normalizedName)) {
    return { kind: 'icon', icon: 'property' };
  }

  if (serviceNames.has(normalizedName)) {
    return { kind: 'icon', icon: 'service' };
  }

  const index = avatarIndex ?? avatarIndexForName(name);
  if (index === undefined) {
    return { kind: 'initial', initial: name.trim().charAt(0).toLocaleUpperCase('vi') };
  }

  const standalonePhoto = standaloneAvatarByIndex[index];
  if (standalonePhoto) {
    return { kind: 'photo', src: standalonePhoto };
  }

  const sheet = index >= 16 ? contactAvatarCommunitySheet : contactAvatarSheet;
  const slot = index >= 16 ? index - 16 : index;
  return {
    kind: 'sprite',
    src: sheet,
    column: slot % 4,
    row: Math.floor(slot / 4),
    index,
  };
}

export function hasContactAvatarPhoto(
  name: string,
  avatarIndex?: number,
  isGroup = false,
): boolean {
  const resolved = resolveContactAvatar(name, avatarIndex, isGroup);
  return resolved.kind === 'photo' || resolved.kind === 'sprite';
}

export interface AvatarPreviewTarget {
  name: string;
  avatarIndex?: number;
  isGroup?: boolean;
  originElement?: HTMLElement | null;
}

type ContactAvatarProps = {
  name: string;
  /** Photo slot in the avatar sheet. Falls back to the name directory for name-only callers. */
  avatarIndex?: number;
  /** From data (thread.isGroup); shows the group icon whatever the group is named. */
  isGroup?: boolean;
  size?: number;
  shape?: 'circle' | 'square';
  fluid?: boolean;
  className?: string;
};

export function ContactAvatar({ name, avatarIndex, isGroup = false, size = 44, shape = 'circle', fluid = false, className = '' }: ContactAvatarProps) {
  const resolved = resolveContactAvatar(name, avatarIndex, isGroup);
  const dimensions: CSSProperties = fluid ? { width: '100%', height: '100%' } : { width: size, height: size, flexShrink: 0 };
  const displayClass = fluid ? 'flex' : 'inline-flex';
  const radiusClass = shape === 'square' ? 'rounded-[1px]' : 'rounded-full';
  const classes = `${displayClass} items-center justify-center overflow-hidden ${radiusClass} border border-black/5 ${className}`;

  if (resolved.kind === 'photo') {
    return (
      <span
        aria-hidden="true"
        className={classes}
        style={{ ...dimensions, backgroundImage: `url(${resolved.src})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
    );
  }

  if (resolved.kind === 'icon') {
    if (resolved.icon === 'group') {
      return (
        <span aria-hidden="true" className={`${classes} bg-[#EAF2FF] text-[#2563EB]`} style={dimensions}>
          <IoPeopleOutline className="h-[48%] w-[48%]" />
        </span>
      );
    }
    if (resolved.icon === 'flower') {
      return (
        <span aria-hidden="true" className={`${classes} bg-[#FCEFF5] text-[#C44779]`} style={dimensions}>
          <IoFlowerOutline className="h-[48%] w-[48%]" />
        </span>
      );
    }
    if (resolved.icon === 'property') {
      return (
        <span aria-hidden="true" className={`${classes} bg-[#EDF2F7] text-[#526477]`} style={dimensions}>
          <IoBusinessOutline className="h-[48%] w-[48%]" />
        </span>
      );
    }
    return (
      <span aria-hidden="true" className={`${classes} bg-[#FFF4E5] text-[#A35B12]`} style={dimensions}>
        <IoStorefrontOutline className="h-[48%] w-[48%]" />
      </span>
    );
  }

  // Names without an assigned photo get an initial: borrowing another persona's photo would
  // show the wrong person (e.g. a colleague wearing the receptionist's face).
  if (resolved.kind === 'initial') {
    return (
      <span aria-hidden="true" className={`${classes} bg-[#D1D5DB] font-semibold text-[#4B5563]`} style={{ ...dimensions, fontSize: fluid ? undefined : size * 0.42 }}>
        {resolved.initial}
      </span>
    );
  }

  const crop = spriteCropByIndex[resolved.index];
  const style: CSSProperties = {
    ...dimensions,
    backgroundColor: '#E5E5EA',
    backgroundImage: `url(${resolved.src})`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: crop ? `${100 / crop.size}% ${100 / crop.size}%` : '400% 400%',
    backgroundPosition: crop
      ? `${(crop.x / (1 - crop.size)) * 100}% ${(crop.y / (1 - crop.size)) * 100}%`
      : `${(resolved.column / 3) * 100}% ${(resolved.row / 3) * 100}%`,
  };

  return <span aria-hidden="true" className={classes} style={style} />;
}

interface ContactAvatarPhotoPreviewProps {
  name: string;
  avatarIndex?: number;
  isGroup?: boolean;
  className?: string;
}

/** High-resolution aspect-preserving portrait renderer for FullscreenImageViewer. */
export function ContactAvatarPhotoPreview({
  name,
  avatarIndex,
  isGroup = false,
  className = '',
}: ContactAvatarPhotoPreviewProps) {
  const clipId = useId();
  const resolved = resolveContactAvatar(name, avatarIndex, isGroup);

  if (resolved.kind === 'photo') {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-transparent ${className}`}>
        <img
          src={resolved.src}
          alt={name}
          draggable={false}
          className="w-full h-full object-contain select-none"
        />
      </div>
    );
  }

  if (resolved.kind === 'sprite') {
    const tileSize = 300;
    const sheetSize = tileSize * 4;
    const crop = spriteCropByIndex[resolved.index];
    const view = crop
      ? { x: crop.x * sheetSize, y: crop.y * sheetSize, size: crop.size * sheetSize }
      : { x: resolved.column * tileSize, y: resolved.row * tileSize, size: tileSize };
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-transparent ${className}`}>
        <svg
          viewBox={`0 0 ${view.size} ${view.size}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-w-full max-h-full pointer-events-none"
          role="img"
          aria-label={name}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={view.size} height={view.size} />
            </clipPath>
          </defs>
          <image
            href={resolved.src}
            xlinkHref={resolved.src}
            x={-view.x}
            y={-view.y}
            width={sheetSize}
            height={sheetSize}
            preserveAspectRatio="none"
            clipPath={`url(#${clipId})`}
          />
        </svg>
      </div>
    );
  }

  return null;
}

interface ContactAvatarButtonProps extends ContactAvatarProps {
  onPreview?: (target: AvatarPreviewTarget) => void;
  buttonClassName?: string;
}

/** Renders a >=44x44px clickable button around ContactAvatar when the contact has a real photo. */
export function ContactAvatarButton({
  name,
  avatarIndex,
  isGroup = false,
  size = 44,
  shape = 'circle',
  fluid = false,
  className = '',
  onPreview,
  buttonClassName = '',
}: ContactAvatarButtonProps) {
  const canPreview = Boolean(onPreview) && hasContactAvatarPhoto(name, avatarIndex, isGroup);
  const avatar = (
    <ContactAvatar
      name={name}
      avatarIndex={avatarIndex}
      isGroup={isGroup}
      size={size}
      shape={shape}
      fluid={fluid}
      className={className}
    />
  );

  if (!canPreview || !onPreview) {
    return avatar;
  }

  return (
    <button
      type="button"
      data-avatar-preview-trigger={name}
      aria-label={`Xem ảnh đại diện ${name}`}
      onClick={(event) => {
        event.stopPropagation();
        onPreview({ name, avatarIndex, isGroup, originElement: event.currentTarget });
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.stopPropagation();
        }
      }}
      className={`inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full shrink-0 cursor-pointer touch-manipulation transition-transform duration-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${buttonClassName}`}
    >
      {avatar}
    </button>
  );
}
