/**
 * Initial content for the website. Program copy describes what is taught; it makes no
 * guarantees and contains no invented statistics, clients, awards or qualifications.
 */
import type { CourseVariant } from "../src/generated/prisma/client";

type T = { title: string; description: string };
export type SeedCourse = {
  slug: string;
  title: string;
  shortTitle?: string;
  variant: CourseVariant;
  icon: string;
  tagline: string;
  summary: string;
  heroTitle: string;
  heroSubtitle: string;
  description: string;
  audience: string[];
  topics: T[];
  outcomes: string[];
  features: string[];
  benefits?: T[];
  transformation?: { from: string; to: string }[];
  ctaLabel: string;
  seoTitle: string;
  seoDescription: string;
  faqs: { question: string; answer: string }[];
};

export const COURSES: SeedCourse[] = [
  {
    slug: "english-speaking-school-students",
    title: "English Speaking for School Students",
    shortTitle: "School Students (Class 6–12)",
    variant: "SCHOOL",
    icon: "School",
    tagline: "Build fluency and classroom confidence from Class 6 to 12",
    summary: "Fun, structured spoken English for Classes 6–12 – vocabulary, grammar for daily use, pronunciation and presentation confidence.",
    heroTitle: "Confident English Speakers Start Young",
    heroSubtitle:
      "A friendly, structured spoken English program for students of Classes 6–12 that builds vocabulary, correct sentence formation and the confidence to speak up in class.",
    description:
      "Many students understand English well but hesitate to speak it. This program gives them a safe space to practise every session – through conversations, reading aloud, games, group discussions and short presentations – so speaking English becomes natural and enjoyable.",
    audience: ["Students of Classes 6–12", "Students who understand English but hesitate to speak", "Students preparing for presentations, debates and school activities", "Parents who want their child to communicate confidently"],
    topics: [
      { title: "Basic English Communication", description: "Everyday conversations at school, at home and with friends." },
      { title: "Vocabulary Building", description: "Learn and use new words in context, not just memorise lists." },
      { title: "Grammar for Everyday Communication", description: "The grammar students actually need to speak and write correctly." },
      { title: "Spoken English Practice", description: "Speaking activities in every session to build fluency." },
      { title: "Reading & Pronunciation", description: "Read aloud with clarity, correct pronunciation and expression." },
      { title: "Sentence Formation", description: "Form clear, correct sentences quickly and confidently." },
      { title: "Classroom Confidence", description: "Answer questions, ask doubts and participate actively in class." },
      { title: "Group Discussions", description: "Share opinions respectfully and listen actively." },
      { title: "Presentation Skills", description: "Prepare and deliver short presentations without fear." },
    ],
    outcomes: [
      "Speak in complete, correct sentences more comfortably",
      "Use a wider range of everyday vocabulary",
      "Read aloud with clearer pronunciation",
      "Feel more confident answering and asking questions in class",
      "Take part in group discussions and presentations",
    ],
    features: ["Small groups or one-to-one", "Online and offline (Bhopal) batches", "Age-appropriate activities", "Regular progress updates for parents"],
    ctaLabel: "Book a Free Demo",
    seoTitle: "English Speaking Classes for School Students (Class 6–12) | Bhopal & Online",
    seoDescription:
      "Spoken English classes for school students of Classes 6–12. Vocabulary, grammar, pronunciation, group discussion and presentation skills – online or in Bhopal.",
    faqs: [
      { question: "Which classes is this program for?", answer: "It is designed for students of Classes 6 to 12. Activities are adapted to the student's age and level." },
      { question: "Do parents receive updates?", answer: "Yes. Parents receive regular updates on attendance, progress and areas to practise at home." },
      { question: "Is the program online or offline?", answer: "Both. Students can join live online sessions from anywhere, or attend offline sessions in Bhopal (subject to availability)." },
    ],
  },
  {
    slug: "english-communication-college-students",
    title: "English Communication for College Students",
    shortTitle: "College Students",
    variant: "STANDARD",
    icon: "GraduationCap",
    tagline: "Fluency, interviews, GDs and placement readiness",
    summary: "Spoken English, interview and group discussion practice, presentations and professional communication for college students.",
    heroTitle: "Get Placement-Ready with Confident English",
    heroSubtitle:
      "Practical English communication training for college students – from everyday fluency to interviews, group discussions, presentations and campus placements.",
    description:
      "College is where communication starts to shape opportunities. This program focuses on speaking fluently, structuring your thoughts, presenting ideas and performing confidently in interviews and group discussions, with plenty of realistic practice and feedback.",
    audience: ["Undergraduate and postgraduate students", "Final-year students preparing for placements", "Students preparing for internships", "Anyone who wants to speak English more fluently"],
    topics: [
      { title: "Spoken English", description: "Speak naturally and fluently in everyday and academic situations." },
      { title: "Interview Preparation", description: "Answer common and tricky questions with clarity and confidence." },
      { title: "Group Discussion", description: "Initiate, contribute and summarise effectively in GDs." },
      { title: "Presentation Skills", description: "Structure and deliver engaging academic and project presentations." },
      { title: "Communication Confidence", description: "Overcome hesitation and the fear of making mistakes." },
      { title: "Vocabulary & Fluency", description: "Expand vocabulary and speak without long pauses." },
      { title: "Professional Communication", description: "Emails, introductions and workplace etiquette." },
      { title: "Campus Placement Preparation", description: "Mock interviews, GDs and self-introduction practice." },
    ],
    outcomes: [
      "Introduce yourself clearly and confidently",
      "Structure answers in interviews using proven frameworks",
      "Participate meaningfully in group discussions",
      "Deliver presentations with better structure and body language",
      "Write clear professional emails",
    ],
    features: ["Mock interviews & GDs", "Batch or one-to-one", "Online and offline", "Personal feedback on every practice session"],
    ctaLabel: "Start Your Learning Journey",
    seoTitle: "English Communication Classes for College Students | Interview & GD Preparation",
    seoDescription:
      "English speaking, interview preparation, group discussion and presentation training for college students and placement aspirants. Online and in Bhopal.",
    faqs: [
      { question: "Do you conduct mock interviews?", answer: "Yes. Mock interviews and group discussions are part of the program, followed by individual feedback." },
      { question: "Can I join if my English is very basic?", answer: "Yes. Your level is assessed in the free demo and the plan is adapted to where you are today." },
    ],
  },
  {
    slug: "one-to-one-english-coaching",
    title: "One-to-One English Coaching",
    shortTitle: "One-to-One Coaching",
    variant: "ONE_TO_ONE",
    icon: "UserRound",
    tagline: "Private, personalised coaching at your pace and schedule",
    summary: "Private sessions built entirely around your goals, level and schedule – with focused speaking practice and progress tracking.",
    heroTitle: "Personal English Coaching, Designed Around You",
    heroSubtitle:
      "Private one-to-one sessions with Anjali for professionals, students and job seekers who want faster, focused progress on their own schedule.",
    description:
      "In a one-to-one program, every minute is about you. Sessions begin with an individual assessment and a learning plan built around your goals – whether that is speaking fluently at work, cracking interviews or simply feeling at ease in English conversations.",
    audience: ["Working professionals", "College students", "Job seekers", "Anyone who wants to improve English fluency privately"],
    topics: [
      { title: "Individual Learning Assessment", description: "Understand your current level, strengths and gaps." },
      { title: "Personalised Sessions", description: "Lessons focused on your goals – work, interviews or daily life." },
      { title: "Flexible Schedules", description: "Choose session times that suit your routine and time zone." },
      { title: "Speaking Practice", description: "Maximum speaking time with instant, specific feedback." },
      { title: "Real-Life Scenarios", description: "Role-play meetings, calls, interviews and social conversations." },
      { title: "Progress Tracking", description: "Regular reviews so you can see how you are improving." },
    ],
    outcomes: [
      "A learning plan based on your personal goals",
      "Significantly more speaking practice than in a group",
      "Targeted work on your specific mistakes and hesitation",
      "Clear visibility of your progress over time",
    ],
    features: ["100% personal attention", "Flexible timings across time zones", "Online worldwide or in person in Bhopal", "Session notes and practice tasks"],
    benefits: [
      { title: "Learn at your pace", description: "Move faster through what you know and spend more time where you need it." },
      { title: "Speak more, every session", description: "No waiting for your turn – you practise speaking throughout." },
      { title: "Private and comfortable", description: "Make mistakes freely in a supportive, judgement-free space." },
      { title: "Fits your schedule", description: "Sessions are planned around your work, studies and time zone." },
    ],
    ctaLabel: "Book Your Free Personal Demo",
    seoTitle: "One-to-One English Coaching | Personal Spoken English Classes Online",
    seoDescription:
      "Private one-to-one English speaking coaching with Anjali. Personalised assessment, flexible schedules, real-life practice and progress tracking. Online worldwide.",
    faqs: [
      { question: "How long is each session?", answer: "Session length and frequency are agreed with you after the free demo, based on your goals and schedule." },
      { question: "Can I take sessions from outside India?", answer: "Yes. Sessions are conducted live online and scheduled in your time zone." },
    ],
  },
  {
    slug: "english-for-working-professionals",
    title: "English for Working Professionals",
    shortTitle: "Working Professionals",
    variant: "STANDARD",
    icon: "Briefcase",
    tagline: "Communicate clearly in meetings, calls and emails",
    summary: "Business-ready spoken and written English for meetings, presentations, client calls and professional emails.",
    heroTitle: "Speak with Authority at Work",
    heroSubtitle:
      "Spoken English for working professionals who want to communicate clearly and confidently in meetings, presentations, client conversations and emails.",
    description:
      "Strong communication is one of the biggest drivers of career growth. This program focuses on the English you use at work – participating in meetings, presenting updates, handling calls, writing emails and networking – practised through realistic workplace scenarios.",
    audience: ["Employees and team members", "Managers and team leads", "Professionals moving into client-facing roles", "Professionals working with international teams"],
    topics: [
      { title: "Workplace Conversations", description: "Speak confidently with colleagues, managers and clients." },
      { title: "Meetings & Calls", description: "Share updates, give opinions and ask questions clearly." },
      { title: "Professional Emails", description: "Write concise, polite and effective emails." },
      { title: "Presentations", description: "Present ideas and reports with structure and confidence." },
      { title: "Fluency & Pronunciation", description: "Speak clearly and naturally with fewer pauses." },
      { title: "Small Talk & Networking", description: "Build rapport in professional settings." },
    ],
    outcomes: [
      "Contribute confidently in meetings and calls",
      "Write clearer, more professional emails",
      "Present updates and ideas in a structured way",
      "Handle client conversations more comfortably",
    ],
    features: ["Weekday evening & weekend options", "Online worldwide or offline in Bhopal", "Workplace role-plays", "One-to-one or small groups"],
    ctaLabel: "Book a Free Demo",
    seoTitle: "Spoken English for Working Professionals | Business English Classes Online",
    seoDescription:
      "Spoken English and business communication training for working professionals – meetings, calls, emails and presentations. Online and in Bhopal.",
    faqs: [
      { question: "Are there evening or weekend sessions?", answer: "Yes. Timings are planned around working schedules, including evenings and weekends." },
    ],
  },
  {
    slug: "personality-development",
    title: "Personality Development",
    variant: "PERSONALITY",
    icon: "Sparkles",
    tagline: "Confidence, body language, etiquette and presence",
    summary: "Build self-confidence, body language, etiquette, emotional intelligence and a professional presence that people remember.",
    heroTitle: "Become the Most Confident Version of Yourself",
    heroSubtitle:
      "A practical personality development program covering confidence, body language, communication, etiquette, grooming and emotional intelligence.",
    description:
      "Personality development is not about changing who you are – it is about presenting your best self with confidence. Through guided practice, self-reflection and feedback, you will work on how you speak, carry yourself and connect with others.",
    audience: ["Students and young professionals", "Job seekers preparing for interviews", "Professionals preparing for leadership roles", "Anyone who wants to feel more confident"],
    topics: [
      { title: "Self-Confidence", description: "Understand and overcome the habits that hold you back." },
      { title: "Body Language", description: "Posture, eye contact, gestures and a confident presence." },
      { title: "Public Speaking", description: "Speak in front of others with clarity and calm." },
      { title: "Communication Skills", description: "Express ideas clearly and listen actively." },
      { title: "Interview Preparation", description: "Present yourself confidently in interviews." },
      { title: "Presentation Skills", description: "Structure and deliver presentations with impact." },
      { title: "Professional Etiquette", description: "Behave appropriately in professional and social settings." },
      { title: "Leadership Qualities", description: "Initiative, responsibility and influencing others positively." },
      { title: "Personal Grooming", description: "Dress and present yourself appropriately for every occasion." },
      { title: "Emotional Intelligence", description: "Understand and manage emotions – yours and others'." },
    ],
    outcomes: [
      "Greater awareness of your strengths and areas to develop",
      "More confident body language and voice",
      "Better first impressions in interviews and meetings",
      "Practical etiquette for professional settings",
    ],
    features: ["Practical activities & feedback", "Video-based self-review (optional)", "Individual or group format", "Online and offline"],
    transformation: [
      { from: "Hesitating to speak up", to: "Sharing your ideas with clarity" },
      { from: "Nervous body language", to: "Confident posture and eye contact" },
      { from: "Unsure in interviews", to: "Prepared, structured answers" },
      { from: "Reacting under pressure", to: "Responding with emotional awareness" },
      { from: "Uncertain about etiquette", to: "Comfortable in professional settings" },
    ],
    ctaLabel: "Book a Free Demo",
    seoTitle: "Personality Development Classes in Bhopal & Online | Confidence & Communication",
    seoDescription:
      "Personality development training covering self-confidence, body language, public speaking, etiquette, grooming and emotional intelligence. Online and in Bhopal.",
    faqs: [
      { question: "Will this program change my personality?", answer: "The aim is to help you present your natural personality with more confidence – not to make you someone else. Progress depends on practice and is different for everyone." },
    ],
  },
  {
    slug: "public-speaking-confidence-building",
    title: "Public Speaking & Confidence Building",
    shortTitle: "Public Speaking",
    variant: "STANDARD",
    icon: "Mic",
    tagline: "Overcome stage fear and speak with impact",
    summary: "Overcome stage fear, structure your message and speak with impact in front of any audience.",
    heroTitle: "Overcome Stage Fear. Speak with Impact.",
    heroSubtitle:
      "Step-by-step public speaking training to manage nervousness, structure your message and hold your audience's attention.",
    description:
      "Most people feel nervous when speaking in public – the difference is knowing how to manage it. This program builds your confidence gradually, from short talks to full presentations, using proven techniques for structure, voice, body language and audience engagement.",
    audience: ["Students and professionals", "Anyone with stage fear", "Team leaders and managers", "Entrepreneurs who pitch and present"],
    topics: [
      { title: "Managing Nervousness", description: "Practical techniques to stay calm before and during a talk." },
      { title: "Structuring Your Message", description: "Open strongly, stay focused and close memorably." },
      { title: "Voice & Delivery", description: "Pace, pause, volume and emphasis." },
      { title: "Body Language on Stage", description: "Movement, gestures and eye contact." },
      { title: "Storytelling", description: "Use stories to make your message memorable." },
      { title: "Impromptu Speaking", description: "Think on your feet and respond with confidence." },
    ],
    outcomes: [
      "Practical tools to manage nervousness",
      "A repeatable structure for any talk",
      "More confident voice and body language",
      "Experience speaking in a supportive environment",
    ],
    features: ["Practice-based sessions", "Recorded practice & feedback (optional)", "Individual or group", "Online and offline"],
    ctaLabel: "Book a Free Demo",
    seoTitle: "Public Speaking & Confidence Building Course | Online & Bhopal",
    seoDescription:
      "Public speaking training to overcome stage fear, structure your message and speak with confidence. Online classes and offline sessions in Bhopal.",
    faqs: [],
  },
  {
    slug: "corporate-communication-training",
    title: "Corporate Communication Training",
    shortTitle: "Corporate Training",
    variant: "CORPORATE",
    icon: "Building2",
    tagline: "Customised communication programs for teams",
    summary: "Customised on-site and online communication, presentation and leadership training for companies and HR teams.",
    heroTitle: "Communication Training That Moves Teams Forward",
    heroSubtitle:
      "Customised business communication, presentation and leadership programs for organisations – delivered on-site at your workplace or as live online workshops.",
    description:
      "Clear communication improves collaboration, client relationships and productivity. Programs are designed around your organisation's goals after a consultation with your HR or leadership team, and can be delivered as workshops, multi-week programs or individual coaching.",
    audience: ["HR & L&D teams", "Companies and startups", "Sales and customer-facing teams", "Managers and new team leads"],
    topics: [
      { title: "Business English Communication", description: "Clear, confident English for everyday business situations." },
      { title: "Employee Communication Skills", description: "Listening, clarity and collaboration across teams." },
      { title: "Professional Email & Meeting Etiquette", description: "Effective emails and productive meetings." },
      { title: "Presentation Skills", description: "Structured, engaging presentations for internal and client audiences." },
      { title: "Team Communication", description: "Feedback, alignment and communication within teams." },
      { title: "Leadership Development", description: "Communication skills for current and emerging leaders." },
      { title: "Workplace Confidence", description: "Speaking up, sharing ideas and handling difficult conversations." },
      { title: "Client Handling & Professional Communication", description: "Professional, empathetic communication with clients." },
    ],
    outcomes: [
      "A program aligned to your organisation's goals",
      "Practical skills employees can apply immediately",
      "Consistent communication standards across teams",
      "Feedback on participation and progress for HR",
    ],
    features: ["On-site company training", "Online corporate workshops", "Customised training modules", "Individual and group sessions", "Pre-training needs consultation"],
    benefits: [
      { title: "Consult", description: "We understand your teams, challenges and goals." },
      { title: "Customise", description: "Modules, examples and activities tailored to your industry." },
      { title: "Deliver", description: "Interactive workshops on-site or online." },
      { title: "Review", description: "Participation feedback and recommendations for next steps." },
    ],
    ctaLabel: "Request a Corporate Training Proposal",
    seoTitle: "Corporate Communication Training | Business English & Soft Skills for Teams",
    seoDescription:
      "Customised corporate communication training – business English, presentations, email & meeting etiquette, leadership and client handling. On-site at your workplace anywhere in India or abroad, or online.",
    faqs: [
      { question: "Can training be delivered at our office?", answer: "Yes. Anjali delivers on-site training at your office or chosen venue – in Bhopal, anywhere in India or abroad – and online workshops can be arranged for distributed teams." },
      { question: "Do you customise the program?", answer: "Every corporate program starts with a consultation so modules and examples match your teams and goals." },
    ],
  },
  {
    slug: "executive-personality-development",
    title: "Leadership & Business Owner Development",
    shortTitle: "Executive Coaching",
    variant: "EXECUTIVE",
    icon: "Crown",
    tagline: "Premium executive presence coaching for leaders",
    summary: "Exclusive, personalised executive coaching in presence, leadership communication, negotiation and professional image.",
    heroTitle: "Executive Presence for Business Owners & Leaders",
    heroSubtitle:
      "Exclusive, personalised coaching for business owners, founders, directors and senior executives who want to communicate and lead with greater presence.",
    description:
      "Leaders are judged on how they communicate – in boardrooms, with clients, on stage and with their teams. This private coaching program is tailored to your role and goals, with confidential one-to-one sessions scheduled around your calendar.",
    audience: ["Business owners", "Entrepreneurs and founders", "Directors", "Senior managers", "Company executives"],
    topics: [
      { title: "Executive Presence", description: "Project calm, credible authority in every interaction." },
      { title: "Leadership Communication", description: "Inspire, align and motivate your teams." },
      { title: "Public Speaking", description: "Speak powerfully at events, meetings and media." },
      { title: "Business Negotiation", description: "Communicate persuasively and reach better agreements." },
      { title: "Professional Image", description: "Present yourself consistently as a leader." },
      { title: "Strategic Communication", description: "Craft clear messages for stakeholders and investors." },
      { title: "Confidence in Meetings", description: "Lead and contribute decisively in high-stakes meetings." },
      { title: "Client Relationship Management", description: "Build trust and long-term client relationships." },
    ],
    outcomes: [
      "A private coaching plan aligned to your leadership goals",
      "Practice for your real upcoming meetings, pitches and talks",
      "Candid, confidential feedback",
      "Practical frameworks for persuasive communication",
    ],
    features: ["Confidential one-to-one coaching", "Scheduled around your calendar", "On-site or online", "Preparation for real business situations"],
    ctaLabel: "Request a Private Consultation",
    seoTitle: "Executive Personality Development & Leadership Coaching | Business Owners",
    seoDescription:
      "Premium executive personality development coaching for business owners, founders and senior leaders – executive presence, leadership communication and negotiation.",
    faqs: [
      { question: "Are sessions confidential?", answer: "Yes. Executive coaching is private and confidential." },
    ],
  },
];

export const GENERAL_FAQS = [
  { category: "general", question: "Is the demo class really free?", answer: "Yes. The demo class is completely free and there is no obligation to join. It helps us understand your goals and lets you experience the teaching style." },
  { category: "general", question: "Do you offer online classes for students outside India?", answer: "Yes. Live online classes are available for learners in India and other countries, scheduled according to your time zone." },
  { category: "general", question: "Where are offline classes held?", answer: "Offline classes for individual learners are held in Bhopal, Madhya Pradesh. Corporate and executive on-site training is delivered wherever your organisation invites us – anywhere in India or internationally." },
  { category: "general", question: "Do you offer one-to-one sessions?", answer: "Yes. One-to-one coaching is available for all programs, alongside small-group options for many programs." },
  { category: "general", question: "How do I get started?", answer: "Submit an enquiry or book a free demo. After discussing your goals, you will receive a personalised training plan." },
];

export const GALLERY_CATEGORIES = [
  { name: "Training Sessions", slug: "training-sessions" },
  { name: "Classroom Activities", slug: "classroom-activities" },
  { name: "Corporate Workshops", slug: "corporate-workshops" },
  { name: "Personality Development", slug: "personality-development" },
  { name: "Student Activities", slug: "student-activities" },
  { name: "Video Testimonials", slug: "video-testimonials" },
];

/** Clearly labelled sample testimonials – shown with a "Sample" badge until replaced. */
export const SAMPLE_TESTIMONIALS = [
  {
    name: "Sample Student",
    designation: "College Student (sample placeholder)",
    quote: "This is a sample testimonial placeholder. Replace it with genuine feedback from a student in Admin › Testimonials.",
  },
  {
    name: "Sample Professional",
    designation: "Working Professional (sample placeholder)",
    quote: "This is a sample testimonial placeholder. Replace it with genuine feedback from a working professional.",
  },
  {
    name: "Sample Parent",
    designation: "Parent of a Class 9 student (sample placeholder)",
    quote: "This is a sample testimonial placeholder. Replace it with genuine feedback from a parent.",
  },
];
