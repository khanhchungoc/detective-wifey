import { IoBagHandleOutline, IoCallOutline, IoCashOutline, IoLocationOutline, IoOptionsOutline } from 'react-icons/io5';
import { hasDecisiveFact, isMoneyLine, isPhoneLine, type CardKind } from './cardKind';

const SHIPPING_FIELDS = {
  'Sản phẩm': { icon: IoBagHandleOutline, prose: true },
  'Phân loại': { icon: IoOptionsOutline, prose: true },
  'Địa chỉ': { icon: IoLocationOutline, prose: true },
  'Số điện thoại': { icon: IoCallOutline, prose: false },
  'Thành tiền': { icon: IoCashOutline, prose: false },
} as const;

const EMPHASIS = 'block text-ios-headline font-bold tabular-nums text-game-ink break-words';
const GENERIC_SENDERS = new Set(['me', 'them', 'user', 'other', 'husband', 'shop']);

interface EntryContentProps {
  kind: Exclude<CardKind, 'paper'>;
  content: string;
  outgoing: boolean;
  sender?: string;
  contactName?: string;
  /** True when the rail offers "Xem them"; only long prose may clamp then. */
  clamp: boolean;
}

/** Printed body of one evidence entry on a typed card (receipt, shipping label, call slip, chat printout). */
export function EntryContent({ kind, content, outgoing, sender, contactName, clamp }: EntryContentProps) {
  const lines = content.split('\n').filter(line => line.trim());

  if (kind === 'chat') {
    const named = sender && !GENERIC_SENDERS.has(sender.toLowerCase()) ? sender : undefined;
    return (
      <div className={`board-bubble ${outgoing ? 'board-bubble--out' : ''}`}>
        <span className="block text-ios-caption-1 font-bold text-game-ink-secondary break-words">
          {outgoing ? 'Chồng' : named ?? contactName ?? 'Người gửi'}:
        </span>
        <p className={`text-ios-footnote text-game-ink break-words whitespace-pre-line ${clamp && !hasDecisiveFact(content) ? 'line-clamp-3' : ''}`}>
          {content}
        </p>
      </div>
    );
  }

  if (kind === 'receipt') {
    const amounts = lines.filter(isMoneyLine);
    return (
      <div className="text-ios-footnote text-game-ink">
        {lines.filter(line => !isMoneyLine(line)).map((line, i) => <p key={i} className="break-words">{line}</p>)}
        {amounts.length > 0 && (
          <div data-receipt-total className="mt-1 border-t-2 border-dashed border-game-ink/50 pt-1 text-right">
            {amounts.map((line, i) => <span key={i} className={EMPHASIS}>{line}</span>)}
          </div>
        )}
      </div>
    );
  }

  if (kind === 'call') {
    return (
      <div className="text-ios-footnote text-game-ink">
        {lines.map((line, i) => (
          <p key={i} className={isPhoneLine(line) ? EMPHASIS : 'break-words'}>{line}</p>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 text-ios-footnote text-game-ink">
      {lines.map((line, i) => {
        const separator = line.indexOf(': ');
        const label = line.slice(0, separator) as keyof typeof SHIPPING_FIELDS;
        const field = separator > 0 ? SHIPPING_FIELDS[label] : undefined;
        if (!field) {
          return <p key={i} className={clamp && !hasDecisiveFact(line) ? 'line-clamp-2' : 'break-words'}>{line}</p>;
        }
        const Icon = field.icon;
        return (
          <span key={i} className="flex items-start gap-1">
            <Icon aria-hidden="true" title={label} className="mt-1 h-3 w-3 shrink-0 text-game-ink-secondary" />
            <span className={`min-w-0 ${field.prose ? (clamp ? 'line-clamp-2' : 'break-words') : EMPHASIS}`}>
              <span className="sr-only">{label}: </span>{line.slice(separator + 2)}
            </span>
          </span>
        );
      })}
    </div>
  );
}
