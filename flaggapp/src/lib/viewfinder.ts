/**
 * Maps the camera screen's viewfinder onto the photo it takes. The preview fills its view
 * like `cover`, so the photo is scaled up and centred, with its edges cut off.
 */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The viewfinder's box (in view points) as a crop of the photo (in pixels), clamped to the photo. */
export function viewfinderCrop(view: { width: number; height: number }, frame: Box, photo: { width: number; height: number }) {
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const offsetX = (view.width - photo.width * scale) / 2;
  const offsetY = (view.height - photo.height * scale) / 2;
  const originX = Math.max(0, Math.round((frame.x - offsetX) / scale));
  const originY = Math.max(0, Math.round((frame.y - offsetY) / scale));
  return {
    originX,
    originY,
    width: Math.min(photo.width - originX, Math.round(frame.width / scale)),
    height: Math.min(photo.height - originY, Math.round(frame.height / scale)),
  };
}
