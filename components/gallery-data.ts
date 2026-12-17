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
  { filename: "IMG_7424.webp", caption: "Blue sky over the river", alt: "Blue sky, hills, and a river beyond the campus" },
  { filename: "IMG_7423.webp", caption: "Clouds over the campus", alt: "Clouds over the campus buildings, hills, and river" },
  { filename: "IMG_7559.webp", caption: "Sunset over the hills", alt: "Orange sunset above the hills and campus" },
  { filename: "IMG_7560.webp", caption: "Evening sky", alt: "Orange evening sky over the hills and trees" },
  { filename: "IMG_7561.webp", caption: "Dusk by the river", alt: "Dusk over the river, trees, and nearby buildings" },
  { filename: "IMG_7643.mp4", type: "video", poster: "IMG_7643-poster.webp", caption: "River view in motion", alt: "Video of the river landscape" },
  { filename: "IMG_7536.webp", caption: "DRISHTI AI inauguration", alt: "DRISHTI AI inauguration display at the Indian Railways and IIT Guwahati collaboration event" },
  { filename: "IMG_7532.mp4", type: "video", poster: "IMG_7532-poster.webp", caption: "DRISHTI AI unveiling", alt: "Video of the DRISHTI AI inauguration unveiling" },
];
