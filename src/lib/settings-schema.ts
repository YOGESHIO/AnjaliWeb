/**
 * Describes how each settings group is edited in Admin > Settings.
 * Shared by the admin form (client) and the save action (server-side validation).
 */
export type SettingField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "email" | "tel" | "url" | "image" | "bool" | "number" | "color" | "time" | "days" | "dates" | "timezone";
  help?: string;
  min?: number;
  max?: number;
};

export type SettingGroupSpec = { key: string; title: string; description: string; fields: SettingField[] };

export const SETTINGS_SPEC: SettingGroupSpec[] = [
  {
    key: "business",
    title: "Business",
    description: "Name and location used across the website, emails and search results.",
    fields: [
      { name: "name", label: "Business name", type: "text" },
      { name: "tagline", label: "Tagline", type: "text" },
      { name: "founderName", label: "Trainer / founder name", type: "text" },
      { name: "yearsExperience", label: "Years of experience", type: "text", help: "Shown as written, e.g. 10+" },
      { name: "logoUrl", label: "Logo (optional)", type: "image", help: "Leave empty to use the built-in monogram logo." },
      { name: "city", label: "City", type: "text" },
      { name: "region", label: "State / region", type: "text" },
      { name: "countryCode", label: "Country code (ISO)", type: "text", help: "e.g. IN" },
      { name: "addressLine", label: "Street address", type: "textarea", help: "Only add a real address you are happy to publish." },
      { name: "postalCode", label: "PIN / postal code", type: "text" },
      { name: "showAddress", label: "Show the street address on the website", type: "bool" },
    ],
  },
  {
    key: "contact",
    title: "Contact details",
    description: "Leave a field empty to hide it on the website. Nothing is shown until you add it.",
    fields: [
      { name: "phone", label: "Phone number", type: "tel", help: "International format, e.g. +91 98XXXXXXXX. Used for click-to-call." },
      { name: "whatsapp", label: "WhatsApp number", type: "tel", help: "International format. Enables the floating WhatsApp button." },
      { name: "email", label: "Public email address", type: "email" },
      { name: "hours", label: "Availability / working hours", type: "text" },
      { name: "adminNotificationEmail", label: "Send enquiry notifications to", type: "email", help: "Private. Defaults to the public email if empty." },
      { name: "whatsappDefaultMessage", label: "Default WhatsApp message", type: "textarea" },
      { name: "mapEmbedUrl", label: "Google Maps embed URL (optional)", type: "url", help: "From Google Maps › Share › Embed a map. Must start with https://www.google.com/maps/embed" },
    ],
  },
  {
    key: "social",
    title: "Social media",
    description: "Full profile URLs. Empty links are hidden.",
    fields: [
      { name: "instagram", label: "Instagram", type: "url" },
      { name: "facebook", label: "Facebook", type: "url" },
      { name: "linkedin", label: "LinkedIn", type: "url" },
      { name: "youtube", label: "YouTube", type: "url" },
      { name: "x", label: "X (Twitter)", type: "url" },
    ],
  },
  {
    key: "seo",
    title: "SEO",
    description: "Default search engine and social sharing settings. Programs have their own SEO fields.",
    fields: [
      { name: "defaultTitle", label: "Default page title", type: "text", help: "About 50–60 characters." },
      { name: "titleTemplate", label: "Title template", type: "text", help: "%s is replaced with the page title." },
      { name: "defaultDescription", label: "Default meta description", type: "textarea", help: "About 150–160 characters." },
      { name: "keywords", label: "Keywords (comma separated)", type: "textarea" },
      { name: "ogImageUrl", label: "Social sharing image", type: "image", help: "1200 × 630 px recommended." },
      { name: "googleSiteVerification", label: "Google Search Console verification code", type: "text", help: "Only the content value of the meta tag." },
    ],
  },
  {
    key: "analytics",
    title: "Analytics & marketing",
    description: "Loaded only after the visitor accepts the matching cookie category.",
    fields: [
      { name: "ga4MeasurementId", label: "Google Analytics 4 Measurement ID", type: "text", help: "e.g. G-XXXXXXXXXX (loaded only with analytics consent)" },
      { name: "metaPixelId", label: "Meta Pixel ID", type: "text", help: "Digits only (loaded only with marketing consent)" },
    ],
  },
  {
    key: "booking",
    title: "Demo booking",
    description: "When visitors can book free demo classes. Visitors see times converted to their own time zone.",
    fields: [
      { name: "timezone", label: "Business time zone", type: "timezone" },
      { name: "workingDays", label: "Working days", type: "days" },
      { name: "dayStart", label: "First slot starts", type: "time" },
      { name: "dayEnd", label: "Last slot ends by", type: "time" },
      { name: "slotMinutes", label: "Demo length (minutes)", type: "number", min: 15, max: 180 },
      { name: "bufferMinutes", label: "Break between demos (minutes)", type: "number", min: 0, max: 120 },
      { name: "minNoticeHours", label: "Minimum notice (hours)", type: "number", min: 0, max: 336 },
      { name: "maxDaysAhead", label: "Bookable days ahead", type: "number", min: 1, max: 180 },
      { name: "blockedDates", label: "Unavailable dates", type: "dates", help: "One date per line, YYYY-MM-DD (holidays, leave)." },
      { name: "autoConfirm", label: "Confirm bookings automatically (no manual approval)", type: "bool" },
      { name: "defaultMeetingLink", label: "Default online meeting link", type: "url", help: "Added to new bookings, e.g. your personal Zoom / Google Meet room." },
    ],
  },
  {
    key: "notifications",
    title: "Notifications",
    description: "Emails require SMTP settings in the server environment. WhatsApp alerts require the WhatsApp Business Cloud API variables.",
    fields: [
      { name: "emailAdminOnLead", label: "Email me for every new enquiry", type: "bool" },
      { name: "emailVisitorAck", label: "Send visitors an acknowledgement email", type: "bool" },
      { name: "whatsappAdminAlert", label: "Send me a WhatsApp alert for new enquiries", type: "bool" },
    ],
  },
  {
    key: "branding",
    title: "Brand colours",
    description: "Keep enough contrast between text and backgrounds for readability.",
    fields: [
      { name: "navy", label: "Navy (primary)", type: "color" },
      { name: "royal", label: "Royal blue (buttons & links)", type: "color" },
      { name: "warmWhite", label: "Warm white (background)", type: "color" },
      { name: "gold", label: "Soft gold (accent)", type: "color" },
      { name: "ink", label: "Text colour", type: "color" },
    ],
  },
  {
    key: "privacy",
    title: "Privacy & data retention",
    description: "Used by the scheduled data-retention job (npm run retention:run).",
    fields: [
      { name: "leadRetentionMonths", label: "Delete inactive leads after (months)", type: "number", min: 6, max: 120 },
      { name: "eventRetentionMonths", label: "Delete visitor analytics after (months)", type: "number", min: 1, max: 60 },
      { name: "consentVersion", label: "Privacy policy version", type: "text", help: "Change this when you update the privacy or cookie policy – visitors will be asked for consent again." },
    ],
  },
];

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
