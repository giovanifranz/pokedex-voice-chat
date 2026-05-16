import { tool } from "ai";
import { z } from "zod";

import {
  abilityResultSchema,
  errorResultSchema,
  getAbility,
  getPokemon,
  getPokemonMoves,
  getPokemonSpecies,
  getType,
  movesResultSchema,
  pokemonResultSchema,
  speciesResultSchema,
  typeResultSchema,
} from "@/lib/pokeapi";

const nameInput = z.object({
  name: z
    .string()
    .min(1)
    .describe(
      "Lowercase English identifier used by PokeAPI (e.g. 'pikachu', 'charizard', 'mr-mime')."
    ),
});

const movesInput = z.object({
  maxLevel: z
    .number()
    .int()
    .positive()
    .max(100)
    .default(100)
    .describe("Maximum level to include (1-100). Defaults to 100."),
  name: z.string().min(1).describe("Lowercase English Pokémon name."),
  versionGroup: z
    .string()
    .optional()
    .describe(
      "PokeAPI version_group slug (e.g. 'scarlet-violet', 'sword-shield', 'red-blue'). Defaults to 'scarlet-violet'."
    ),
});

export const tools = {
  get_ability: tool({
    description:
      "Descreve o efeito de uma habilidade de Pokémon (ex.: 'static', 'levitate').",
    execute: ({ name }) => getAbility(name),
    inputSchema: nameInput,
    outputSchema: z.union([abilityResultSchema, errorResultSchema]),
  }),
  get_pokemon: tool({
    description:
      "Busca dados de um Pokémon na Pokédex: tipos, altura, peso, habilidades e stats base. Use o identificador em minúsculas (ex.: 'pikachu', 'mewtwo').",
    execute: ({ name }) => getPokemon(name),
    inputSchema: nameInput,
    outputSchema: z.union([pokemonResultSchema, errorResultSchema]),
  }),
  get_pokemon_moves: tool({
    description:
      "Lista golpes/ataques que um Pokémon aprende por nível em uma versão dos jogos. Use para perguntas sobre 'ataques', 'golpes', 'movimentos', 'moves' até determinado level.",
    execute: ({ name, maxLevel, versionGroup }) =>
      getPokemonMoves(name, { maxLevel, versionGroup }),
    inputSchema: movesInput,
    outputSchema: z.union([movesResultSchema, errorResultSchema]),
  }),
  get_pokemon_species: tool({
    description:
      "Busca informações da espécie de um Pokémon: descrição, geração, habitat, cor, se é lendário ou mítico.",
    execute: ({ name }) => getPokemonSpecies(name),
    inputSchema: nameInput,
    outputSchema: z.union([speciesResultSchema, errorResultSchema]),
  }),
  get_type: tool({
    description:
      "Retorna fraquezas, resistências e imunidades de um tipo de Pokémon (ex.: 'fire', 'water', 'electric').",
    execute: ({ name }) => getType(name),
    inputSchema: nameInput,
    outputSchema: z.union([typeResultSchema, errorResultSchema]),
  }),
};
