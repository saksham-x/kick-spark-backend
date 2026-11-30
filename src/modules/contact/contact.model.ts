import { Schema, model, type InferSchemaType } from 'mongoose';

/** Singleton document identified by key = "contact". All fields start empty: no contact details are invented. */
const contactSettingsSchema = new Schema(
  {
    key: { type: String, default: 'contact', unique: true, immutable: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    alternativePhone: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    businessHours: { type: String, trim: true, default: '' },
    googleMapsUrl: { type: String, trim: true, default: '' },
    facebookUrl: { type: String, trim: true, default: '' },
    instagramUrl: { type: String, trim: true, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    whatsappNumber: { type: String, trim: true, default: '' },
  },
  { timestamps: true, versionKey: false },
);

export type ContactSettings = InferSchemaType<typeof contactSettingsSchema>;
export const ContactSettingsModel = model('ContactSettings', contactSettingsSchema);

const contactEnquirySchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    companyName: { type: String, trim: true, maxlength: 120, default: '' },
    interestedService: { type: String, trim: true, maxlength: 120, default: '' },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    isRead: { type: Boolean, default: false },
    isReplied: { type: Boolean, default: false },
    repliedAt: { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

contactEnquirySchema.index({ isArchived: 1, createdAt: -1 });
contactEnquirySchema.index({ isRead: 1, isArchived: 1 });

export type ContactEnquiry = InferSchemaType<typeof contactEnquirySchema>;
export const ContactEnquiryModel = model('ContactEnquiry', contactEnquirySchema);
