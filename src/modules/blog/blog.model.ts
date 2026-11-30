import { Schema, model, type InferSchemaType } from 'mongoose';

const blogCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60, unique: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    description: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true, versionKey: false },
);

export type BlogCategory = InferSchemaType<typeof blogCategorySchema>;
export const BlogCategoryModel = model('BlogCategory', blogCategorySchema);

const blogPostSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    excerpt: { type: String, required: true, trim: true, maxlength: 400 },
    content: { type: String, default: '' },
    featuredImage: { type: String, trim: true, default: '' },
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: Schema.Types.ObjectId, ref: 'BlogCategory', default: null },
    tags: { type: [String], default: [] },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    isFeatured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    readingTime: { type: Number, default: 1 },
    seo: {
      title: { type: String, trim: true, maxlength: 70, default: '' },
      description: { type: String, trim: true, maxlength: 170, default: '' },
    },
  },
  { timestamps: true, versionKey: false },
);

blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ category: 1, status: 1, publishedAt: -1 });
blogPostSchema.index({ tags: 1 });

export type BlogPost = InferSchemaType<typeof blogPostSchema>;
export const BlogPostModel = model('BlogPost', blogPostSchema);
