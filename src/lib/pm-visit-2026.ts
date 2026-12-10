import type { Felicitation } from "@/lib/felicitations";

export interface PmVisitPhoto extends Felicitation {
  /** Pixel size of the image file, used to fit it inside the hero box. */
  width: number;
  height: number;
}

// Hon'ble Prime Minister Shri Narendra Modi at Prashanti Kutiram (2026):
// Golden Jubilee Celebrations of Prashanti Kutiram & Birth Centenary
// Commemoration of Manananeeya H. V. Sheshadri Ji.
// Shared by the hero photo phase and the Felicitations gallery.
export const PM_VISIT_2026: PmVisitPhoto[] = [
  {
    src: "/felicitations/pm-modi-2026-1.webp",
    caption: "2026 – Hon'ble Prime Minister Shri Narendra Modi felicitated at the Golden Jubilee of Prashanti Kutiram",
    width: 1600,
    height: 1012,
  },
  {
    src: "/felicitations/pm-modi-2026-2.webp",
    caption: "2026 – PM Shri Narendra Modi pays floral tribute to Manananeeya H. V. Sheshadri Ji",
    width: 770,
    height: 630,
  },
  {
    src: "/felicitations/pm-modi-2026-3.webp",
    caption: "2026 – PM Shri Narendra Modi releases a commemorative publication at Prashanti Kutiram",
    width: 1600,
    height: 1025,
  },
];
