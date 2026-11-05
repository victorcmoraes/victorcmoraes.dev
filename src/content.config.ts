import { defineCollection, z } from "astro:content";

const blog = defineCollection({
	type: "content",
	// loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		date: z.coerce.date(),
		draft: z.boolean().optional(),
	}),
});

const work = defineCollection({
	type: "content",
	schema: z.object({
		company: z.string(),
		role: z.string(),
		location: z.string(),
		dateStart: z.coerce.date(),
		dateEnd: z.union([z.coerce.date(), z.string()]),
		type: z.string().optional(),
		highlights: z.array(z.string()).min(1),
		tools: z.array(z.string()).optional(),
	}),
});

const skills = defineCollection({
	type: "content",
	schema: z.object({
		category: z.string(),
		order: z.number().optional(),
		items: z.array(z.string()).min(1),
	}),
});

const projects = defineCollection({
	type: "content",
	schema: z.object({
		title: z.string(),
		description: z.string(),
		date: z.coerce.date(),
		draft: z.boolean().optional(),
		demoURL: z.string().optional(),
		repoURL: z.string().optional(),
		// "case" = case study of real work (often private code); "project" = public repository.
		kind: z.enum(["case", "project"]).default("project"),
		// Shown on the page when the code cannot be linked.
		repoNote: z.string().optional(),
		stack: z.array(z.string()).optional(),
		// Resume fields: the PDF generator reads these, so the CV and the site share one source.
		cvOrder: z.number().optional(),
		cvTitle: z.string().optional(),
		cvTitlePt: z.string().optional(),
		cvBullets: z.array(z.string()).optional(),
		cvBulletsPt: z.array(z.string()).optional(),
	}),
});

const education = defineCollection({
	type: "content",
	schema: z.object({
		institution: z.string(),
		location: z.string(),
		degree: z.string(),
		dateStart: z.coerce.date(),
		dateEnd: z.union([z.coerce.date(), z.string()]),
		highlights: z.array(z.string()).optional(),
	}),
});

export const collections = { blog, work, skills, projects, education };
