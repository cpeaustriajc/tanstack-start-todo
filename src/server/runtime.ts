import { ManagedRuntime } from "effect";

import { Database } from "#/server/db/database.ts";

export type AppServices = Database;
export const makeRuntime = () => ManagedRuntime.make(Database.layer);
export const runtime = makeRuntime();
