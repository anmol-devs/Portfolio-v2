import { model, models, type Document, type Model, type Schema } from "mongoose";

export function getModel<T extends Document>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? model<T>(name, schema);
}
