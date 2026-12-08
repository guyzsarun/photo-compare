import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MarkerPanel } from './MarkerPanel';
import { useAppStore } from '../store';

describe('MarkerPanel marker size controls', () => {
  beforeEach(() => {
    const state = useAppStore.getState();
    state.clearImages();
    state.clearMarkers();
    state.clearRectangles();
    state.setMarkerSize(1, 1);
    state.setMarkerSize(2, 1);
  });

  it('allows typing a custom number for Ref size and Comp size', () => {
    render(<MarkerPanel collapsed={false} onToggle={vi.fn()} />);

    const refInput = screen.getByRole('spinbutton', { name: 'Ref size' });
    const compInput = screen.getByRole('spinbutton', { name: 'Comp size' });

    fireEvent.focus(refInput);
    fireEvent.change(refInput, { target: { value: '4.5' } });
    fireEvent.blur(refInput);

    fireEvent.focus(compInput);
    fireEvent.change(compInput, { target: { value: '0.25' } });
    fireEvent.blur(compInput);

    expect(useAppStore.getState().markerSize1).toBe(4.5);
    expect(useAppStore.getState().markerSize2).toBe(0.25);
    expect(refInput).toHaveValue(4.5);
    expect(compInput).toHaveValue(0.25);
  });

  it('clamps slider visual position without overwriting custom out-of-range values', () => {
    render(<MarkerPanel collapsed={false} onToggle={vi.fn()} />);

    const refInput = screen.getByRole('spinbutton', { name: 'Ref size' });
    const refSlider = screen.getByRole('slider', { name: 'Ref size slider' });

    fireEvent.focus(refInput);
    fireEvent.change(refInput, { target: { value: '10' } });
    fireEvent.blur(refInput);

    expect(useAppStore.getState().markerSize1).toBe(10);
    expect(refSlider).toHaveValue('3');

    fireEvent.change(refSlider, { target: { value: '2.2' } });
    expect(useAppStore.getState().markerSize1).toBe(2.2);
    expect(refInput).toHaveValue(2.2);
  });

  it('keeps the last valid size when cleared or given invalid input and reverts display on blur', () => {
    useAppStore.getState().setMarkerSize(1, 1.5);
    render(<MarkerPanel collapsed={false} onToggle={vi.fn()} />);

    const refInput = screen.getByRole('spinbutton', { name: 'Ref size' });

    fireEvent.focus(refInput);
    fireEvent.change(refInput, { target: { value: '' } });
    expect(useAppStore.getState().markerSize1).toBe(1.5);

    fireEvent.change(refInput, { target: { value: '-2' } });
    expect(useAppStore.getState().markerSize1).toBe(1.5);

    fireEvent.change(refInput, { target: { value: '0' } });
    expect(useAppStore.getState().markerSize1).toBe(1.5);

    fireEvent.blur(refInput);
    expect(refInput).toHaveValue(1.5);
  });

  it('reverts to the pre-edit value on Escape and commits on Enter', () => {
    useAppStore.getState().setMarkerSize(1, 1.5);
    render(<MarkerPanel collapsed={false} onToggle={vi.fn()} />);

    const refInput = screen.getByRole('spinbutton', { name: 'Ref size' });

    fireEvent.focus(refInput);
    fireEvent.change(refInput, { target: { value: '6' } });
    expect(useAppStore.getState().markerSize1).toBe(6);

    fireEvent.keyDown(refInput, { key: 'Escape' });
    expect(useAppStore.getState().markerSize1).toBe(1.5);

    fireEvent.focus(refInput);
    fireEvent.change(refInput, { target: { value: '2.75' } });
    fireEvent.keyDown(refInput, { key: 'Enter' });
    expect(useAppStore.getState().markerSize1).toBe(2.75);
  });
});
