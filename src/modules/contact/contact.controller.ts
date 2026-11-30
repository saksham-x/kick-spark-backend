import type { Request, Response } from 'express';
import { logger } from '../../config/logger';
import { sendSuccess } from '../../utils/apiResponse';
import * as contact from './contact.service';
import type { CreateEnquiryInput, ListEnquiriesQuery, UpdateContactSettingsInput, UpdateEnquiryInput } from './contact.validation';

const SUBMITTED_MESSAGE = "Thank you for reaching out. We'll get back to you soon.";

export async function getSettings(_req: Request, res: Response) {
  sendSuccess(res, await contact.getContactSettings());
}

export async function updateSettings(req: Request, res: Response) {
  sendSuccess(res, await contact.updateContactSettings(req.body as UpdateContactSettingsInput), {
    message: 'Contact settings updated',
  });
}

export async function submitEnquiry(req: Request, res: Response) {
  const result = await contact.createEnquiry(req.body as CreateEnquiryInput);
  if (!result) {
    // Honeypot triggered. Log only the fact, never the submitted content.
    logger.info({ ip: req.ip }, 'Contact enquiry discarded by honeypot');
  }
  sendSuccess(res, null, { status: 201, message: SUBMITTED_MESSAGE });
}

export async function listEnquiries(req: Request, res: Response) {
  const { items, meta } = await contact.listEnquiries(req.query as unknown as ListEnquiriesQuery);
  sendSuccess(res, items, { meta });
}

export async function getEnquiry(req: Request, res: Response) {
  sendSuccess(res, await contact.getEnquiry(req.params.id as string));
}

export async function updateEnquiry(req: Request, res: Response) {
  sendSuccess(res, await contact.updateEnquiry(req.params.id as string, req.body as UpdateEnquiryInput), {
    message: 'Enquiry updated',
  });
}

export async function deleteEnquiry(req: Request, res: Response) {
  await contact.deleteEnquiry(req.params.id as string);
  sendSuccess(res, null, { message: 'Enquiry deleted' });
}
