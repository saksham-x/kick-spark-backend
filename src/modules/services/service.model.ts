import { Schema, model, type InferSchemaType } from 'mongoose';

const serviceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 300 },
    fullDescription: { type: String, default: '' },
    icon: { type: String, trim: true, maxlength: 40, default: 'code' },
    featuredImage: { type: String, trim: true, default: '' },
    features: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    seo: {
      title: { type: String, trim: true, maxlength: 70, default: '' },
      description: { type: String, trim: true, maxlength: 170, default: '' },
    },
  },
  { timestamps: true, versionKey: false },
);

serviceSchema.index({ status: 1, order: 1 });
serviceSchema.index({ status: 1, isFeatured: 1, order: 1 });

export type Service = InferSchemaType<typeof serviceSchema>;
export const ServiceModel = model('Service', serviceSchema);
