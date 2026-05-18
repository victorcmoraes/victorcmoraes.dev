export type LinkItem = {
  label: string;
  description?: string;
  href: string;
  external: boolean;
};

export type SocialIcon = "github" | "linkedin";

export type SocialLinkItem = LinkItem & {
  icon: SocialIcon;
};

export const socialLinks: SocialLinkItem[] = [
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/victor-cmoraes",
    external: true,
    icon: "linkedin",
  },
  {
    label: "GitHub",
    href: "https://github.com/victorcmoraes",
    external: true,
    icon: "github",
  },
];

export const projectLinks: LinkItem[] = [];

export const otherLinks: LinkItem[] = [
  {
    label: "📄 CV (ENG) 🇺🇸",
    href: "/victor-moraes-cv-en.pdf",
    external: false,
  },
  {
    label: "📄 CV (PT) 🇧🇷",
    href: "/victor-moraes-cv-pt.pdf",
    external: false,
  },
];

export type LinksPageData = {
  socialLinks: SocialLinkItem[];
  projectLinks: LinkItem[];
  otherLinks: LinkItem[];
};

export const linkedinLinksPage: LinksPageData = {
  socialLinks,
  projectLinks,
  otherLinks,
};

export const socialLinksPage: LinksPageData = {
  socialLinks,
  projectLinks,
  otherLinks,
};
