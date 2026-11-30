import type { Model } from 'mongoose';

/** Persists a new display order: an item's position in `ids` becomes its `order` value. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function reorderDocuments(model: Model<any>, ids: string[]): Promise<void> {
  await model.bulkWrite(
    ids.map((id, index) => ({
      updateOne: { filter: { _id: id }, update: { $set: { order: index } } },
    })),
  );
}
