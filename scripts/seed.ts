/**
 * Seeds editable development content. Safe to run repeatedly: existing
 * records (matched by slug, question or singleton key) are left untouched.
 *
 *   npm run seed                      # content + team placeholders (non-production only)
 *   npm run seed -- --no-placeholders # skip team placeholders
 *
 * The seed never creates users. Use `npm run create-admin` for that.
 */
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { env } from '../src/config/env';
import { AboutModel } from '../src/modules/about/about.model';
import { BlogCategoryModel, BlogPostModel } from '../src/modules/blog/blog.model';
import { ContactSettingsModel } from '../src/modules/contact/contact.model';
import { FaqModel } from '../src/modules/faq/faq.model';
import { ServiceModel } from '../src/modules/services/service.model';
import { TeamMemberModel } from '../src/modules/team/team.model';
import { estimateReadingTime, sanitizeRichText } from '../src/utils/sanitize';
import { aboutSeed, categorySeeds, faqSeeds, postSeeds, serviceSeeds, teamPlaceholderSeeds } from './seed-data';

const withPlaceholders = !process.argv.includes('--no-placeholders') && !env.isProduction;

async function seed() {
  await connectDatabase();
  const summary: string[] = [];

  if (!(await AboutModel.exists({ key: 'about' }))) {
    await AboutModel.create({ key: 'about', ...aboutSeed });
    summary.push('About page created');
  }

  if (!(await ContactSettingsModel.exists({ key: 'contact' }))) {
    // Intentionally empty: real contact details must be entered by an administrator.
    await ContactSettingsModel.create({ key: 'contact' });
    summary.push('Empty contact settings created');
  }

  let created = 0;
  for (const [index, service] of serviceSeeds.entries()) {
    const result = await ServiceModel.updateOne(
      { slug: service.slug },
      {
        $setOnInsert: {
          ...service,
          fullDescription: sanitizeRichText(service.fullDescription),
          order: index,
          status: 'published',
          seo: { title: `${service.title} | KickSpark Technologies`, description: service.shortDescription.slice(0, 160) },
        },
      },
      { upsert: true },
    );
    created += result.upsertedCount;
  }
  summary.push(`${created} service(s) created`);

  const categoryIds = new Map<string, unknown>();
  for (const category of categorySeeds) {
    const doc = await BlogCategoryModel.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true, new: true },
    );
    categoryIds.set(category.slug, doc._id);
  }

  created = 0;
  const now = Date.now();
  for (const [index, post] of postSeeds.entries()) {
    const content = sanitizeRichText(post.content);
    const result = await BlogPostModel.updateOne(
      { slug: post.slug },
      {
        $setOnInsert: {
          ...post,
          content,
          authorName: 'KickSpark Team',
          category: categoryIds.get(post.category) ?? null,
          readingTime: estimateReadingTime(content),
          publishedAt: post.status === 'published' ? new Date(now - index * 86_400_000 * 7) : null,
          seo: { title: post.title.slice(0, 70), description: post.excerpt.slice(0, 160) },
        },
      },
      { upsert: true },
    );
    created += result.upsertedCount;
  }
  summary.push(`${created} blog post(s) created`);

  created = 0;
  for (const [index, faq] of faqSeeds.entries()) {
    const result = await FaqModel.updateOne(
      { question: faq.question },
      { $setOnInsert: { ...faq, order: index, isActive: true } },
      { upsert: true },
    );
    created += result.upsertedCount;
  }
  summary.push(`${created} FAQ(s) created`);

  if (withPlaceholders && (await TeamMemberModel.countDocuments()) === 0) {
    await TeamMemberModel.insertMany(
      teamPlaceholderSeeds.map((member, index) => ({ ...member, order: index, isActive: true, isFeatured: true })),
    );
    summary.push(`${teamPlaceholderSeeds.length} clearly marked team placeholder(s) created`);
  }

  console.log('Seed complete:\n' + summary.map((line) => `  - ${line}`).join('\n'));
}

seed()
  .catch((err: unknown) => {
    console.error('Seed failed:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase().catch(() => undefined));
