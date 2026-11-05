import type { Metadata, Site, Socials } from "@types";
import cvData from "./data/cv-data.json";

export const SITE: Site = {
  NAME: cvData.PROFILE.NAME,
  EMAIL: cvData.PROFILE.EMAIL,
  NUM_POSTS_ON_HOMEPAGE: 3,
  NUM_WORKS_ON_HOMEPAGE: 2,
  NUM_PROJECTS_ON_HOMEPAGE: 3,
};

export const HOME: Metadata = {
  TITLE: "Home",
  DESCRIPTION:
    "Personal website of Victor de Moraes, a Software Engineer focused on backend systems, API integrations, workflow automation, operational data, and production-ready software.",
};

export const BLOG: Metadata = {
  TITLE: "Blog",
  DESCRIPTION: "Notes on backend systems, integrations, and testing.",
};

export const WORK: Metadata = {
  TITLE: "Work",
  DESCRIPTION: "Where I have worked and what I have done.",
};

export const PROJECTS: Metadata = {
  TITLE: "Projects",
  DESCRIPTION:
    "Case studies of systems I built or worked on, and public projects with their repositories.",
};

export const SOCIALS: Socials = Array.from(Object.entries(cvData.PROFILE.SOCIALS)).map(([key, value]) => ({
  NAME: key.toLowerCase(),
  HREF: value
}));

export const CV_DATA = cvData;
