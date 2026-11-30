import { BlogPostModel } from '../blog/blog.model';
import { ContactEnquiryModel } from '../contact/contact.model';
import { FaqModel } from '../faq/faq.model';
import { ServiceModel } from '../services/service.model';
import { TeamMemberModel } from '../team/team.model';

interface RecentItem {
  type: 'service' | 'blog' | 'team' | 'faq';
  id: string;
  title: string;
  status?: string;
  updatedAt: Date;
}

export async function getDashboardStats() {
  const [
    totalServices,
    publishedServices,
    totalPosts,
    publishedPosts,
    draftPosts,
    totalTeamMembers,
    activeTeamMembers,
    activeFaqs,
    totalFaqs,
    totalEnquiries,
    unreadEnquiries,
    recentEnquiries,
    services,
    posts,
    members,
    faqs,
  ] = await Promise.all([
    ServiceModel.countDocuments(),
    ServiceModel.countDocuments({ status: 'published' }),
    BlogPostModel.countDocuments(),
    BlogPostModel.countDocuments({ status: 'published' }),
    BlogPostModel.countDocuments({ status: 'draft' }),
    TeamMemberModel.countDocuments(),
    TeamMemberModel.countDocuments({ isActive: true }),
    FaqModel.countDocuments({ isActive: true }),
    FaqModel.countDocuments(),
    ContactEnquiryModel.countDocuments({ isArchived: false }),
    ContactEnquiryModel.countDocuments({ isRead: false, isArchived: false }),
    ContactEnquiryModel.find({ isArchived: false })
      .select('fullName email subject interestedService isRead isReplied createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    ServiceModel.find().select('title status updatedAt').sort({ updatedAt: -1 }).limit(5).lean(),
    BlogPostModel.find().select('title status updatedAt').sort({ updatedAt: -1 }).limit(5).lean(),
    TeamMemberModel.find().select('fullName isActive updatedAt').sort({ updatedAt: -1 }).limit(5).lean(),
    FaqModel.find().select('question isActive updatedAt').sort({ updatedAt: -1 }).limit(5).lean(),
  ]);

  const recentlyUpdated: RecentItem[] = [
    ...services.map((s) => ({ type: 'service' as const, id: String(s._id), title: s.title, status: s.status, updatedAt: s.updatedAt })),
    ...posts.map((p) => ({ type: 'blog' as const, id: String(p._id), title: p.title, status: p.status, updatedAt: p.updatedAt })),
    ...members.map((m) => ({
      type: 'team' as const,
      id: String(m._id),
      title: m.fullName,
      status: m.isActive ? 'active' : 'inactive',
      updatedAt: m.updatedAt,
    })),
    ...faqs.map((f) => ({
      type: 'faq' as const,
      id: String(f._id),
      title: f.question,
      status: f.isActive ? 'active' : 'inactive',
      updatedAt: f.updatedAt,
    })),
  ]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 8);

  return {
    stats: {
      totalServices,
      publishedServices,
      totalPosts,
      publishedPosts,
      draftPosts,
      totalTeamMembers,
      activeTeamMembers,
      totalFaqs,
      activeFaqs,
      totalEnquiries,
      unreadEnquiries,
    },
    recentEnquiries,
    recentlyUpdated,
  };
}
