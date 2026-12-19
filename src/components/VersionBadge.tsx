function resolveAppVersion(
  rawVersion: string | undefined = import.meta.env.VITE_APP_VERSION,
): string {
  const trimmed = rawVersion?.trim();
  return trimmed ? trimmed : 'dev';
}

interface VersionBadgeProps {
  version?: string;
}

export function VersionBadge({ version }: VersionBadgeProps) {
  const displayVersion = resolveAppVersion(version);

  return (
    <div
      aria-label="Application version"
      title={`Version ${displayVersion}`}
      className="fixed bottom-2 right-2 z-20 rounded-md border border-line bg-base px-2 py-0.5 font-mono text-[11px] leading-tight text-muted tabular-nums shadow-sm"
    >
      {displayVersion}
    </div>
  );
}
