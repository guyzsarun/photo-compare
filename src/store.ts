import { create } from 'zustand';
import { ImageState, Marker, Rectangle } from './types';
import { trackEvent } from './analytics';

interface AppState {
  image1: ImageState;
  image2: ImageState;
  isAddingMarker: boolean;
  isDrawingRect: boolean;
  syncPanZoom: boolean; // Now syncs pan, zoom, and rotate
  focusedImage: 1 | 2 | null; // when set, only this image is shown
  markerPanelCollapsed: boolean;
  markerSize1: number;
  markerSize2: number;
  rectBorderSize1: number;
  rectBorderSize2: number;
  projectFileHandle: any;

  setImage1File: (file: File, dataUrl: string) => void;
  setImage2File: (file: File, dataUrl: string) => void;
  setProjectFileHandle: (handle: any) => void;

  toggleAddingMarker: () => void;
  toggleDrawingRect: () => void;
  toggleSyncPanZoom: () => void;
  toggleFocusImage: (imageIndex: 1 | 2) => void;
  setMarkerPanelCollapsed: (collapsed: boolean) => void;
  setMarkerSize: (imageIndex: 1 | 2, size: number) => void;
  setRectBorderSize: (imageIndex: 1 | 2, size: number) => void;

  addMarker: (imageIndex: 1 | 2, marker: Marker) => void;
  removeMarker: (id: string) => void;
  updateMarkerLabel: (id: string, label: string) => void;
  updateMarkerColor: (id: string, color: string) => void;
  updateMarkerPosition: (imageIndex: 1 | 2, id: string, x: number, y: number) => void;

  addRectangle: (imageIndex: 1 | 2, rectangle: Rectangle) => void;
  removeRectangle: (id: string) => void;
  updateRectangleLabel: (id: string, label: string) => void;
  updateRectangleColor: (id: string, color: string) => void;
  updateRectanglePosition: (imageIndex: 1 | 2, id: string, x: number, y: number, width: number, height: number, rotation?: number) => void;

  updatePanZoom: (imageIndex: 1 | 2, zoom: number, panX: number, panY: number, rotation: number) => void;
  updateFilters: (imageIndex: 1 | 2, brightness: number, contrast: number) => void;
  updateFitScale: (imageIndex: 1 | 2, fitScale: number) => void;
  resetPanZoom: () => void;
  clearImages: () => void;
  clearMarkers: () => void;
  clearRectangles: () => void;
}

const initialImageState: ImageState = {
  file: null,
  dataUrl: null,
  markers: [],
  rectangles: [],
  zoom: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
  brightness: 100, // percentage for CSS filter
  contrast: 100, // percentage for CSS filter
  fitScale: 1,
};

export const useAppStore = create<AppState>((set) => ({
  image1: { ...initialImageState },
  image2: { ...initialImageState },
  isAddingMarker: false,
  isDrawingRect: false,
  syncPanZoom: false, // Default to independent, per user request
  focusedImage: null,
  markerPanelCollapsed: false,
  markerSize1: 1,
  markerSize2: 1,
  rectBorderSize1: 2,
  rectBorderSize2: 2,
  projectFileHandle: null,

  setImage1File: (file, dataUrl) => {
    set((state) => ({ image1: { ...state.image1, file, dataUrl, markers: [], rectangles: [] } }));
    trackEvent('image_upload', { slot: 'reference' });
  },
  setImage2File: (file, dataUrl) => {
    set((state) => ({ image2: { ...state.image2, file, dataUrl, markers: [], rectangles: [] } }));
    trackEvent('image_upload', { slot: 'comparison' });
  },
  setProjectFileHandle: (handle) => set({ projectFileHandle: handle }),

  toggleAddingMarker: () => set((state) => ({
    isAddingMarker: !state.isAddingMarker,
    isDrawingRect: state.isAddingMarker ? state.isDrawingRect : false
  })),
  toggleDrawingRect: () => set((state) => ({
    isDrawingRect: !state.isDrawingRect,
    isAddingMarker: state.isDrawingRect ? state.isAddingMarker : false
  })),
  toggleSyncPanZoom: () => set((state) => ({ syncPanZoom: !state.syncPanZoom })),
  toggleFocusImage: (imageIndex) => set((state) => ({ focusedImage: state.focusedImage === imageIndex ? null : imageIndex })),
  setMarkerPanelCollapsed: (collapsed) => set({ markerPanelCollapsed: collapsed }),
  setMarkerSize: (imageIndex, size) => {
    if (!Number.isFinite(size) || size <= 0) return;
    set(imageIndex === 1 ? { markerSize1: size } : { markerSize2: size });
  },
  setRectBorderSize: (imageIndex, size) => set(imageIndex === 1 ? { rectBorderSize1: size } : { rectBorderSize2: size }),

  addMarker: (imageIndex, marker) => {
    set((state) => {
      if (imageIndex === 1) {
        return { image1: { ...state.image1, markers: [...state.image1.markers, marker] } };
      } else {
        return { image2: { ...state.image2, markers: [...state.image2.markers, marker] } };
      }
    });
    trackEvent('marker_added', { slot: imageIndex === 1 ? 'reference' : 'comparison' });
  },

  removeMarker: (id) => set((state) => ({
    image1: { ...state.image1, markers: state.image1.markers.filter(m => m.id !== id) },
    image2: { ...state.image2, markers: state.image2.markers.filter(m => m.id !== id) },
  })),

  updateMarkerLabel: (id, label) => set((state) => ({
    image1: { ...state.image1, markers: state.image1.markers.map(m => m.id === id ? { ...m, label } : m) },
    image2: { ...state.image2, markers: state.image2.markers.map(m => m.id === id ? { ...m, label } : m) },
  })),

  updateMarkerColor: (id, color) => set((state) => ({
    image1: { ...state.image1, markers: state.image1.markers.map(m => m.id === id ? { ...m, color } : m) },
    image2: { ...state.image2, markers: state.image2.markers.map(m => m.id === id ? { ...m, color } : m) },
  })),

  updateMarkerPosition: (imageIndex, id, x, y) => set((state) => {
    if (imageIndex === 1) {
      return { image1: { ...state.image1, markers: state.image1.markers.map(m => m.id === id ? { ...m, x, y } : m) } };
    } else {
      return { image2: { ...state.image2, markers: state.image2.markers.map(m => m.id === id ? { ...m, x, y } : m) } };
    }
  }),

  addRectangle: (imageIndex, rectangle) => {
    set((state) => {
      if (imageIndex === 1) {
        return { image1: { ...state.image1, rectangles: [...state.image1.rectangles, rectangle] } };
      } else {
        return { image2: { ...state.image2, rectangles: [...state.image2.rectangles, rectangle] } };
      }
    });
    trackEvent('area_added', { slot: imageIndex === 1 ? 'reference' : 'comparison' });
  },

  removeRectangle: (id) => set((state) => ({
    image1: { ...state.image1, rectangles: state.image1.rectangles.filter(r => r.id !== id) },
    image2: { ...state.image2, rectangles: state.image2.rectangles.filter(r => r.id !== id) },
  })),

  updateRectangleLabel: (id, label) => set((state) => ({
    image1: { ...state.image1, rectangles: state.image1.rectangles.map(r => r.id === id ? { ...r, label } : r) },
    image2: { ...state.image2, rectangles: state.image2.rectangles.map(r => r.id === id ? { ...r, label } : r) },
  })),

  updateRectangleColor: (id, color) => set((state) => ({
    image1: { ...state.image1, rectangles: state.image1.rectangles.map(r => r.id === id ? { ...r, color } : r) },
    image2: { ...state.image2, rectangles: state.image2.rectangles.map(r => r.id === id ? { ...r, color } : r) },
  })),

  updateRectanglePosition: (imageIndex, id, x, y, width, height, rotation) => set((state) => {
    if (imageIndex === 1) {
      return { image1: { ...state.image1, rectangles: state.image1.rectangles.map(r => r.id === id ? { ...r, x, y, width, height, rotation } : r) } };
    } else {
      return { image2: { ...state.image2, rectangles: state.image2.rectangles.map(r => r.id === id ? { ...r, x, y, width, height, rotation } : r) } };
    }
  }),

  updatePanZoom: (imageIndex, zoom, panX, panY, rotation) => set((state) => {
    if (state.syncPanZoom) {
      return {
        image1: { ...state.image1, zoom, panX, panY, rotation },
        image2: { ...state.image2, zoom, panX, panY, rotation },
      };
    } else {
      if (imageIndex === 1) {
        return { image1: { ...state.image1, zoom, panX, panY, rotation } };
      } else {
        return { image2: { ...state.image2, zoom, panX, panY, rotation } };
      }
    }
  }),

  updateFilters: (imageIndex, brightness, contrast) => set((state) => {
    if (imageIndex === 1) {
      return { image1: { ...state.image1, brightness, contrast } };
    } else {
      return { image2: { ...state.image2, brightness, contrast } };
    }
  }),

  updateFitScale: (imageIndex, fitScale) => set((state) => {
    if (imageIndex === 1) {
      return { image1: { ...state.image1, fitScale } };
    } else {
      return { image2: { ...state.image2, fitScale } };
    }
  }),

  resetPanZoom: () => set((state) => ({
    image1: { ...state.image1, zoom: 1, panX: 0, panY: 0, rotation: 0, brightness: 100, contrast: 100 },
    image2: { ...state.image2, zoom: 1, panX: 0, panY: 0, rotation: 0, brightness: 100, contrast: 100 },
  })),

  clearImages: () => set({ image1: { ...initialImageState }, image2: { ...initialImageState }, projectFileHandle: null }),

  clearMarkers: () => set((state) => ({
    image1: { ...state.image1, markers: [] },
    image2: { ...state.image2, markers: [] },
  })),

  clearRectangles: () => set((state) => ({
    image1: { ...state.image1, rectangles: [] },
    image2: { ...state.image2, rectangles: [] },
  })),
}));
