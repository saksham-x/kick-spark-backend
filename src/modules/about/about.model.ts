import { Schema, model, type InferSchemaType } from 'mongoose';

const coreValueSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { _id: false },
);

/** Singleton document: there is only ever one record, identified by key = "about". */
const aboutSchema = new Schema(
  {
    key: { type: String, default: 'about', unique: true, immutable: true },
    pageTitle: { type: String, trim: true, maxlength: 120, default: 'About KickSpark Technologies' },
    subtitle: { type: String, trim: true, maxlength: 240, default: '' },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    mission: { type: String, trim: true, maxlength: 1000, default: '' },
    vision: { type: String, trim: true, maxlength: 1000, default: '' },
    coreValues: { type: [coreValueSchema], default: [] },
    companyImage: { type: String, trim: true, default: '' },
    companyImageAlt: { type: String, trim: true, maxlength: 200, default: '' },
    homeIntro: { type: String, trim: true, maxlength: 1500, default: '' },
    seo: {
      title: { type: String, trim: true, maxlength: 70, default: '' },
      description: { type: String, trim: true, maxlength: 170, default: '' },
    },
  },
  { timestamps: true, versionKey: false },
);

export type About = InferSchemaType<typeof aboutSchema>;
export const AboutModel = model('About', aboutSchema);
