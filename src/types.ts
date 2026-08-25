export interface Marker {
  id: string;
  x: number;
  y: number;
  label: string;
  color?: string;
}

export interface Rectangle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  color?: string;
  rotation?: number;
}

export interface ImageState {
  file: File | null;
  dataUrl: string | null;
  markers: Marker[];
  rectangles: Rectangle[];
  zoom: number;
  panX: number;
  panY: number;
  rotation: number;
  brightness: number;
  contrast: number;
  fitScale: number; // scale applied to fit the image into the canvas viewport
}

