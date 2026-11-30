import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * A login session. The refresh token is never stored, only its SHA-256 hash.
 * Every refresh rotates the token; presenting an older token (outside a short
 * grace window for concurrent tabs) is treated as theft and revokes the session.
 */
const sessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true },
    previousTokenHash: { type: String },
    rotatedAt: { type: Date },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    revokedReason: { type: String, enum: ['logout', 'reuse_detected', 'password_changed', 'admin'] },
    userAgent: { type: String, maxlength: 512 },
    ip: { type: String, maxlength: 64 },
    lastUsedAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

// MongoDB removes sessions automatically once they expire.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type Session = InferSchemaType<typeof sessionSchema>;
export const SessionModel = model('Session', sessionSchema);
