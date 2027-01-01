import { CutIn } from '../../../shared/ui/CutIn';
import wifePoint from '../assets/wife-point-cut-in.webp';

export function preloadWifePoint() {
  new Image().src = wifePoint;
}

/** The wife points at him. It opens and closes an interrogation, animated for every player. */
export function WifePointCutIn({ name, onDone }: { name: 'confrontation' | 'finale'; onDone: () => void }) {
  return <CutIn name={name} src={wifePoint} aspectClass="aspect-[3/2]" onDone={onDone} />;
}
