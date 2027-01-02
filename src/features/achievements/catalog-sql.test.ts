import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS } from "./catalog";

const directory = join(process.cwd(), "supabase/migrations");
const sql = readdirSync(directory)
  .map((file) => readFileSync(join(directory, file), "utf8"))
  .join("\n");

/** Rows like ('volume-10', 'volume', 10), per game, from every migration. */
const databaseRules = [
  ...sql.matchAll(
    /insert into public\.achievement_rules[\s\S]*?array\[([^\]]+)\][\s\S]*?;/g
  ),
].flatMap(([statement, scopes]) =>
  [...scopes.matchAll(/'(\w+)'/g)].flatMap(([, scope]) =>
    [...statement.matchAll(/\('([\w-]+)', '(\w+)', (\d+)\)/g)].map(
      ([, key, metric, threshold]) =>
        `${scope}/${key} ${metric} ${Number(threshold)}`
    )
  )
);

describe("achievement rules in the database", () => {
  it("are the same 132 badges as the catalog", () => {
    const catalogRules = ACHIEVEMENTS.map(
      (item) => `${item.id} ${item.metric} ${item.threshold}`
    );

    expect(databaseRules).toHaveLength(132);
    expect(databaseRules.toSorted()).toEqual(catalogRules.toSorted());
  });
});
