import { useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { Controls } from './components/Controls';
import { ImageUploader } from './components/ImageUploader';
import { ImageCanvas } from './components/ImageCanvas';
import { MarkerPanel } from './components/MarkerPanel';
import { VersionBadge } from './components/VersionBadge';
import { useAppStore } from './store';

function App() {
  const { image1, image2, setImage1File, setImage2File, toggleAddingMarker, focusedImage, markerPanelCollapsed, setMarkerPanelCollapsed } = useAppStore();
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  // Track raw window size; layout-driven dimensions are derived below via
  // useMemo so they update in the same render as focusedImage/panel changes
  // instead of lagging a render behind through a setState-in-effect round
  // trip (that lag caused a hidden panel to briefly remount at a stale
  // width when un-focusing, corrupting its restored pan position).
  useEffect(() => {
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const dimensions = useMemo(() => {
    // Panel is 320px (w-80) when expanded, 32px (w-8) when collapsed, side padding is 16*2
    const panelWidth = markerPanelCollapsed ? 32 : 320;
    const availableWidth = windowSize.width - panelWidth - 32;
    const width = focusedImage
      ? Math.max(300, availableWidth)
      : Math.max(300, (availableWidth / 2) - 16);

    // Header is ~73px tall, top/bottom padding is 16*2
    const height = Math.max(400, windowSize.height - 73 - 32);

    return { width, height };
  }, [windowSize, markerPanelCollapsed, focusedImage]);

  // Add spacebar toggle for adding marker
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault(); // Prevent page scrolling
        toggleAddingMarker();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleAddingMarker]);

  return (
    <div className="flex flex-col h-screen bg-base text-content font-sans overflow-hidden">
      <Controls />

      <div className="flex flex-1 overflow-hidden relative">
        <div className="flex-1 flex gap-4 p-4 overflow-hidden bg-base">

          {/* Image 1 Container */}
          {focusedImage !== 2 && (
          <div className="flex-1 flex flex-col h-full bg-elevated rounded-xl border border-line overflow-hidden transition-colors duration-300 hover:border-[#3a3a3a]">
            <div className="p-3 border-b border-line bg-elevated flex justify-between items-center">
              <div className="flex items-center gap-3">
                <h2 className="flex items-center gap-2 font-display font-bold text-content">
                  <span className="text-[10px] uppercase tracking-widest text-muted font-semibold">A</span>
                  Reference
                </h2>
                {image1.dataUrl && (
                  <div className="flex flex-col gap-1.5 ml-4 border-l border-line pl-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted w-12">Rotate</span>
                      <input
                        type="range" min="-180" max="180" step="0.5"
                        value={image1.rotation}
                        onChange={(e) => useAppStore.getState().updatePanZoom(1, image1.zoom, image1.panX, image1.panY, Number(e.target.value))}
                        className="w-16 accent-accent"
                      />
                      <span className="text-xs text-muted w-8 text-right tabular-nums">{image1.rotation.toFixed(0)}°</span>
                      <button onClick={() => useAppStore.getState().updatePanZoom(1, image1.zoom, image1.panX, image1.panY, 0)} className="text-xs px-1.5 py-0 border border-line hover:bg-raised rounded text-muted hover:text-content transition-colors" title="Reset rotation">⟲</button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted w-12">Filter</span>
                      <input
                        type="range" min="0" max="200" step="1"
                        value={image1.brightness ?? 100}
                        onChange={(e) => useAppStore.getState().updateFilters(1, Number(e.target.value), image1.contrast ?? 100)}
                        className="w-16 accent-accent"
                        title={`Brightness: ${image1.brightness ?? 100}%`}
                      />
                      <input
                        type="range" min="0" max="200" step="1"
                        value={image1.contrast ?? 100}
                        onChange={(e) => useAppStore.getState().updateFilters(1, image1.brightness ?? 100, Number(e.target.value))}
                        className="w-16 accent-accent"
                        title={`Contrast: ${image1.contrast ?? 100}%`}
                      />
                      <button onClick={() => useAppStore.getState().updateFilters(1, 100, 100)} className="text-xs px-1.5 py-0 border border-line hover:bg-raised rounded text-muted hover:text-content transition-colors" title="Reset filters">⟲</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {image1.file && <span className="text-xs text-muted truncate max-w-[150px]">{image1.file.name}</span>}
                {!image1.file && image1.dataUrl && <span className="text-xs text-muted truncate max-w-[150px]">(Loaded project)</span>}
                {image1.dataUrl && (
                  <label className="cursor-pointer text-xs px-3 py-1 bg-raised hover:bg-[#3a3a3a] rounded-full text-content flex items-center gap-1 transition-colors" title="Change image">
                    <Upload size={12} />
                    <span>Change</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              setImage1File(file, event.target.result as string);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center p-4 relative bg-overlay">
              {!image1.dataUrl ? (
                <ImageUploader
                  label="Upload reference image"
                  onImageSelected={setImage1File}
                  className="w-full max-w-md"
                />
              ) : (
                dimensions.width > 0 && <ImageCanvas imageIndex={1} width={dimensions.width} height={dimensions.height} />
              )}
            </div>
          </div>
          )}

          {/* Image 2 Container */}
          {focusedImage !== 1 && (
          <div className="flex-1 flex flex-col h-full bg-elevated rounded-xl border border-line overflow-hidden transition-colors duration-300 hover:border-[#3a3a3a]">
            <div className="p-3 border-b border-line bg-elevated flex justify-between items-center">
              <div className="flex items-center gap-3">
                <h2 className="flex items-center gap-2 font-display font-bold text-content">
                  <span className="text-[10px] uppercase tracking-widest text-muted font-semibold">B</span>
                  Comparison
                </h2>
                {image2.dataUrl && (
                  <div className="flex flex-col gap-1.5 ml-4 border-l border-line pl-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted w-12">Rotate</span>
                      <input
                        type="range" min="-180" max="180" step="0.5"
                        value={image2.rotation}
                        onChange={(e) => useAppStore.getState().updatePanZoom(2, image2.zoom, image2.panX, image2.panY, Number(e.target.value))}
                        className="w-16 accent-accent"
                      />
                      <span className="text-xs text-muted w-8 text-right tabular-nums">{image2.rotation.toFixed(0)}°</span>
                      <button onClick={() => useAppStore.getState().updatePanZoom(2, image2.zoom, image2.panX, image2.panY, 0)} className="text-xs px-1.5 py-0 border border-line hover:bg-raised rounded text-muted hover:text-content transition-colors" title="Reset rotation">⟲</button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted w-12">Filter</span>
                      <input
                        type="range" min="0" max="200" step="1"
                        value={image2.brightness ?? 100}
                        onChange={(e) => useAppStore.getState().updateFilters(2, Number(e.target.value), image2.contrast ?? 100)}
                        className="w-16 accent-accent"
                        title={`Brightness: ${image2.brightness ?? 100}%`}
                      />
                      <input
                        type="range" min="0" max="200" step="1"
                        value={image2.contrast ?? 100}
                        onChange={(e) => useAppStore.getState().updateFilters(2, image2.brightness ?? 100, Number(e.target.value))}
                        className="w-16 accent-accent"
                        title={`Contrast: ${image2.contrast ?? 100}%`}
                      />
                      <button onClick={() => useAppStore.getState().updateFilters(2, 100, 100)} className="text-xs px-1.5 py-0 border border-line hover:bg-raised rounded text-muted hover:text-content transition-colors" title="Reset filters">⟲</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {image2.file && <span className="text-xs text-muted truncate max-w-[150px]">{image2.file.name}</span>}
                {!image2.file && image2.dataUrl && <span className="text-xs text-muted truncate max-w-[150px]">(Loaded project)</span>}
                {image2.dataUrl && (
                  <label className="cursor-pointer text-xs px-3 py-1 bg-raised hover:bg-[#3a3a3a] rounded-full text-content flex items-center gap-1 transition-colors" title="Change image">
                    <Upload size={12} />
                    <span>Change</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              setImage2File(file, event.target.result as string);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center p-4 relative bg-overlay">
              {!image2.dataUrl ? (
                <ImageUploader
                  label="Upload comparison image"
                  onImageSelected={setImage2File}
                  className="w-full max-w-md"
                />
              ) : (
                dimensions.width > 0 && <ImageCanvas imageIndex={2} width={dimensions.width} height={dimensions.height} />
              )}
            </div>
          </div>
          )}

        </div>

        <MarkerPanel collapsed={markerPanelCollapsed} onToggle={() => setMarkerPanelCollapsed(!markerPanelCollapsed)} />
      </div>
      <VersionBadge />
    </div>
  );
}

export default App;
