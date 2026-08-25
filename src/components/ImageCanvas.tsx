import React, { useEffect, useRef, useState } from 'react';
import { fabric } from 'fabric';
import { useAppStore } from '../store';
import { Marker } from '../types';

interface ImageCanvasProps {
  imageIndex: 1 | 2;
  width: number;
  height: number;
}

export const ImageCanvas: React.FC<ImageCanvasProps> = ({ imageIndex, width, height }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const imageObjRef = useRef<fabric.Image | null>(null);
  const originalDimsRef = useRef({ width: 0, height: 0 });
  const [imageLoadedKey, setImageLoadedKey] = useState(0);
  const [resizeKey, setResizeKey] = useState(0);

  const state = useAppStore(s => imageIndex === 1 ? s.image1 : s.image2);
  const isAddingMarker = useAppStore(s => s.isAddingMarker);
  const isDrawingRect = useAppStore(s => s.isDrawingRect);
  const markerSize = useAppStore(s => imageIndex === 1 ? s.markerSize1 : s.markerSize2);
  const rectBorderSize = useAppStore(s => imageIndex === 1 ? s.rectBorderSize1 : s.rectBorderSize2);

  const safeRotation = state.rotation || 0;

  // Initialize canvas
  useEffect(() => {
    if (!containerRef.current) return;

    // Create canvas dynamically to avoid React DOM reconciliation conflicts with Fabric
    containerRef.current.innerHTML = '';
    const canvasEl = document.createElement('canvas');
    canvasEl.setAttribute('data-image-index', imageIndex.toString());
    containerRef.current.appendChild(canvasEl);

    const canvas = new fabric.Canvas(canvasEl, {
      width,
      height,
      selection: false,
      renderOnAddRemove: true,
      backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--canvas-bg').trim(),
    });

    fabricRef.current = canvas;

    canvas.on('mouse:down', (opt) => {
      const evt = opt.e as MouseEvent;
      const appState = useAppStore.getState();
      const currentState = imageIndex === 1 ? appState.image1 : appState.image2;
      const currentRot = currentState.rotation || 0;

      if (evt.shiftKey) { // Rotate
        (canvas as any).isRotating = true;
        canvas.selection = false;

        const rect = canvas.getElement().getBoundingClientRect();
        const mouseX = evt.clientX - rect.left;
        const mouseY = evt.clientY - rect.top;

        const st = useAppStore.getState();
        const currentState = imageIndex === 1 ? st.image1 : st.image2;
        (canvas as any).initialRotation = currentState.rotation || 0;

        const vpt = canvas.viewportTransform!;
        const cx = canvas.getWidth() / 2;
        const cy = canvas.getHeight() / 2;

        const pivotX = cx * canvas.getZoom() + vpt[4];
        const pivotY = cy * canvas.getZoom() + vpt[5];

        (canvas as any).initialAngle = Math.atan2(mouseY - pivotY, mouseX - pivotX);

        return;
      }

      if (appState.isAddingMarker && imageObjRef.current) {
        if (opt.target && opt.target.name === 'marker') return;

        const pointer = canvas.getPointer(opt.e);
        const img = imageObjRef.current;

        // img.left and img.top are the center of the image on the canvas
        const imgCenterX = img.left || 0;
        const imgCenterY = img.top || 0;

        // Translate pointer to be relative to the center of the image
        const px = pointer.x - imgCenterX;
        const py = pointer.y - imgCenterY;

        // Un-rotate the coordinates back to 0 degrees to find the original spot
        const rad = -currentRot * (Math.PI / 180);
        const rx = px * Math.cos(rad) - py * Math.sin(rad);
        const ry = px * Math.sin(rad) + py * Math.cos(rad);

        // Scale down to original image resolution and translate to top-left origin
        const unscaledX = rx / (img.scaleX || 1);
        const unscaledY = ry / (img.scaleY || 1);

        const originalWidth = img.width || 0;
        const originalHeight = img.height || 0;

        const x = unscaledX + originalWidth / 2;
        const y = unscaledY + originalHeight / 2;

        // Check if click is inside image bounds
        if (x >= 0 && x <= originalWidth && y >= 0 && y <= originalHeight) {
          const allMarkers = [...appState.image1.markers, ...appState.image2.markers];
          const nextNum = allMarkers.length + 1;

          const newMarker: Marker = {
            id: Date.now().toString(),
            x,
            y,
            label: `M${nextNum}`
          };
          appState.addMarker(imageIndex, newMarker);
        }
      } else if (appState.isDrawingRect && imageObjRef.current) {
        if (opt.target && (opt.target.name === 'marker' || opt.target.name === 'rectangle')) return;

        const pointer = canvas.getPointer(opt.e);
        const img = imageObjRef.current;

        const imgCenterX = img.left || 0;
        const imgCenterY = img.top || 0;

        const px = pointer.x - imgCenterX;
        const py = pointer.y - imgCenterY;

        const rad = -currentRot * (Math.PI / 180);
        const rx = px * Math.cos(rad) - py * Math.sin(rad);
        const ry = px * Math.sin(rad) + py * Math.cos(rad);

        const unscaledX = rx / (img.scaleX || 1);
        const unscaledY = ry / (img.scaleY || 1);

        const originalWidth = img.width || 0;
        const originalHeight = img.height || 0;

        const x = unscaledX + originalWidth / 2;
        const y = unscaledY + originalHeight / 2;

        if (x >= 0 && x <= originalWidth && y >= 0 && y <= originalHeight) {
          (canvas as any).isDrawingRectActive = true;
          (canvas as any).rectStartX = pointer.x;
          (canvas as any).rectStartY = pointer.y;

          const tempRect = new fabric.Rect({
            left: pointer.x,
            top: pointer.y,
            width: 0,
            height: 0,
            fill: 'rgba(29, 185, 84, 0.15)',
            stroke: '#1db954',
            strokeWidth: imageIndex === 1 ? appState.rectBorderSize1 : appState.rectBorderSize2,
            selectable: false,
            evented: false,
            originX: 'left',
            originY: 'top',
          });
          canvas.add(tempRect);
          (canvas as any).activeTempRect = tempRect;
        }
      } else if (evt.altKey || opt.e.button === 0) { // Allow drag
        if (!appState.isAddingMarker && !appState.isDrawingRect) {
          if (opt.target && (opt.target.name === 'marker' || opt.target.name === 'rectangle')) return;

          (canvas as any).isDragging = true;
          canvas.selection = false;
          (canvas as any).lastPosX = evt.clientX;
          (canvas as any).lastPosY = evt.clientY;
        }
      }
    });

    canvas.on('mouse:move', (opt) => {
      if ((canvas as any).isDrawingRectActive && (canvas as any).activeTempRect) {
        const pointer = canvas.getPointer(opt.e);
        const startX = (canvas as any).rectStartX;
        const startY = (canvas as any).rectStartY;

        const x = Math.min(pointer.x, startX);
        const y = Math.min(pointer.y, startY);
        const w = Math.abs(pointer.x - startX);
        const h = Math.abs(pointer.y - startY);

        (canvas as any).activeTempRect.set({
          left: x,
          top: y,
          width: w,
          height: h,
        });
        canvas.requestRenderAll();
        return;
      }

      if ((canvas as any).isRotating) {
        const e = opt.e as MouseEvent;
        const rect = canvas.getElement().getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const vpt = canvas.viewportTransform!;
        const cx = canvas.getWidth() / 2;
        const cy = canvas.getHeight() / 2;

        const pivotX = cx * canvas.getZoom() + vpt[4];
        const pivotY = cy * canvas.getZoom() + vpt[5];

        const currentAngle = Math.atan2(mouseY - pivotY, mouseX - pivotX);
        let deltaTheta = (currentAngle - (canvas as any).initialAngle) * (180 / Math.PI);

        if (deltaTheta > 180) deltaTheta -= 360;
        if (deltaTheta < -180) deltaTheta += 360;

        let newRot = (canvas as any).initialRotation + deltaTheta;
        if (newRot > 180) newRot -= 360;
        if (newRot < -180) newRot += 360;

        const st = useAppStore.getState();
        st.updatePanZoom(imageIndex, canvas.getZoom(), vpt[4], vpt[5], newRot);

        // Update visually immediately for smoothness
        if (imageObjRef.current) {
          imageObjRef.current.set({ angle: newRot });
          canvas.requestRenderAll();
        }
      } else if ((canvas as any).isDragging) {
        const e = opt.e as MouseEvent;
        const vpt = canvas.viewportTransform!;
        vpt[4] += e.clientX - (canvas as any).lastPosX;
        vpt[5] += e.clientY - (canvas as any).lastPosY;
        canvas.requestRenderAll();
        (canvas as any).lastPosX = e.clientX;
        (canvas as any).lastPosY = e.clientY;

        const st = useAppStore.getState();
        st.updatePanZoom(imageIndex, canvas.getZoom(), vpt[4], vpt[5], imageIndex === 1 ? (st.image1.rotation || 0) : (st.image2.rotation || 0));
      }
    });

    canvas.on('mouse:up', (opt) => {
      if ((canvas as any).isDrawingRectActive) {
        (canvas as any).isDrawingRectActive = false;
        const tempRect = (canvas as any).activeTempRect;
        if (tempRect) {
          canvas.remove(tempRect);
          (canvas as any).activeTempRect = null;

          const pointer = canvas.getPointer(opt.e);
          const startX = (canvas as any).rectStartX;
          const startY = (canvas as any).rectStartY;

          // Convert corners to un-rotated image coordinates
          const img = imageObjRef.current;
          if (img) {
            const imgCenterX = img.left || 0;
            const imgCenterY = img.top || 0;
            const appState = useAppStore.getState();
            const currentState = imageIndex === 1 ? appState.image1 : appState.image2;
            const currentRot = currentState.rotation || 0;
            const rad = -currentRot * (Math.PI / 180);

            const getImgCoords = (cx: number, cy: number) => {
              const px = cx - imgCenterX;
              const py = cy - imgCenterY;
              const rx = px * Math.cos(rad) - py * Math.sin(rad);
              const ry = px * Math.sin(rad) + py * Math.cos(rad);
              const unscaledX = rx / (img.scaleX || 1);
              const unscaledY = ry / (img.scaleY || 1);
              return {
                x: unscaledX + (img.width || 0) / 2,
                y: unscaledY + (img.height || 0) / 2,
              };
            };

            const pStart = getImgCoords(startX, startY);
            const pEnd = getImgCoords(pointer.x, pointer.y);

            const originalWidth = img.width || 0;
            const originalHeight = img.height || 0;

            const x1 = Math.max(0, Math.min(originalWidth, pStart.x));
            const y1 = Math.max(0, Math.min(originalHeight, pStart.y));
            const x2 = Math.max(0, Math.min(originalWidth, pEnd.x));
            const y2 = Math.max(0, Math.min(originalHeight, pEnd.y));

            const imgX = Math.min(x1, x2);
            const imgY = Math.min(y1, y2);
            const imgW = Math.abs(x1 - x2);
            const imgH = Math.abs(y1 - y2);

            // Minimum 5px on the image to place a rectangle
            if (imgW > 5 && imgH > 5) {
              const allRects = [...appState.image1.rectangles, ...appState.image2.rectangles];
              const nextNum = allRects.length + 1;

              const newRect = {
                id: Date.now().toString(),
                x: imgX,
                y: imgY,
                width: imgW,
                height: imgH,
                label: `R${nextNum}`,
              };
              appState.addRectangle(imageIndex, newRect);
            }
          }
        }
      }

      if (!canvas.viewportTransform) return;
      canvas.setViewportTransform(canvas.viewportTransform);
      (canvas as any).isDragging = false;
      (canvas as any).isRotating = false;
      canvas.selection = true;
    });

    canvas.on('mouse:wheel', (opt) => {
      const e = opt.e as WheelEvent;
      e.preventDefault();
      e.stopPropagation();

      const st = useAppStore.getState();
      const currentState = imageIndex === 1 ? st.image1 : st.image2;

      if (e.shiftKey) {
        // Rotate around mouse
        const delta = e.deltaY;
        const deltaTheta = delta * 0.1; // 0.1 degrees per scroll unit

        let newRot = (currentState.rotation || 0) + deltaTheta;
        if (newRot > 180) newRot -= 360;
        if (newRot < -180) newRot += 360;

        const vpt = canvas.viewportTransform!;
        const cx = canvas.getWidth() / 2;
        const cy = canvas.getHeight() / 2;
        const pivotX = cx * canvas.getZoom() + vpt[4];
        const pivotY = cy * canvas.getZoom() + vpt[5];

        const rect = canvas.getElement().getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const Vx = mouseX - pivotX;
        const Vy = mouseY - pivotY;

        const rad = deltaTheta * (Math.PI / 180);
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const VprimeX = Vx * cos - Vy * sin;
        const VprimeY = Vx * sin + Vy * cos;

        const newPanX = vpt[4] + (Vx - VprimeX);
        const newPanY = vpt[5] + (Vy - VprimeY);

        st.updatePanZoom(imageIndex, canvas.getZoom(), newPanX, newPanY, newRot);
      } else {
        // Zoom around mouse
        const delta = e.deltaY;
        let zoom = canvas.getZoom();
        zoom *= 0.999 ** delta;
        if (zoom > 20) zoom = 20;
        if (zoom < 0.1) zoom = 0.1;

        canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom);

        const vpt = canvas.viewportTransform!;
        st.updatePanZoom(imageIndex, canvas.getZoom(), vpt[4], vpt[5], currentState.rotation || 0);
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) return;

      const active = fabricRef.current?.getActiveObject();
      if (active) {
        if ((active as any).name === 'marker') {
          const markerId = (active as any).data?.markerId;
          if (markerId) {
            useAppStore.getState().removeMarker(markerId);
          }
        } else if ((active as any).name === 'rectangle') {
          const rectId = (active as any).data?.rectangleId;
          if (rectId) {
            useAppStore.getState().removeRectangle(rectId);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      canvas.dispose();
      fabricRef.current = null;
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [imageIndex]); // Only run once on mount

  // Handle Resize
  useEffect(() => {
    if (!fabricRef.current) return;
    const canvas = fabricRef.current;

    const oldWidth = canvas.getWidth();
    const oldHeight = canvas.getHeight();

    canvas.setWidth(width);
    canvas.setHeight(height);

    // Recenter image if loaded
    if (imageObjRef.current) {
      const img = imageObjRef.current;
      const oldFitScale = img.scaleX || 1;
      const newFitScale = Math.min(width / img.width!, height / img.height!);

      // Keep whatever image-native point was at screen-center still at
      // screen-center after the resize, instead of snapping back to a raw
      // pixel pan/zoom computed for the old canvas size. Mirrors the
      // rotate/un-rotate convention used for marker placement below.
      const vpt = canvas.viewportTransform!;
      const zoom = vpt[0];
      let newPanX = vpt[4];
      let newPanY = vpt[5];

      if (oldWidth > 0 && oldHeight > 0) {
        const worldX = (oldWidth / 2 - vpt[4]) / zoom;
        const worldY = (oldHeight / 2 - vpt[5]) / zoom;

        const rx = worldX - oldWidth / 2;
        const ry = worldY - oldHeight / 2;

        const unRad = -safeRotation * (Math.PI / 180);
        const px = (rx * Math.cos(unRad) - ry * Math.sin(unRad)) / oldFitScale;
        const py = (rx * Math.sin(unRad) + ry * Math.cos(unRad)) / oldFitScale;

        const rad = safeRotation * (Math.PI / 180);
        const sx = px * newFitScale;
        const sy = py * newFitScale;
        const newRx = sx * Math.cos(rad) - sy * Math.sin(rad);
        const newRy = sx * Math.sin(rad) + sy * Math.cos(rad);

        const newWorldX = width / 2 + newRx;
        const newWorldY = height / 2 + newRy;
        newPanX = width / 2 - zoom * newWorldX;
        newPanY = height / 2 - zoom * newWorldY;
      }

      img.set({
        left: width / 2,
        top: height / 2,
        scaleX: newFitScale,
        scaleY: newFitScale,
      });

      const newVpt = [...vpt];
      newVpt[4] = newPanX;
      newVpt[5] = newPanY;
      canvas.setViewportTransform(newVpt);

      canvas.requestRenderAll();
      setResizeKey(k => k + 1); // Trigger marker re-render after image repositioned

      // Write directly to this image's own state, bypassing syncPanZoom: this is
      // a canvas-local size adaptation, not a user pan/zoom action, and both
      // panels resize independently so routing it through the sync-aware
      // updatePanZoom would let them stomp on each other's pan values.
      useAppStore.setState((s) => {
        const target = imageIndex === 1 ? s.image1 : s.image2;
        const updated = { ...target, panX: newPanX, panY: newPanY };
        return imageIndex === 1 ? { image1: updated } : { image2: updated };
      });
    }
  }, [width, height]);

  // Load image natively to ensure it loads before passing to Fabric
  useEffect(() => {
    if (!fabricRef.current || !state.dataUrl) return;

    const canvas = fabricRef.current;

    const imgElement = new Image();
    imgElement.onload = () => {
      if (!fabricRef.current) return; // Unmounted during load

      const originalWidth = imgElement.naturalWidth;
      const originalHeight = imgElement.naturalHeight;
      originalDimsRef.current = { width: originalWidth, height: originalHeight };

      // Render the image at full resolution so fine detail is preserved for
      // analysis. Marker-coordinate and export math already operate in
      // original-pixel space, which matches the texture 1:1.
      const img = new fabric.Image(imgElement);
      if (imageObjRef.current) {
        canvas.remove(imageObjRef.current);
      }

      const scale = Math.min(width / originalWidth, height / originalHeight);
      useAppStore.getState().updateFitScale(imageIndex, scale);
      img.set({
        originX: 'center',
        originY: 'center',
        left: width / 2,
        top: height / 2,
        scaleX: scale,
        scaleY: scale,
        selectable: false,
        evented: false,
        angle: safeRotation, // Set initial rotation from state
      });

      canvas.add(img);
      canvas.sendToBack(img);
      imageObjRef.current = img;

      // Apply the saved viewport immediately after the image is recreated.
      // This is intentionally done here as well as in the store-sync effect:
      // loading a project can replace an image while the Fabric canvas itself
      // remains mounted, so relying only on the initial canvas transform can
      // leave the image centered and lose its saved position.
      const currentState = useAppStore.getState();
      const loadedState = imageIndex === 1 ? currentState.image1 : currentState.image2;
      const viewportTransform = [...canvas.viewportTransform!];
      viewportTransform[0] = loadedState.zoom;
      viewportTransform[3] = loadedState.zoom;
      viewportTransform[4] = loadedState.panX;
      viewportTransform[5] = loadedState.panY;
      canvas.setViewportTransform(viewportTransform);

      canvas.requestRenderAll();
      setImageLoadedKey(k => k + 1); // Trigger marker rendering
    };
    imgElement.src = state.dataUrl;
  }, [state.dataUrl]);

  // Sync Pan & Zoom & Rotation from store
  useEffect(() => {
    if (!fabricRef.current) return;
    const canvas = fabricRef.current;
    const vpt = canvas.viewportTransform!;
    let changed = false;

    if (vpt[4] !== state.panX || vpt[5] !== state.panY || canvas.getZoom() !== state.zoom) {
      const newVpt = [...canvas.viewportTransform!];
      newVpt[0] = state.zoom;
      newVpt[3] = state.zoom;
      newVpt[4] = state.panX;
      newVpt[5] = state.panY;
      canvas.setViewportTransform(newVpt);
      changed = true;
    }

    if (imageObjRef.current && imageObjRef.current.angle !== safeRotation) {
      // Rotation now perfectly pivots around center because originX/Y are 'center'
      imageObjRef.current.set({
        angle: safeRotation
      });
      changed = true;
    }

    if (changed) {
      canvas.requestRenderAll();
    }
  }, [state.panX, state.panY, state.zoom, safeRotation, imageLoadedKey]);

  // Render Markers
  useEffect(() => {
    if (!fabricRef.current || !imageObjRef.current) return;
    const canvas = fabricRef.current;
    const img = imageObjRef.current;

    // Remove existing markers
    const objects = canvas.getObjects();
    objects.forEach(obj => {
      if (obj.name === 'marker') {
        canvas.remove(obj);
      }
    });

    // Add new markers
    (state.markers || []).forEach(marker => {
      const imgCenterX = img.left || 0;
      const imgCenterY = img.top || 0;

      // marker.x and marker.y are from top-left unscaled image.
      // Convert to center-relative coordinates
      const cx = marker.x - (img.width || 0) / 2;
      const cy = marker.y - (img.height || 0) / 2;

      // Apply scaling
      const px = cx * (img.scaleX || 1);
      const py = cy * (img.scaleY || 1);

      // Apply rotation
      const rad = safeRotation * (Math.PI / 180);
      const rx = px * Math.cos(rad) - py * Math.sin(rad);
      const ry = px * Math.sin(rad) + py * Math.cos(rad);

      // Absolute position on canvas
      const absoluteX = imgCenterX + rx;
      const absoluteY = imgCenterY + ry;

      const markerColor = marker.color || '#ef4444';
      const markerStroke = getComputedStyle(document.documentElement).getPropertyValue('--marker-stroke').trim();
      const circle = new fabric.Circle({
        radius: 0.3 * markerSize,
        fill: markerColor,
        stroke: markerStroke,
        strokeWidth: 0.05 * markerSize,
        left: absoluteX,
        top: absoluteY,
        originX: 'center',
        originY: 'center',
        selectable: true,
        evented: true,
        hasControls: false,
        hasBorders: false,
        hoverCursor: 'move',
        moveCursor: 'move',
        name: 'marker',
        data: { markerId: marker.id },
      });

      circle.on('modified', (e) => {
        const target = e.target;
        if (!target) return;

        const rx = target.left! - imgCenterX;
        const ry = target.top! - imgCenterY;

        const un_rad = -safeRotation * (Math.PI / 180);
        const px = rx * Math.cos(un_rad) - ry * Math.sin(un_rad);
        const py = rx * Math.sin(un_rad) + ry * Math.cos(un_rad);

        const cx = px / (img.scaleX || 1);
        const cy = py / (img.scaleY || 1);

        const x = cx + (img.width || 0) / 2;
        const y = cy + (img.height || 0) / 2;

        useAppStore.getState().updateMarkerPosition(imageIndex, marker.id, x, y);
      });

      canvas.add(circle);
    });

    canvas.requestRenderAll();
  }, [state.markers, state.dataUrl, safeRotation, imageLoadedKey, width, height, resizeKey, markerSize]);

  // Handle snapping to marker
  useEffect(() => {
    const handleCenterMarker = (e: Event) => {
      const customEvent = e as CustomEvent<{ id: string }>;
      const markerId = customEvent.detail.id;

      const st = useAppStore.getState();
      const currentState = imageIndex === 1 ? st.image1 : st.image2;
      const marker = currentState.markers.find(m => m.id === markerId);

      if (marker && fabricRef.current && imageObjRef.current) {
        const canvas = fabricRef.current;
        const img = imageObjRef.current;

        const imgCenterX = img.left || 0;
        const imgCenterY = img.top || 0;

        const cx = marker.x - (img.width || 0) / 2;
        const cy = marker.y - (img.height || 0) / 2;

        const px = cx * (img.scaleX || 1);
        const py = cy * (img.scaleY || 1);

        const rad = safeRotation * (Math.PI / 180);
        const rx = px * Math.cos(rad) - py * Math.sin(rad);
        const ry = px * Math.sin(rad) + py * Math.cos(rad);

        const absoluteX = imgCenterX + rx;
        const absoluteY = imgCenterY + ry;

        const currentZoom = canvas.getZoom();
        const targetZoom = Math.max(currentZoom, 4); // Zoom to 4x, or keep current if higher

        const newPanX = (width / 2) - absoluteX * targetZoom;
        const newPanY = (height / 2) - absoluteY * targetZoom;

        st.updatePanZoom(imageIndex, targetZoom, newPanX, newPanY, safeRotation);
      }
    };

    window.addEventListener('center-marker', handleCenterMarker);
    return () => {
      window.removeEventListener('center-marker', handleCenterMarker);
    };
  }, [imageIndex, width, height, safeRotation]);

  // Render Rectangles
  useEffect(() => {
    if (!fabricRef.current || !imageObjRef.current) return;
    const canvas = fabricRef.current;
    const img = imageObjRef.current;

    // Remove existing rectangles and labels
    const objects = canvas.getObjects();
    objects.forEach(obj => {
      if (obj.name === 'rectangle' || obj.name === 'rectangle-label') {
        canvas.remove(obj);
      }
    });

    const imgCenterX = img.left || 0;
    const imgCenterY = img.top || 0;
    const rad = safeRotation * (Math.PI / 180);

    // Add rectangles
    (state.rectangles || []).forEach(rectangle => {
      // Find absolute canvas position of rectangle's top-left corner
      const cx = rectangle.x - (img.width || 0) / 2;
      const cy = rectangle.y - (img.height || 0) / 2;
      const px = cx * (img.scaleX || 1);
      const py = cy * (img.scaleY || 1);
      const rx = px * Math.cos(rad) - py * Math.sin(rad);
      const ry = px * Math.sin(rad) + py * Math.cos(rad);
      const absoluteX = imgCenterX + rx;
      const absoluteY = imgCenterY + ry;

      const rectColor = rectangle.color || '#1db954';
      const rectAngle = safeRotation + (rectangle.rotation || 0);
      const rect = new fabric.Rect({
        left: absoluteX,
        top: absoluteY,
        width: rectangle.width * (img.scaleX || 1),
        height: rectangle.height * (img.scaleY || 1),
        fill: 'rgba(0, 0, 0, 0)',
        stroke: rectColor,
        strokeWidth: rectBorderSize,
        originX: 'left',
        originY: 'top',
        angle: rectAngle,
        selectable: true,
        evented: true,
        hasControls: true,
        hasBorders: true,
        lockRotation: false,
        cornerColor: rectColor,
        cornerSize: 8,
        transparentCorners: false,
        hoverCursor: 'move',
        name: 'rectangle',
        data: { rectangleId: rectangle.id },
      });

      // Update position and rotation on drag/scale/rotate modified
      rect.on('modified', (e) => {
        const target = e.target;
        if (!target) return;

        // target.left and target.top are the new canvas coordinates of the top-left corner
        const rx = target.left! - imgCenterX;
        const ry = target.top! - imgCenterY;

        const un_rad = -safeRotation * (Math.PI / 180);
        const px = rx * Math.cos(un_rad) - ry * Math.sin(un_rad);
        const py = rx * Math.sin(un_rad) + ry * Math.cos(un_rad);

        const cx = px / (img.scaleX || 1);
        const cy = py / (img.scaleY || 1);

        const x = cx + (img.width || 0) / 2;
        const y = cy + (img.height || 0) / 2;

        const width = (target.width! * target.scaleX!) / (img.scaleX || 1);
        const height = (target.height! * target.scaleY!) / (img.scaleY || 1);
        const relativeRotation = target.angle! - safeRotation;

        useAppStore.getState().updateRectanglePosition(imageIndex, rectangle.id, x, y, width, height, relativeRotation);
      });

      canvas.add(rect);

      // Label positioning
      // Offset by 25 pixels above top-left corner, in rotated coordinates of the rectangle
      const labelOffset = -25;
      const rectRad = rectAngle * (Math.PI / 180);
      const labelLeft = absoluteX - labelOffset * Math.sin(rectRad);
      const labelTop = absoluteY + labelOffset * Math.cos(rectRad);

      const labelText = new fabric.Text(rectangle.label || '', {
        left: labelLeft,
        top: labelTop,
        fontSize: 14 * markerSize,
        fill: rectColor,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        padding: 4,
        originX: 'left',
        originY: 'top',
        selectable: false,
        evented: false,
        angle: rectAngle,
        name: 'rectangle-label',
      });

      canvas.add(labelText);
    });

    canvas.requestRenderAll();
  }, [state.rectangles, state.dataUrl, safeRotation, imageLoadedKey, width, height, resizeKey, markerSize, rectBorderSize]);

  // Handle snapping to rectangle
  useEffect(() => {
    const handleCenterRectangle = (e: Event) => {
      const customEvent = e as CustomEvent<{ id: string }>;
      const rectId = customEvent.detail.id;

      const st = useAppStore.getState();
      const currentState = imageIndex === 1 ? st.image1 : st.image2;
      const rect = currentState.rectangles.find(r => r.id === rectId);

      if (rect && fabricRef.current && imageObjRef.current) {
        const canvas = fabricRef.current;
        const img = imageObjRef.current;

        const imgCenterX = img.left || 0;
        const imgCenterY = img.top || 0;

        // Center point of the rectangle in unscaled image coordinates
        const centerX = rect.x + rect.width / 2;
        const centerY = rect.y + rect.height / 2;

        const cx = centerX - (img.width || 0) / 2;
        const cy = centerY - (img.height || 0) / 2;

        const px = cx * (img.scaleX || 1);
        const py = cy * (img.scaleY || 1);

        const rad = safeRotation * (Math.PI / 180);
        const rx = px * Math.cos(rad) - py * Math.sin(rad);
        const ry = px * Math.sin(rad) + py * Math.cos(rad);

        const absoluteX = imgCenterX + rx;
        const absoluteY = imgCenterY + ry;

        const currentZoom = canvas.getZoom();
        const targetZoom = Math.max(currentZoom, 2); // Zoom to 2x, or keep current if higher

        const newPanX = (width / 2) - absoluteX * targetZoom;
        const newPanY = (height / 2) - absoluteY * targetZoom;

        st.updatePanZoom(imageIndex, targetZoom, newPanX, newPanY, safeRotation);
      }
    };

    window.addEventListener('center-rectangle', handleCenterRectangle);
    return () => {
      window.removeEventListener('center-rectangle', handleCenterRectangle);
    };
  }, [imageIndex, width, height, safeRotation]);

  return (
    <div
      ref={containerRef}
      style={{ filter: `brightness(${state.brightness ?? 100}%) contrast(${state.contrast ?? 100}%)` }}
      className={`relative rounded-lg border border-line overflow-hidden ${(isAddingMarker || isDrawingRect) ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
    />
  );
};
