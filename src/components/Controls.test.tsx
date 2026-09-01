import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Controls } from './Controls';
import { useAppStore } from '../store';

describe('Controls', () => {
  beforeEach(() => {
    const state = useAppStore.getState();
    if (state.isAddingMarker) state.toggleAddingMarker();
    if (state.isDrawingRect) state.toggleDrawingRect();
    if (state.syncPanZoom) state.toggleSyncPanZoom();
    state.clearImages();
    state.clearMarkers();
    state.clearRectangles();
    state.setProjectFileHandle(null);
  });

  it('should render Save, Save As, and Load buttons', () => {
    render(<Controls />);

    expect(screen.getByRole('button', { name: /save$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save as/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /load/i })).toBeInTheDocument();
  });

  it('should display the default project filename when projectFileHandle is null', () => {
    render(<Controls />);

    expect(screen.getByText('photo-compare-project.json')).toBeInTheDocument();
  });

  it('should display the active project filename when projectFileHandle is set', () => {
    useAppStore.getState().setProjectFileHandle({ name: 'custom-project-name.json' });

    render(<Controls />);

    expect(screen.getByText('custom-project-name.json')).toBeInTheDocument();
  });

  it('should disable Save and Save As when no images are loaded', () => {
    render(<Controls />);

    expect(screen.getByRole('button', { name: /save$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /save as/i })).toBeDisabled();
  });

  it('should enable Save and Save As when an image is loaded', () => {
    const mockFile = new File([''], 'test.jpg', { type: 'image/jpeg' });
    useAppStore.getState().setImage1File(mockFile, 'data:image/jpeg;base64,test');

    render(<Controls />);

    expect(screen.getByRole('button', { name: /save$/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /save as/i })).not.toBeDisabled();
  });

  it('should prompt for file on Save As even if a projectFileHandle already exists', async () => {
    const mockFile = new File([''], 'test.jpg', { type: 'image/jpeg' });
    useAppStore.getState().setImage1File(mockFile, 'data:image/jpeg;base64,test');
    useAppStore.getState().setProjectFileHandle({ name: 'initial-file.json' });

    const newHandle = {
      name: 'saved-as-file.json',
      createWritable: vi.fn().mockResolvedValue({
        write: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined),
      }),
    };

    // @ts-ignore
    window.showSaveFilePicker = vi.fn().mockResolvedValue(newHandle);

    render(<Controls />);

    const saveAsButton = screen.getByRole('button', { name: /save as/i });
    await act(async () => {
      fireEvent.click(saveAsButton);
    });

    // @ts-ignore
    expect(window.showSaveFilePicker).toHaveBeenCalledWith(
      expect.objectContaining({
        suggestedName: 'initial-file.json',
      })
    );
  });
});
