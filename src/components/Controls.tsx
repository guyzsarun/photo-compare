import React from 'react';
import { useAppStore } from '../store';
import { trackEvent } from '../analytics';
import { MapPin, Square, Link2, Maximize, Trash2, Download, Upload, Image as ImageIcon, Camera } from 'lucide-react';
import clsx from 'clsx';

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
};

export const Controls: React.FC = () => {
  const {
    isAddingMarker, toggleAddingMarker,
    isDrawingRect, toggleDrawingRect,
    syncPanZoom, toggleSyncPanZoom,
    focusedImage, toggleFocusImage,
    markerPanelCollapsed, setMarkerPanelCollapsed,
    resetPanZoom, clearImages, clearMarkers, clearRectangles,
    image1, image2, projectFileHandle, setProjectFileHandle,
    markerSize1, markerSize2,
    rectBorderSize1, rectBorderSize2,
  } = useAppStore();

  const getProjectJson = () => {
    const data = {
      image1: {
        ...image1,
        file: null,
        // Keep the viewport translation explicit in the project format. The
        // pan values are the canvas position and must survive a save/load
        // round-trip independently of the image file object.
        panX: image1.panX,
        panY: image1.panY,
        brightness: undefined,
        contrast: undefined,
      },
      image2: {
        ...image2,
        file: null,
        panX: image2.panX,
        panY: image2.panY,
        brightness: undefined,
        contrast: undefined,
      },
      markerPanelCollapsed,
    };
    return JSON.stringify(data);
  };

  const writeProjectFile = async (handle: any, json: string) => {
    const writable = await handle.createWritable();
    await writable.write(json);
    await writable.close();
  };

  const handleSave = async () => {
    const json = getProjectJson();

    try {
      let handle = projectFileHandle;
      if (!handle) {
        // @ts-ignore
        handle = await window.showSaveFilePicker({
          suggestedName: 'photo-compare-project.json',
          types: [{
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] },
          }],
        });
        setProjectFileHandle(handle);
      }

      await writeProjectFile(handle, json);
      trackEvent('project_save', { mode: 'save' });
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Failed to save project:', err);
        alert('Failed to save project file.');
      }
    }
  };

  const handleSaveAs = async () => {
    const json = getProjectJson();

    try {
      // @ts-ignore
      const handle = await window.showSaveFilePicker({
        suggestedName: projectFileHandle?.name || 'photo-compare-project.json',
        types: [{
          description: 'JSON Files',
          accept: { 'application/json': ['.json'] },
        }],
      });
      setProjectFileHandle(handle);

      await writeProjectFile(handle, json);
      trackEvent('project_save', { mode: 'save_as' });
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Failed to save project:', err);
        alert('Failed to save project file.');
      }
    }
  };

  const handleLoad = async () => {
    try {
      // @ts-ignore
      const [handle] = await window.showOpenFilePicker({
        types: [{
          description: 'JSON Files',
          accept: { 'application/json': ['.json'] },
        }],
      });

      setProjectFileHandle(handle);
      const file = await handle.getFile();
      const text = await file.text();
      const data = JSON.parse(text);

      // Restore the layout before the canvases settle so their dimensions
      // match the layout in which the viewport was saved.
      if (typeof data.markerPanelCollapsed === 'boolean') {
        setMarkerPanelCollapsed(data.markerPanelCollapsed);
      }

      if (data.image1) {
        useAppStore.setState(state => ({
          image1: {
            ...state.image1,
            ...data.image1,
            panX: typeof data.image1.panX === 'number' ? data.image1.panX : state.image1.panX,
            panY: typeof data.image1.panY === 'number' ? data.image1.panY : state.image1.panY,
            rotation: data.image1.rotation || 0,
            markers: data.image1.markers || [],
            rectangles: data.image1.rectangles || [],
          }
        }));
      }
      if (data.image2) {
        useAppStore.setState(state => ({
          image2: {
            ...state.image2,
            ...data.image2,
            panX: typeof data.image2.panX === 'number' ? data.image2.panX : state.image2.panX,
            panY: typeof data.image2.panY === 'number' ? data.image2.panY : state.image2.panY,
            rotation: data.image2.rotation || 0,
            markers: data.image2.markers || [],
            rectangles: data.image2.rectangles || [],
          }
        }));
      }
      trackEvent('project_load');
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error("Failed to load project file", err);
        alert("Invalid project file");
      }
    }
  };

  const handleExportJPG = async () => {
    if (!image1.dataUrl && !image2.dataUrl) {
      alert("No images are loaded to export.");
      return;
    }

    try {
      let img1: HTMLImageElement | null = null;
      let img2: HTMLImageElement | null = null;

      if (image1.dataUrl) {
        img1 = await loadImage(image1.dataUrl);
      }
      if (image2.dataUrl) {
        img2 = await loadImage(image2.dataUrl);
      }

      let w1 = 0, h1 = 0;
      let w2 = 0, h2 = 0;

      let rot1Width = 0, rot1Height = 0;
      let rot2Width = 0, rot2Height = 0;

      const rad1 = ((image1.rotation || 0) * Math.PI) / 180;
      const rad2 = ((image2.rotation || 0) * Math.PI) / 180;

      if (img1) {
        const absCos1 = Math.abs(Math.cos(rad1));
        const absSin1 = Math.abs(Math.sin(rad1));
        rot1Width = Math.round(img1.width * absCos1 + img1.height * absSin1);
        rot1Height = Math.round(img1.width * absSin1 + img1.height * absCos1);
        w1 = rot1Width;
        h1 = rot1Height;
      }

      if (img2) {
        const absCos2 = Math.abs(Math.cos(rad2));
        const absSin2 = Math.abs(Math.sin(rad2));
        rot2Width = Math.round(img2.width * absCos2 + img2.height * absSin2);
        rot2Height = Math.round(img2.width * absSin2 + img2.height * absCos2);
        w2 = rot2Width;
        h2 = rot2Height;
      }

      const exportWidth = w1 + w2;
      const exportHeight = Math.max(h1, h2);

      if (exportWidth === 0 || exportHeight === 0) {
        alert("Failed to determine dimensions for the export image.");
        return;
      }

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = exportWidth;
      exportCanvas.height = exportHeight;

      const ctx = exportCanvas.getContext('2d');
      if (!ctx) {
        alert("Failed to create 2D context for export.");
        return;
      }

      // Fill background color
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--canvas-bg').trim() || '#f5f5f4';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, exportWidth, exportHeight);

      // Y offset to vertically center the frame in the export canvas
      const offsetY1 = Math.max(0, (exportHeight - h1) / 2);
      const offsetY2 = Math.max(0, (exportHeight - h2) / 2);

      // Draw Reference Canvas (image1)
      if (img1) {
        ctx.save();
        ctx.translate(rot1Width / 2, offsetY1 + rot1Height / 2);
        ctx.rotate(rad1);
        ctx.filter = `brightness(${image1.brightness ?? 100}%) contrast(${image1.contrast ?? 100}%)`;
        ctx.drawImage(img1, -img1.width / 2, -img1.height / 2, img1.width, img1.height);
        ctx.restore();

        // Draw markers for image 1 (unfiltered)
        ctx.save();
        ctx.translate(rot1Width / 2, offsetY1 + rot1Height / 2);
        ctx.rotate(rad1);
        ctx.filter = 'none';

        const radius = (0.3 / (image1.fitScale || 1)) * markerSize1;
        (image1.markers || []).forEach(marker => {
          const mx = marker.x - img1.width / 2;
          const my = marker.y - img1.height / 2;
          const color = marker.color || '#ef4444';

          ctx.beginPath();
          ctx.arc(mx, my, radius, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = radius / 6;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        });
        ctx.restore();

        // Draw rectangles for image 1 (unfiltered)
        ctx.save();
        ctx.translate(rot1Width / 2, offsetY1 + rot1Height / 2);
        ctx.rotate(rad1);
        ctx.filter = 'none';

        (image1.rectangles || []).forEach(rect => {
          const rx = rect.x - img1.width / 2;
          const ry = rect.y - img1.height / 2;
          const color = rect.color || '#1db954';
          const rectRotRad = ((rect.rotation || 0) * Math.PI) / 180;

          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(rectRotRad);

          ctx.strokeStyle = color;
          ctx.lineWidth = rectBorderSize1 / (image1.fitScale || 1);
          ctx.strokeRect(0, 0, rect.width, rect.height);

          // Draw label
          ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
          const textPadding = (4 / (image1.fitScale || 1)) * markerSize1;
          const fontSize = (14 / (image1.fitScale || 1)) * markerSize1;
          ctx.font = `${fontSize}px sans-serif`;
          const textWidth = ctx.measureText(rect.label).width;
          ctx.fillRect(0, -fontSize - textPadding * 2, textWidth + textPadding * 2, fontSize + textPadding * 2);

          ctx.fillStyle = color;
          ctx.fillText(rect.label, textPadding, -textPadding);
          ctx.restore();
        });
        ctx.restore();
      }

      // Draw Comparison Canvas (image2)
      const offsetX2 = w1; // rot1Width if img1 is drawn, 0 otherwise
      if (img2) {
        ctx.save();
        ctx.translate(offsetX2 + rot2Width / 2, offsetY2 + rot2Height / 2);
        ctx.rotate(rad2);
        ctx.filter = `brightness(${image2.brightness ?? 100}%) contrast(${image2.contrast ?? 100}%)`;
        ctx.drawImage(img2, -img2.width / 2, -img2.height / 2, img2.width, img2.height);
        ctx.restore();

        // Draw markers for image 2 (unfiltered)
        ctx.save();
        ctx.translate(offsetX2 + rot2Width / 2, offsetY2 + rot2Height / 2);
        ctx.rotate(rad2);
        ctx.filter = 'none';

        const radius = (0.3 / (image2.fitScale || 1)) * markerSize2;
        (image2.markers || []).forEach(marker => {
          const mx = marker.x - img2.width / 2;
          const my = marker.y - img2.height / 2;
          const color = marker.color || '#ef4444';

          ctx.beginPath();
          ctx.arc(mx, my, radius, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = radius / 6;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        });
        ctx.restore();

        // Draw rectangles for image 2 (unfiltered)
        ctx.save();
        ctx.translate(offsetX2 + rot2Width / 2, offsetY2 + rot2Height / 2);
        ctx.rotate(rad2);
        ctx.filter = 'none';

        (image2.rectangles || []).forEach(rect => {
          const rx = rect.x - img2.width / 2;
          const ry = rect.y - img2.height / 2;
          const color = rect.color || '#1db954';
          const rectRotRad = ((rect.rotation || 0) * Math.PI) / 180;

          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(rectRotRad);

          ctx.strokeStyle = color;
          ctx.lineWidth = rectBorderSize2 / (image2.fitScale || 1);
          ctx.strokeRect(0, 0, rect.width, rect.height);

          // Draw label
          ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
          const textPadding = (4 / (image2.fitScale || 1)) * markerSize2;
          const fontSize = (14 / (image2.fitScale || 1)) * markerSize2;
          ctx.font = `${fontSize}px sans-serif`;
          const textWidth = ctx.measureText(rect.label).width;
          ctx.fillRect(0, -fontSize - textPadding * 2, textWidth + textPadding * 2, fontSize + textPadding * 2);

          ctx.fillStyle = color;
          ctx.fillText(rect.label, textPadding, -textPadding);
          ctx.restore();
        });
        ctx.restore();
      }

      const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.9);

      let filename = 'photo-compare-export.jpg';
      if (image1.file && image2.file) {
        const name1 = image1.file.name.substring(0, image1.file.name.lastIndexOf('.')) || image1.file.name;
        const name2 = image2.file.name.substring(0, image2.file.name.lastIndexOf('.')) || image2.file.name;
        filename = `compare_${name1}_vs_${name2}.jpg`;
      } else if (image1.file) {
        const name1 = image1.file.name.substring(0, image1.file.name.lastIndexOf('.')) || image1.file.name;
        filename = `compare_${name1}.jpg`;
      } else if (image2.file) {
        const name2 = image2.file.name.substring(0, image2.file.name.lastIndexOf('.')) || image2.file.name;
        filename = `compare_${name2}.jpg`;
      }

      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();
      trackEvent('image_export', { format: 'full_jpg' });
    } catch (err) {
      console.error('Failed to export JPEG:', err);
      alert('Failed to export JPEG image.');
    }
  };

  // Export exactly what the user currently sees: the two on-screen canvases
  // (pan/zoom/rotation already baked into their pixels by Fabric) composited
  // side-by-side, with each panel's brightness/contrast CSS filter re-applied.
  const handleExportCurrentView = () => {
    if (!image1.dataUrl && !image2.dataUrl) {
      alert("No images are loaded to export.");
      return;
    }

    try {
      const getCanvas = (index: 1 | 2): HTMLCanvasElement | null =>
        document.querySelector<HTMLCanvasElement>(`canvas[data-image-index="${index}"]`);

      const canvas1 = image1.dataUrl ? getCanvas(1) : null;
      const canvas2 = image2.dataUrl ? getCanvas(2) : null;

      if (!canvas1 && !canvas2) {
        alert("Could not find the on-screen view to export.");
        return;
      }

      const w1 = canvas1?.width ?? 0;
      const h1 = canvas1?.height ?? 0;
      const w2 = canvas2?.width ?? 0;
      const h2 = canvas2?.height ?? 0;

      const exportWidth = w1 + w2;
      const exportHeight = Math.max(h1, h2);

      if (exportWidth === 0 || exportHeight === 0) {
        alert("Failed to determine dimensions for the export image.");
        return;
      }

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = exportWidth;
      exportCanvas.height = exportHeight;

      const ctx = exportCanvas.getContext('2d');
      if (!ctx) {
        alert("Failed to create 2D context for export.");
        return;
      }

      const bg = getComputedStyle(document.documentElement).getPropertyValue('--canvas-bg').trim() || '#f5f5f4';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, exportWidth, exportHeight);

      // Draw Reference view (image1), vertically centered, filter baked in
      if (canvas1) {
        ctx.save();
        ctx.filter = `brightness(${image1.brightness ?? 100}%) contrast(${image1.contrast ?? 100}%)`;
        ctx.drawImage(canvas1, 0, Math.max(0, (exportHeight - h1) / 2));
        ctx.restore();
      }

      // Draw Comparison view (image2) to the right of image1
      if (canvas2) {
        ctx.save();
        ctx.filter = `brightness(${image2.brightness ?? 100}%) contrast(${image2.contrast ?? 100}%)`;
        ctx.drawImage(canvas2, w1, Math.max(0, (exportHeight - h2) / 2));
        ctx.restore();
      }

      const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.9);

      let filename = 'photo-compare-view.jpg';
      if (image1.file && image2.file) {
        const name1 = image1.file.name.substring(0, image1.file.name.lastIndexOf('.')) || image1.file.name;
        const name2 = image2.file.name.substring(0, image2.file.name.lastIndexOf('.')) || image2.file.name;
        filename = `view_${name1}_vs_${name2}.jpg`;
      } else if (image1.file) {
        const name1 = image1.file.name.substring(0, image1.file.name.lastIndexOf('.')) || image1.file.name;
        filename = `view_${name1}.jpg`;
      } else if (image2.file) {
        const name2 = image2.file.name.substring(0, image2.file.name.lastIndexOf('.')) || image2.file.name;
        filename = `view_${name2}.jpg`;
      }

      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();
      trackEvent('image_export', { format: 'current_view' });
    } catch (err) {
      console.error('Failed to export current view:', err);
      alert('Failed to export current view.');
    }
  };

  const hasImages = image1.dataUrl || image2.dataUrl;

  const iconBtn =
    'p-2 rounded-full bg-raised text-muted hover:text-content hover:bg-[#3a3a3a] transition-colors active:scale-95';

  return (
    <div className="flex items-center justify-between gap-4 px-6 py-3 bg-elevated border-b border-line">
      <div className="flex items-center gap-3">
        <h1 className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-content">
          <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" aria-hidden="true"></span>
          Photo&nbsp;Compare
        </h1>

        <div className="w-px h-6 bg-line mx-1"></div>

        {/* Save/Load Group */}
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center bg-raised rounded-full border border-line overflow-hidden">
            <button
              onClick={handleSave}
              disabled={!hasImages}
              className="flex items-center gap-1.5 px-3 py-1.5 text-content hover:bg-[#3a3a3a] disabled:hover:bg-raised transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium border-r border-line"
              title="Save project (images & markers)"
            >
              <Download size={15} /> Save
            </button>
            <button
              onClick={handleSaveAs}
              disabled={!hasImages}
              className="flex items-center gap-1.5 px-3 py-1.5 text-content hover:bg-[#3a3a3a] disabled:hover:bg-raised transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium border-r border-line"
              title="Save project as new file"
            >
              Save As
            </button>
            <button
              onClick={handleLoad}
              className="flex items-center gap-1.5 px-3 py-1.5 text-content hover:bg-[#3a3a3a] disabled:hover:bg-raised transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium"
              title="Load project"
            >
              <Upload size={15} /> Load
            </button>
          </div>
          <span
            className="text-[11px] text-muted truncate max-w-[200px] text-center leading-tight mt-0.5"
            title={projectFileHandle?.name || 'photo-compare-project.json'}
          >
            {projectFileHandle?.name || 'photo-compare-project.json'}
          </span>
        </div>

        {/* Export Group */}
        <div className="flex items-center bg-raised rounded-full border border-line overflow-hidden">
          <button
            onClick={handleExportJPG}
            disabled={!hasImages}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-content hover:bg-[#3a3a3a] disabled:hover:bg-raised transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium border-r border-line"
            title="Export full-resolution JPG with markers"
          >
            <ImageIcon size={15} /> Export JPG
          </button>
          <button
            onClick={handleExportCurrentView}
            disabled={!hasImages}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-content hover:bg-[#3a3a3a] disabled:hover:bg-raised transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium"
            title="Export the current view (pan, zoom, rotation & filters as shown)"
          >
            <Camera size={15} /> Export View
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Signature action — the one green pill, recording-style when live */}
        <button
          onClick={toggleAddingMarker}
          disabled={!hasImages}
          className={clsx(
            'flex items-center gap-2 pl-3.5 pr-4 py-1.5 rounded-full font-semibold text-xs transition-all duration-200 active:scale-95',
            !hasImages
              ? 'opacity-40 cursor-not-allowed bg-raised text-muted'
              : isAddingMarker
                ? 'bg-accent hover:bg-accent-hover text-black shadow-[0_0_18px_rgba(29,185,84,0.5)]'
                : 'bg-accent hover:bg-accent-hover text-black hover:scale-105'
          )}
        >
          <MapPin size={16} className={isAddingMarker ? 'animate-pulse' : ''} />
          {isAddingMarker ? 'Placing markers' : 'Add marker'}
        </button>

        <button
          onClick={toggleDrawingRect}
          disabled={!hasImages}
          className={clsx(
            'flex items-center gap-2 pl-3.5 pr-4 py-1.5 rounded-full font-semibold text-xs transition-all duration-200 active:scale-95',
            !hasImages
              ? 'opacity-40 cursor-not-allowed bg-raised text-muted'
              : isDrawingRect
                ? 'bg-accent hover:bg-accent-hover text-black shadow-[0_0_18px_rgba(29,185,84,0.5)]'
                : 'bg-raised text-muted hover:text-content hover:bg-[#3a3a3a] hover:scale-105'
          )}
        >
          <Square size={15} className={isDrawingRect ? 'animate-pulse' : ''} />
          {isDrawingRect ? 'Drawing areas' : 'Draw area'}
        </button>

        <div className="w-px h-8 bg-line mx-1"></div>

        <button
          onClick={() => toggleFocusImage(1)}
          className={clsx(
            'w-8 h-8 flex items-center justify-center rounded-full text-xs font-bold transition-colors active:scale-95',
            focusedImage === 1 ? 'bg-accent/20 text-accent' : 'bg-raised text-muted hover:text-content hover:bg-[#3a3a3a]'
          )}
          title="Focus on Reference image only"
        >
          A
        </button>
        <button
          onClick={() => toggleFocusImage(2)}
          className={clsx(
            'w-8 h-8 flex items-center justify-center rounded-full text-xs font-bold transition-colors active:scale-95',
            focusedImage === 2 ? 'bg-accent/20 text-accent' : 'bg-raised text-muted hover:text-content hover:bg-[#3a3a3a]'
          )}
          title="Focus on Comparison image only"
        >
          B
        </button>

        <div className="w-px h-8 bg-line mx-1"></div>

        <button
          onClick={toggleSyncPanZoom}
          className={clsx(
            'p-2 rounded-full transition-colors active:scale-95',
            syncPanZoom ? 'bg-accent/20 text-accent' : 'bg-raised text-muted hover:text-content hover:bg-[#3a3a3a]'
          )}
          title="Sync pan, zoom & rotation across both images"
        >
          <Link2 size={20} />
        </button>

        <button onClick={resetPanZoom} className={iconBtn} title="Reset view">
          <Maximize size={20} />
        </button>

        <div className="w-px h-8 bg-line mx-1"></div>

        <button
          onClick={() => { clearMarkers(); clearRectangles(); }}
          disabled={image1.markers.length === 0 && image2.markers.length === 0 && image1.rectangles.length === 0 && image2.rectangles.length === 0}
          className="p-2 rounded-full bg-raised text-muted hover:bg-danger hover:text-white transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-raised disabled:hover:text-muted"
          title="Clear all markers & areas"
        >
          <Trash2 size={20} />
        </button>

        <button
          onClick={clearImages}
          disabled={!hasImages}
          className="px-3.5 py-1.5 rounded-full bg-raised text-muted hover:bg-danger hover:text-white transition-colors active:scale-95 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-raised disabled:hover:text-muted"
          title="Remove both images"
        >
          Clear images
        </button>
      </div>
    </div>
  );
};
