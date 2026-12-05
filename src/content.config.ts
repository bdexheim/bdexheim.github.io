import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const requiredWhenPublished = <T extends { draft: boolean; status: string }>(fields: (keyof T)[]) =>
  (data: T, ctx: z.RefinementCtx) => {
    if (data.draft || data.status !== 'published') return;
    for (const field of fields) {
      if (data[field] === undefined) {
        ctx.addIssue({ code: 'custom', path: [field as string], message: `${String(field)} is required unless draft: true or status: in-progress` });
      }
    }
  };

const card = <I extends z.ZodType>(image: () => I) => ({
  cardImage: image().optional(),
  cardAlt: z.string().optional(),
  cardFocus: z.string().default('50% 50%'),
  cardFit: z.enum(['cover', 'contain']).default('cover'),
  highlight: z.string().optional(),
  cardSummary: z.string().optional(),
});

const caseStudies = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/case-studies' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        summary: z.string().optional(),
        category: z.string().optional(),
        order: z.number().default(100),
        draft: z.boolean().default(false),
        status: z.enum(['published', 'in-progress']).default('published'),
        meta: z.string().optional(),
        role: z.string().optional(),
        team: z.array(z.string()).default([]),
        timeline: z.string().optional(),
        context: z.string().optional(),
        methods: z.array(z.string()).default([]),
        hero: image().optional(),
        heroAlt: z.string().optional(),
        heroCaption: z.string().optional(),
        heroFit: z.enum(['cover', 'contain']).default('cover'),
        ...card(image),
        outcomes: z.array(z.string()).default([]),
        confidentiality: z.string().optional(),
      })
      .superRefine(requiredWhenPublished(['summary', 'role', 'timeline', 'context', 'hero', 'heroAlt', 'heroCaption'])),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      category: z.string(),
      order: z.number().default(100),
      draft: z.boolean().default(false),
      role: z.string(),
      collaborators: z.array(z.string()).default([]),
      timeline: z.string(),
      methods: z.array(z.string()).default([]),
      hero: image(),
      heroAlt: z.string(),
      heroCaption: z.string().optional(),
      heroFit: z.enum(['cover', 'contain']).default('cover'),
      heroLine: z.boolean().default(false),
      heroTop: z.boolean().default(true),
      course: z.string().optional(),
      listing: z.enum(['projects', 'explorations']).default('projects'),
      year: z.number().optional(),
      ...card(image),
      links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
      external: z.object({ label: z.string(), href: z.url() }).optional(),
      theme: z.enum(['light', 'dark']).default('light'),
      design: z.enum(['current', 'next']).default('current'),
      roleNote: z.string().optional(),
      disclaimer: z.string().optional(),
      notes: z.array(z.string()).default([]),
    }),
});

const explorations = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/explorations' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      year: z.number(),
      order: z.number().default(100),
      draft: z.boolean().default(false),
      hero: image(),
      heroAlt: z.string(),
      heroCaption: z.string().optional(),
      heroFit: z.enum(['cover', 'contain']).default('cover'),
      ...card(image),
      category: z.string().default('Exploration'),
      role: z.string(),
      timeline: z.string(),
      methods: z.array(z.string()).default([]),
      collaborators: z.array(z.string()).default([]),
      links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
      external: z.object({ label: z.string(), href: z.url() }).optional(),
      theme: z.enum(['light', 'dark']).default('light'),
      template: z.enum(['spread', 'story', 'long']).default('spread'),
      metaLine: z.string().optional(),
      description: z.string().optional(),
      heroFocus: z.string().default('50% 50%'),
      secondImage: z
        .object({ src: image(), alt: z.string(), caption: z.string().optional(), line: z.boolean().optional(), fit: z.enum(['cover', 'contain']).default('cover') })
        .optional(),
      steps: z
        .object({ caption: z.string().optional(), items: z.array(z.object({ title: z.string(), text: z.string() })) })
        .optional(),
      gallery: z.array(z.object({ src: image(), alt: z.string(), caption: z.string().optional(), line: z.boolean().optional() })).default([]),
    }),
});

export const collections = { caseStudies, projects, explorations };
