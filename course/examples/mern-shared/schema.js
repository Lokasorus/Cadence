import {z} from "zod";
export const Draft = z.strictObject({title:z.string().trim().min(1).max(24)});
export const Created = Draft.extend({id:z.number().int().positive()});
