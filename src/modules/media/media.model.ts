import { Schema, model, type InferSchemaType } from 'mongoose';

const mediaSchema = new Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, trim: true, maxlength: 255, default: '' },
    mimeType: { type: String, required: true, enum: ['image/jpeg', 'image/png', 'image/webp'] },
    size: { type: Number, required: true },
    width: { type: Number },
    height: { type: Number },
    alt: { type: String, trim: true, maxlength: 200, default: '' },
    provider: { type: String, required: true, default: 'local' },
    storageKey: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, versionKey: false },
);

mediaSchema.index({ createdAt: -1 });

export type Media = InferSchemaType<typeof mediaSchema>;
export const MediaModel = model('Media', mediaSchema);
