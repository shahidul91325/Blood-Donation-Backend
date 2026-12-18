import { ObjectId } from "mongodb";

/**
 * Normalises an id string for MongoDB queries.
 *
 * Better Auth's Mongo adapter lets the driver generate native `ObjectId`
 * `_id`s, while other writes may use string ids — both forms exist in the
 * wild, so queries must convert a 24-hex string to `ObjectId` and pass any
 * other id through unchanged.
 */
export function toMongoId(value: string): ObjectId | string {
  return /^[0-9a-fA-F]{24}$/.test(value) ? new ObjectId(value) : value;
}
