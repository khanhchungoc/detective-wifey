import { memo, Suspense, useState, type ReactNode } from 'react';
import type { VirtualAppProps } from '../shared/contracts/app-contracts';
import { getAppComponent } from './appRegistry';
import { AppVisibilityContext } from '../shared/ui/AppVisibilityContext';

/** Keep both React state and native scroll offsets until the session is reset. */
export function RetainedAppView({ active, children }: { active: boolean; children: ReactNode }) {
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  if (!active && !visited) return null;
  return <div data-app-instance hidden={!active} inert={!active} aria-hidden={!active}
    className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
    style={{ display: active ? undefined : 'none' }}>
    <AppVisibilityContext value={active}>
      <Suspense fallback={<div className="flex-1 bg-white" aria-busy="true" />}>
        {children}
      </Suspense>
    </AppVisibilityContext>
  </div>;
}

/** Picks the component once per mount, so a finished download never remounts an open app. */
function AppHost({ appId, ...appProps }: VirtualAppProps & { appId: string }) {
  const [AppComponent] = useState(() => getAppComponent(appId));
  return <AppComponent {...appProps} />;
}

/** A visited app stays mounted, so it must re-render only when its own props change. Pass stable callbacks. */
export const RetainedApp = memo(function RetainedApp({ active, instanceKey, ...hostProps }: VirtualAppProps & {
  appId: string;
  active: boolean;
  instanceKey?: number;
}) {
  return <RetainedAppView active={active}><AppHost key={instanceKey} {...hostProps} /></RetainedAppView>;
});
