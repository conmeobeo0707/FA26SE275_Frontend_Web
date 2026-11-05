export const MediaType = {
  Image: "IMAGE",
  Video: "VIDEO",
} as const;

export type MediaType = (typeof MediaType)[keyof typeof MediaType];

export const MediaStatus = {
  Temp: "TEMP",
  Attached: "ATTACHED",
  Deleting: "DELETING",
} as const;

export type MediaStatus = (typeof MediaStatus)[keyof typeof MediaStatus];

export interface Media {
  id: string;
  url: string;
  type: MediaType;
  status: MediaStatus;
}
