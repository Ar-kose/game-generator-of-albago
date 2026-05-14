import type { RecipePlugin, RecipeKind } from './types';

const registry = new Map<RecipeKind, RecipePlugin>();

export function registerRecipe(plugin: RecipePlugin): void {
  if (registry.has(plugin.kind)) {
    console.warn(`Recipe "${plugin.kind}" is being overwritten`);
  }
  registry.set(plugin.kind, plugin);
}

export function getRecipe(kind: RecipeKind): RecipePlugin | undefined {
  return registry.get(kind);
}

export function getRecipeByTemplate(template: string): RecipePlugin | undefined {
  for (const recipe of registry.values()) {
    if (recipe.templates.includes(template)) return recipe;
  }
  return undefined;
}

export function getAllRecipes(): RecipePlugin[] {
  return [...registry.values()];
}
