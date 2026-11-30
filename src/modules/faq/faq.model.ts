import { Schema, model, type InferSchemaType } from 'mongoose';

const faqSchema = new Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 3000 },
    category: { type: String, trim: true, maxlength: 60, default: 'General' },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

faqSchema.index({ isActive: 1, category: 1, order: 1 });

export type Faq = InferSchemaType<typeof faqSchema>;
export const FaqModel = model('Faq', faqSchema);
