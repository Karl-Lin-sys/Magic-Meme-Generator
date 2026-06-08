export interface MemeCaption {
  top: string;
  bottom: string;
}

export interface MemeTemplate {
  id: string;
  name: string;
  url: string;
}

export const TEMPLATES: MemeTemplate[] = [
  {
    id: "distracted-bf",
    name: "Distracted Boyfriend",
    url: "https://i.imgflip.com/1ur9b0.jpg"
  },
  {
    id: "drake",
    name: "Drake Hotline Bling",
    url: "https://i.imgflip.com/30b1gx.jpg"
  },
  {
    id: "two-buttons",
    name: "Two Buttons",
    url: "https://i.imgflip.com/1g8my4.jpg"
  },
  {
    id: "change-my-mind",
    name: "Change My Mind",
    url: "https://i.imgflip.com/24y43o.jpg"
  },
  {
    id: "disaster-girl",
    name: "Disaster Girl",
    url: "https://i.imgflip.com/23ls.jpg"
  }
];
