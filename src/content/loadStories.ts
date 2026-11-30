import storiesData from "./stories.en.json" with { type: "json" };

/** One illustrated scene of an animal's story: its image id and the caption lines (shown one by one). */
export type StoryScene = {
  id: string;
  lines: string[];
  /** A page that backs what the caption says (shown on the final card), when the caption states a place or a fact. */
  source?: string;
};

export type AnimalStory = {
  /** "his" or "her": the button reads "Hear his story" / "Hear her story". */
  pronoun: "his" | "her";
  /** The line the animal says when it wakes (the same text is in animals.json). */
  wakeLine: string;
  scenes: StoryScene[];
};

export const STORY_UI = storiesData.ui;

/** Texts of the small interactions (tiger, saiga, seal). */
export const INTERACTION_TEXT = storiesData.interactions;

const stories = storiesData.stories as Record<string, AnimalStory>;

/** The animals that have a short story (the snow leopard has her own decision room). */
export const STORY_ANIMAL_IDS: readonly string[] = Object.keys(stories);

export function hasStory(animalId: string): boolean {
  return Object.hasOwn(stories, animalId);
}

export function getStory(animalId: string): AnimalStory | null {
  return hasStory(animalId) ? stories[animalId]! : null;
}
