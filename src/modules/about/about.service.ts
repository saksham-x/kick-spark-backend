import { AboutModel } from './about.model';
import type { UpdateAboutInput } from './about.validation';

/** Returns the singleton, creating an empty one on first access. */
export async function getAbout() {
  return AboutModel.findOneAndUpdate(
    { key: 'about' },
    { $setOnInsert: { key: 'about' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
}

export async function updateAbout(input: UpdateAboutInput) {
  return AboutModel.findOneAndUpdate(
    { key: 'about' },
    { $set: input },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();
}
