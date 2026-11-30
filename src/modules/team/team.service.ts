import type { FilterQuery } from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildMeta, buildSort, paginate } from '../../utils/pagination';
import { searchRegex } from '../../utils/regex';
import { reorderDocuments } from '../../utils/reorder';
import { TeamMemberModel, type TeamMember } from './team.model';
import type { CreateTeamMemberInput, ListTeamQuery, UpdateTeamMemberInput } from './team.validation';

export async function listTeamMembers(query: ListTeamQuery) {
  const filter: FilterQuery<TeamMember> = {};
  if (query.active !== undefined) filter.isActive = query.active;
  if (query.featured !== undefined) filter.isFeatured = query.featured;
  if (query.search) {
    const rx = searchRegex(query.search);
    filter.$or = [{ fullName: rx }, { designation: rx }, { email: rx }];
  }
  const { skip, limit } = paginate(query.page, query.limit);
  const [items, total] = await Promise.all([
    TeamMemberModel.find(filter).sort(buildSort(query.sort, query.order)).skip(skip).limit(limit).lean(),
    TeamMemberModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function getTeamMember(id: string) {
  const member = await TeamMemberModel.findById(id).lean();
  if (!member) throw AppError.notFound('Team member not found');
  return member;
}

export async function createTeamMember(input: CreateTeamMemberInput) {
  const order = input.order ?? (await TeamMemberModel.countDocuments());
  const member = await TeamMemberModel.create({ ...input, order });
  return member.toObject();
}

export async function updateTeamMember(id: string, input: UpdateTeamMemberInput) {
  const member = await TeamMemberModel.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true }).lean();
  if (!member) throw AppError.notFound('Team member not found');
  return member;
}

export async function deleteTeamMember(id: string) {
  const deleted = await TeamMemberModel.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Team member not found');
}

export async function reorderTeamMembers(ids: string[]) {
  await reorderDocuments(TeamMemberModel, ids);
}

const PUBLIC_FIELDS = 'fullName designation bio profileImage email linkedinUrl githubUrl order isFeatured';

export async function listActiveTeamMembers() {
  return TeamMemberModel.find({ isActive: true }).select(PUBLIC_FIELDS).sort({ order: 1, _id: 1 }).lean();
}

export async function listFeaturedTeamMembers(limit = 4) {
  return TeamMemberModel.find({ isActive: true, isFeatured: true }).select(PUBLIC_FIELDS).sort({ order: 1, _id: 1 }).limit(limit).lean();
}
