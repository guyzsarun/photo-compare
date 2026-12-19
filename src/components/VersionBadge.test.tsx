import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { VersionBadge } from './VersionBadge';

describe('VersionBadge', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders dev when VITE_APP_VERSION is unset', () => {
    vi.stubEnv('VITE_APP_VERSION', undefined);
    render(<VersionBadge />);

    const badge = screen.getByLabelText('Application version');
    expect(badge).toHaveTextContent('dev');
    expect(badge).toHaveAttribute('title', 'Version dev');
  });

  it('renders dev when VITE_APP_VERSION is whitespace-only', () => {
    vi.stubEnv('VITE_APP_VERSION', '   ');
    render(<VersionBadge />);

    const badge = screen.getByLabelText('Application version');
    expect(badge).toHaveTextContent('dev');
    expect(badge).toHaveAttribute('title', 'Version dev');
  });

  it('renders trimmed VITE_APP_VERSION when stubbed', () => {
    vi.stubEnv('VITE_APP_VERSION', '  v1.4.2  ');
    render(<VersionBadge />);

    const badge = screen.getByLabelText('Application version');
    expect(badge).toHaveTextContent('v1.4.2');
    expect(badge).toHaveAttribute('title', 'Version v1.4.2');
  });

  it('renders explicit version prop and falls back to dev on blank input', () => {
    vi.stubEnv('VITE_APP_VERSION', 'v1.4.2');
    const { rerender } = render(<VersionBadge version="  v2.1.0  " />);

    const badge = screen.getByLabelText('Application version');
    expect(badge).toHaveTextContent('v2.1.0');
    expect(badge).toHaveAttribute('title', 'Version v2.1.0');

    rerender(<VersionBadge version="   " />);
    expect(badge).toHaveTextContent('dev');
    expect(badge).toHaveAttribute('title', 'Version dev');
  });
});
