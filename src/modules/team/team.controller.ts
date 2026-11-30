import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import * as team from './team.service';
import type { CreateTeamMemberInput, ListTeamQuery, UpdateTeamMemberInput } from './team.validation';

export async function list(req: Request, res: Response) {
  const { items, meta } = await team.listTeamMembers(req.query as unknown as ListTeamQuery);
  sendSuccess(res, items, { meta });
}

export async function getOne(req: Request, res: Response) {
  sendSuccess(res, await team.getTeamMember(req.params.id as string));
}

export async function create(req: Request, res: Response) {
  sendSuccess(res, await team.createTeamMember(req.body as CreateTeamMemberInput), { status: 201, message: 'Team member created' });
}

export async function update(req: Request, res: Response) {
  sendSuccess(res, await team.updateTeamMember(req.params.id as string, req.body as UpdateTeamMemberInput), {
    message: 'Team member updated',
  });
}

export async function remove(req: Request, res: Response) {
  await team.deleteTeamMember(req.params.id as string);
  sendSuccess(res, null, { message: 'Team member deleted' });
}

export async function reorder(req: Request, res: Response) {
  await team.reorderTeamMembers((req.body as { ids: string[] }).ids);
  sendSuccess(res, null, { message: 'Team order updated' });
}

export async function listPublic(_req: Request, res: Response) {
  sendSuccess(res, await team.listActiveTeamMembers());
}
