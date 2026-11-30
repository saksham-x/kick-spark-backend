import type { FilterQuery } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildMeta, buildSort, paginate } from '../../utils/pagination';
import { searchRegex } from '../../utils/regex';
import { ContactEnquiryModel, ContactSettingsModel, type ContactEnquiry } from './contact.model';
import type { CreateEnquiryInput, ListEnquiriesQuery, UpdateContactSettingsInput, UpdateEnquiryInput } from './contact.validation';

// ---------- Settings (singleton) ----------

export async function getContactSettings() {
  return ContactSettingsModel.findOneAndUpdate(
    { key: 'contact' },
    { $setOnInsert: { key: 'contact' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
}

export async function updateContactSettings(input: UpdateContactSettingsInput) {
  return ContactSettingsModel.findOneAndUpdate(
    { key: 'contact' },
    { $set: input },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();
}

// ---------- Enquiries ----------

/** Returns null when the honeypot was filled (the bot gets a normal-looking success response). */
export async function createEnquiry(input: CreateEnquiryInput) {
  const { website, ...data } = input;
  if (website && website.trim() !== '') return null;
  const enquiry = await ContactEnquiryModel.create(data);
  return { id: enquiry.id as string };
}

function statusFilter(status: ListEnquiriesQuery['status']): FilterQuery<ContactEnquiry> {
  switch (status) {
    case 'unread':
      return { isRead: false, isArchived: false };
    case 'read':
      return { isRead: true, isArchived: false };
    case 'replied':
      return { isReplied: true, isArchived: false };
    case 'archived':
      return { isArchived: true };
    default:
      return { isArchived: false };
  }
}

export async function listEnquiries(query: ListEnquiriesQuery) {
  const filter = statusFilter(query.status);
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ fullName: rx }, { email: rx }, { subject: rx }, { companyName: rx }, { interestedService: rx }];
  }
  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    ContactEnquiryModel.find(filter).sort(buildSort(query.sort, query.order)).skip(skip).limit(limit).lean(),
    ContactEnquiryModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function getEnquiry(id: string) {
  const enquiry = await ContactEnquiryModel.findById(id).lean();
  if (!enquiry) throw AppError.notFound('Enquiry not found');
  return enquiry;
}

export async function updateEnquiry(id: string, input: UpdateEnquiryInput) {
  const update: Record<string, unknown> = { ...input };
  if (input.isReplied === true) {
    update.repliedAt = new Date();
    update.isRead = true;
  }
  if (input.isReplied === false) update.repliedAt = null;

  const enquiry = await ContactEnquiryModel.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true }).lean();
  if (!enquiry) throw AppError.notFound('Enquiry not found');
  return enquiry;
}

export async function deleteEnquiry(id: string) {
  const deleted = await ContactEnquiryModel.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Enquiry not found');
}
