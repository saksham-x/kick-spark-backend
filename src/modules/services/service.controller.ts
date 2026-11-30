import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import * as service from './service.service';
import type { CreateServiceInput, ListServicesQuery, UpdateServiceInput } from './service.validation';

export async function list(req: Request, res: Response) {
  const { items, meta } = await service.listServices(req.query as unknown as ListServicesQuery);
  sendSuccess(res, items, { meta });
}

export async function getOne(req: Request, res: Response) {
  sendSuccess(res, await service.getServiceById(req.params.id as string));
}

export async function create(req: Request, res: Response) {
  sendSuccess(res, await service.createService(req.body as CreateServiceInput), { status: 201, message: 'Service created' });
}

export async function update(req: Request, res: Response) {
  sendSuccess(res, await service.updateService(req.params.id as string, req.body as UpdateServiceInput), { message: 'Service updated' });
}

export async function remove(req: Request, res: Response) {
  await service.deleteService(req.params.id as string);
  sendSuccess(res, null, { message: 'Service deleted' });
}

export async function reorder(req: Request, res: Response) {
  await service.reorderServices((req.body as { ids: string[] }).ids);
  sendSuccess(res, null, { message: 'Service order updated' });
}

export async function listPublic(_req: Request, res: Response) {
  sendSuccess(res, await service.listPublishedServices());
}

export async function getPublic(req: Request, res: Response) {
  sendSuccess(res, await service.getPublishedServiceBySlug(req.params.slug as string));
}
