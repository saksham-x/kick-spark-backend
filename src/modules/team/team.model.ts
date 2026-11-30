import { Schema, model, type InferSchemaType } from 'mongoose';

const teamMemberSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    designation: { type: String, required: true, trim: true, maxlength: 100 },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    profileImage: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

teamMemberSchema.index({ isActive: 1, order: 1 });

export type TeamMember = InferSchemaType<typeof teamMemberSchema>;
export const TeamMemberModel = model('TeamMember', teamMemberSchema);
