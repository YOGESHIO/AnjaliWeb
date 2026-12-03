import { db } from "@/lib/db";
import { cached, invalidate } from "@/lib/cache";

/**
 * Editable content blocks. Each block declares its fields (used to render the admin
 * form) and default values (used until the admin edits them). Values are stored in
 * the content_blocks table as JSON.
 */

export type FieldDef =
  | { name: string; label: string; type: "text" | "textarea" | "url" | "image" | "video"; help?: string }
  | { name: string; label: string; type: "list"; help?: string }
  | {
      name: string;
      label: string;
      type: "objectList";
      help?: string;
      fields: { name: string; label: string; type: "text" | "textarea" }[];
    };

export type BlockDef = {
  key: string;
  title: string;
  description: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
};

export const CONTENT_BLOCKS = {
  "home.hero": {
    key: "home.hero",
    title: "Homepage – Hero",
    description: "The first section visitors see on the homepage.",
    fields: [
      { name: "eyebrow", label: "Small heading above the headline", type: "text" },
      { name: "headline", label: "Headline", type: "text" },
      { name: "subheadline", label: "Subheadline", type: "textarea" },
      { name: "primaryCta", label: "Primary button label", type: "text" },
      { name: "secondaryCta", label: "Secondary button label", type: "text" },
      { name: "tertiaryCta", label: "Third button label (opens WhatsApp)", type: "text" },
      { name: "portraitUrl", label: "Trainer portrait", type: "image", help: "Portrait photo of Anjali (4:5 ratio works best)." },
      { name: "introVideoUrl", label: "Short introduction video", type: "video", help: "YouTube/Vimeo link or uploaded MP4." },
      { name: "audienceNote", label: "Audience line", type: "text" },
    ],
    defaults: {
      eyebrow: "English Communication & Personality Development",
      headline: "Speak English with Confidence. Lead with Personality.",
      subheadline:
        "Transform your communication, confidence and personality with personalised English coaching and professional development programs led by Anjali – 10+ Years of Training Experience.",
      primaryCta: "Book a Free Demo Class",
      secondaryCta: "Explore Our Programs",
      tertiaryCta: "Talk to Anjali",
      portraitUrl: "",
      introVideoUrl: "",
      audienceNote: "Learners across India and around the world",
    },
  },
  "home.trust": {
    key: "home.trust",
    title: "Homepage – Trust & Experience",
    description: "Short credibility highlights shown under the hero. Do not add unverified numbers.",
    fields: [
      {
        name: "items",
        label: "Highlights",
        type: "objectList",
        fields: [
          { name: "title", label: "Title", type: "text" },
          { name: "description", label: "Description", type: "text" },
        ],
      },
    ],
    defaults: {
      items: [
        { title: "10+ Years", description: "of English & personality training experience" },
        { title: "Personalised Learning", description: "Every plan starts with your goals" },
        { title: "One-to-One Coaching", description: "Focused, private sessions" },
        { title: "Corporate Training", description: "Programs for teams and leaders" },
        { title: "Online & On-Site", description: "Live online worldwide, on-site wherever you need us" },
      ],
    },
  },
  "home.why": {
    key: "home.why",
    title: "Homepage – Why Choose Anjali",
    description: "Reasons to choose Anjali English Academy.",
    fields: [
      { name: "title", label: "Section title", type: "text" },
      { name: "subtitle", label: "Section subtitle", type: "textarea" },
      {
        name: "points",
        label: "Reasons",
        type: "objectList",
        fields: [
          { name: "title", label: "Title", type: "text" },
          { name: "description", label: "Description", type: "textarea" },
        ],
      },
    ],
    defaults: {
      title: "Why learners choose Anjali",
      subtitle:
        "Communication is a skill you build by practising, not by memorising rules. Every session is designed around real conversations and your personal goals.",
      points: [
        { title: "10+ Years of Experience", description: "A decade of helping students, professionals and teams communicate with clarity." },
        { title: "Personalised Attention", description: "Your strengths, gaps and goals shape every lesson plan." },
        { title: "Practical Methodology", description: "Learn through speaking, role-plays and feedback – not lectures." },
        { title: "Real-Life Exercises", description: "Practise interviews, meetings, presentations and everyday conversations." },
        { title: "Confidence-Focused", description: "Overcome hesitation and speak up in a supportive environment." },
        { title: "Online & On-Site Flexibility", description: "Join live online from anywhere, train in person in Bhopal, or invite Anjali on-site to your organisation – anywhere in India or abroad." },
      ],
    },
  },
  "home.process": {
    key: "home.process",
    title: "Homepage – How It Works",
    description: "The steps from enquiry to training.",
    fields: [
      { name: "title", label: "Section title", type: "text" },
      {
        name: "steps",
        label: "Steps",
        type: "objectList",
        fields: [
          { name: "title", label: "Title", type: "text" },
          { name: "description", label: "Description", type: "textarea" },
        ],
      },
    ],
    defaults: {
      title: "How it works",
      steps: [
        { title: "Submit Your Enquiry", description: "Tell us what you would like to improve – it takes under a minute." },
        { title: "Book Your Free Demo", description: "Pick a time that suits you, in your own time zone." },
        { title: "Discuss Your Learning Goals", description: "Talk with Anjali about where you are today and where you want to be." },
        { title: "Get a Personalised Plan", description: "Receive a training plan built around your goals and schedule." },
        { title: "Start Your Transformation", description: "Begin practical, confidence-building sessions online or on-site." },
      ],
    },
  },
  "home.finalCta": {
    key: "home.finalCta",
    title: "Homepage – Final Call to Action",
    description: "Closing section of the homepage.",
    fields: [
      { name: "headline", label: "Headline", type: "text" },
      { name: "text", label: "Supporting text", type: "textarea" },
      { name: "button", label: "Button label", type: "text" },
    ],
    defaults: {
      headline: "Your Confidence Starts with One Conversation.",
      text: "Book a free, no-obligation demo class and discover a learning plan designed around you.",
      button: "Book Your Free Demo",
    },
  },
  about: {
    key: "about",
    title: "About Anjali",
    description: "Personal branding page. Replace placeholders with verified information only.",
    fields: [
      { name: "headline", label: "Headline", type: "text" },
      { name: "intro", label: "Professional introduction", type: "textarea" },
      { name: "portraitUrl", label: "Professional portrait", type: "image" },
      { name: "videoUrl", label: "Introduction video", type: "video" },
      { name: "story", label: "Biography / story", type: "textarea" },
      { name: "philosophy", label: "Teaching philosophy", type: "textarea" },
      {
        name: "methodology",
        label: "Training methodology steps",
        type: "objectList",
        fields: [
          { name: "title", label: "Title", type: "text" },
          { name: "description", label: "Description", type: "textarea" },
        ],
      },
      { name: "qualifications", label: "Qualifications (one per line)", type: "list", help: "Only add verified qualifications." },
      { name: "certifications", label: "Certifications (one per line)", type: "list", help: "Only add verified certifications." },
      { name: "achievements", label: "Professional achievements (one per line)", type: "list", help: "Only add verified achievements." },
    ],
    defaults: {
      headline: "Helping People Communicate Better, Grow Confidently and Become Their Best Selves.",
      intro:
        "Anjali is an English Communication and Personality Development Trainer with over 10 years of experience helping school students, college students, working professionals and organisations communicate with clarity and confidence.",
      portraitUrl: "",
      videoUrl: "",
      story:
        "[Placeholder – replace with Anjali's own story] Describe how Anjali started training, the learners she has worked with and what motivates her to help people find their voice.",
      philosophy:
        "Every learner already has something valuable to say. Good training removes the hesitation, gives you the language and structure you need, and lets you practise until confident communication becomes natural.",
      methodology: [
        { title: "Assess", description: "Understand your current level, goals and the situations where you want to communicate better." },
        { title: "Personalise", description: "Build a focused plan around your goals – interviews, workplace, academics or daily conversation." },
        { title: "Practise", description: "Speak in every session through role-plays, discussions, presentations and real-life scenarios." },
        { title: "Feedback & Grow", description: "Receive specific, encouraging feedback and track your progress over time." },
      ],
      qualifications: ["[Placeholder] Add verified academic qualification"],
      certifications: ["[Placeholder] Add verified training certification"],
      achievements: ["[Placeholder] Add verified professional achievement"],
    },
  },
} satisfies Record<string, BlockDef>;

export type BlockKey = keyof typeof CONTENT_BLOCKS;
export type BlockData<K extends BlockKey> = (typeof CONTENT_BLOCKS)[K]["defaults"];

export async function getBlock<K extends BlockKey>(key: K): Promise<BlockData<K>> {
  return cached(`content:${key}`, async () => {
    const row = await db.contentBlock.findUnique({ where: { key } });
    const defaults = CONTENT_BLOCKS[key].defaults as Record<string, unknown>;
    const data = (row?.data ?? {}) as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...defaults };
    for (const k of Object.keys(defaults)) if (data[k] !== undefined && data[k] !== null) merged[k] = data[k];
    return merged as BlockData<K>;
  });
}

export async function saveBlock(key: BlockKey, data: Record<string, unknown>) {
  await db.contentBlock.upsert({ where: { key }, create: { key, data: data as object }, update: { data: data as object } });
  invalidate(`content:${key}`);
}

/** Coerce raw admin-submitted JSON to the declared field shapes (strings only, bounded sizes). */
export function sanitizeBlockData(def: BlockDef, raw: unknown): Record<string, unknown> {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.slice(0, max) : "");
  for (const f of def.fields) {
    const v = input[f.name];
    if (f.type === "list") {
      out[f.name] = (Array.isArray(v) ? v : []).map((x) => str(x, 500).trim()).filter(Boolean).slice(0, 50);
    } else if (f.type === "objectList") {
      out[f.name] = (Array.isArray(v) ? v : []).slice(0, 30).map((item) => {
        const o: Record<string, string> = {};
        for (const sub of f.fields) o[sub.name] = str((item as Record<string, unknown>)?.[sub.name], 2000);
        return o;
      });
    } else {
      out[f.name] = str(v);
    }
  }
  return out;
}
