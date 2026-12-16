// Add media to public/photos, then list each filename here.
// Caption and alt are optional; omitted text is derived from the filename.
export type GalleryItem = {
  filename: string;
  type?: "photo" | "video";
  poster?: string;
  caption?: string;
  alt?: string;
};

export const galleryPhotos: GalleryItem[] = [
  { filename: "IMG_7532.mp4", type: "video", poster: "IMG_7532-poster.webp" },
  { filename: "IMG_7424.webp" },
  { filename: "IMG_6586.webp" },
];
