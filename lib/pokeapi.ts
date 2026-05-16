import "server-only";
import { PokemonClient } from "pokenode-ts";
import { z } from "zod";

const client = new PokemonClient();

interface FlavorEntry {
  flavor_text: string;
  language: { name: string };
}
interface EffectEntry {
  effect: string;
  short_effect: string;
  language: { name: string };
}

const WHITESPACE_RE = /\s+/gu;
const NEWLINE_RE = /[\f\n]/gu;

export const pokemonResultSchema = z.object({
  abilities: z.array(z.object({ hidden: z.boolean(), name: z.string() })),
  baseExperience: z.number().nullable(),
  heightDecimeters: z.number(),
  id: z.number(),
  name: z.string(),
  stats: z.record(z.string(), z.number()),
  types: z.array(z.string()),
  weightHectograms: z.number(),
});

export const speciesResultSchema = z.object({
  color: z.string().nullable(),
  description: z.string().nullable(),
  generation: z.string(),
  habitat: z.string().nullable(),
  id: z.number(),
  isLegendary: z.boolean(),
  isMythical: z.boolean(),
  name: z.string(),
});

export const typeResultSchema = z.object({
  immuneTo: z.array(z.string()),
  name: z.string(),
  resists: z.array(z.string()),
  strongAgainst: z.array(z.string()),
  weakTo: z.array(z.string()),
});

export const abilityResultSchema = z.object({
  effect: z.string().nullable(),
  name: z.string(),
});

export const moveLearnSchema = z.object({
  level: z.number().int().nonnegative(),
  method: z.string(),
  name: z.string(),
});

export const movesResultSchema = z.object({
  maxLevel: z.number(),
  moves: z.array(moveLearnSchema),
  pokemon: z.string(),
  versionGroup: z.string(),
});

export const errorResultSchema = z.object({
  error: z.enum(["not_found", "pokeapi_unavailable", "parse_failed"]),
});

export type PokemonResult = z.infer<typeof pokemonResultSchema>;
export type SpeciesResult = z.infer<typeof speciesResultSchema>;
export type TypeResult = z.infer<typeof typeResultSchema>;
export type AbilityResult = z.infer<typeof abilityResultSchema>;
export type MovesResult = z.infer<typeof movesResultSchema>;
export type ErrorResult = z.infer<typeof errorResultSchema>;

const normalize = (name: string) =>
  name.trim().toLowerCase().replace(WHITESPACE_RE, "-");

const isNotFound = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const status =
    (error as { response?: { status?: number }; status?: number }).response
      ?.status ?? (error as { status?: number }).status;
  return status === 404;
};

const flavorPtBr = (entries: FlavorEntry[]): string | null =>
  entries.find((e) => e.language.name === "pt-br" || e.language.name === "pt")
    ?.flavor_text ??
  entries.find((e) => e.language.name === "en")?.flavor_text ??
  null;

const effectPreferred = (entries: EffectEntry[]): EffectEntry | null =>
  entries.find((e) => e.language.name === "en") ?? entries[0] ?? null;

const toError = (error: unknown): ErrorResult =>
  isNotFound(error) ? { error: "not_found" } : { error: "pokeapi_unavailable" };

const safeParse = <T>(
  schema: z.ZodType<T>,
  payload: unknown
): T | ErrorResult => {
  const result = schema.safeParse(payload);
  return result.success ? result.data : { error: "parse_failed" };
};

export const getPokemon = async (
  name: string
): Promise<PokemonResult | ErrorResult> => {
  try {
    const data = await client.getPokemonByName(normalize(name));
    return safeParse(pokemonResultSchema, {
      abilities: data.abilities.map((a) => ({
        hidden: a.is_hidden,
        name: a.ability.name,
      })),
      baseExperience: data.base_experience ?? null,
      heightDecimeters: data.height,
      id: data.id,
      name: data.name,
      stats: Object.fromEntries(
        data.stats.map((s) => [s.stat.name, s.base_stat])
      ),
      types: data.types.map((t) => t.type.name),
      weightHectograms: data.weight,
    });
  } catch (error) {
    return toError(error);
  }
};

export const getPokemonSpecies = async (
  name: string
): Promise<SpeciesResult | ErrorResult> => {
  try {
    const data = await client.getPokemonSpeciesByName(normalize(name));
    return safeParse(speciesResultSchema, {
      color: data.color?.name ?? null,
      description:
        flavorPtBr(data.flavor_text_entries)?.replace(NEWLINE_RE, " ") ?? null,
      generation: data.generation.name,
      habitat: data.habitat?.name ?? null,
      id: data.id,
      isLegendary: data.is_legendary,
      isMythical: data.is_mythical,
      name: data.name,
    });
  } catch (error) {
    return toError(error);
  }
};

export const getType = async (
  name: string
): Promise<TypeResult | ErrorResult> => {
  try {
    const data = await client.getTypeByName(normalize(name));
    return safeParse(typeResultSchema, {
      immuneTo: data.damage_relations.no_damage_from.map((e) => e.name),
      name: data.name,
      resists: data.damage_relations.half_damage_from.map((e) => e.name),
      strongAgainst: data.damage_relations.double_damage_to.map((e) => e.name),
      weakTo: data.damage_relations.double_damage_from.map((e) => e.name),
    });
  } catch (error) {
    return toError(error);
  }
};

export const getAbility = async (
  name: string
): Promise<AbilityResult | ErrorResult> => {
  try {
    const data = await client.getAbilityByName(normalize(name));
    const entry = effectPreferred(data.effect_entries);
    return safeParse(abilityResultSchema, {
      effect: entry?.short_effect ?? entry?.effect ?? null,
      name: data.name,
    });
  } catch (error) {
    return toError(error);
  }
};

interface GetMovesOptions {
  maxLevel?: number;
  versionGroup?: string;
}

const DEFAULT_VERSION_GROUP = "scarlet-violet";

export const getPokemonMoves = async (
  name: string,
  { maxLevel = 100, versionGroup = DEFAULT_VERSION_GROUP }: GetMovesOptions = {}
): Promise<MovesResult | ErrorResult> => {
  try {
    const data = await client.getPokemonByName(normalize(name));
    const learned = data.moves.flatMap((m) => {
      const detail = m.version_group_details.find(
        (v) =>
          v.version_group.name === versionGroup &&
          v.move_learn_method.name === "level-up" &&
          v.level_learned_at > 0 &&
          v.level_learned_at <= maxLevel
      );
      if (!detail) {
        return [];
      }
      return [
        {
          level: detail.level_learned_at,
          method: "level-up",
          name: m.move.name,
        },
      ];
    });
    learned.sort((a, b) => a.level - b.level);
    return safeParse(movesResultSchema, {
      maxLevel,
      moves: learned,
      pokemon: data.name,
      versionGroup,
    });
  } catch (error) {
    return toError(error);
  }
};
