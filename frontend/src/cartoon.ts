import type { Cue, Project } from './types';

export interface CartoonCharacter {
  id: string;
  name: string;
  role: string;
  voice: string;
  skin: string;
  outfit: string;
  hair: 'short' | 'bun' | 'scarf' | 'bald';
}

export const CARTOON_LOOKS = ['storybook', 'ink', 'chibi'] as const;
export const CARTOON_ENVIRONMENTS = ['home', 'street', 'village', 'school', 'night'] as const;
export const CARTOON_CAMERAS = ['wide', 'medium', 'close'] as const;
export const CARTOON_EXPRESSIONS = ['neutral', 'happy', 'sad', 'surprised'] as const;
export const CARTOON_ACTIONS = ['stand', 'talk', 'wave', 'walk', 'think', 'show', 'reach'] as const;
export const CARTOON_PROPS = ['none', 'key', 'book', 'bag', 'phone', 'cup', 'umbrella', 'letter', 'magnet'] as const;

export interface CartoonActor {
  character_id: string;
  x: number;
  expression: typeof CARTOON_EXPRESSIONS[number];
  action: typeof CARTOON_ACTIONS[number];
  prop?: typeof CARTOON_PROPS[number];
}

export interface CartoonShot {
  environment: typeof CARTOON_ENVIRONMENTS[number];
  camera: typeof CARTOON_CAMERAS[number];
  actors: CartoonActor[];
}

export interface CartoonPlan {
  version: 1;
  shots: CartoonShot[];
}

export interface CartoonProject {
  characters: CartoonCharacter[];
  look: typeof CARTOON_LOOKS[number];
  model?: string;
  plan?: CartoonPlan;
  planInput?: string;
}

export const CARTOON_CAST: CartoonCharacter[] = [
  { id: 'mili', name: 'মিলি', role: 'Curious schoolgirl who asks quick, direct questions', voice: 'bn-BD-NabanitaNeural', skin: '#a7684a', outfit: '#d57857', hair: 'bun' },
  { id: 'emon', name: 'ইমন', role: 'Resourceful boy who makes things from found objects', voice: 'bn-BD-PradeepNeural', skin: '#bd8056', outfit: '#52757d', hair: 'short' },
  { id: 'rokeya', name: 'রোকেয়া', role: 'Patient grandmother with a wry sense of humour', voice: 'bn-BD-NabanitaNeural', skin: '#9d5f42', outfit: '#88648d', hair: 'scarf' },
  { id: 'shafiq', name: 'শফিক', role: 'Tea-stall owner who knows everyone in the neighbourhood', voice: 'bn-BD-PradeepNeural', skin: '#995c43', outfit: '#708450', hair: 'bald' },
];

export const CARTOON_CAST_STORAGE_KEY = 'vidcraft-cartoon-cast';

export function cartoonPlanInput(cues: Cue[]): string {
  // Actor direction becomes stale when the script changes. Timing and caption edits
  // are consumed directly by the player and do not require another model call.
  return JSON.stringify(cues.map(({ title, text, character_id }) => [title, text, character_id]));
}

export function hasCurrentCartoonPlan(project: Project): boolean {
  return !!project.cartoon?.plan && project.cartoon.planInput === cartoonPlanInput(project.cues);
}

export function cartoonSceneRequest(project: Project, cartoon: CartoonProject) {
  return {
    name: project.name, aspect: project.aspect, look: cartoon.look,
    characters: cartoon.characters, cues: project.cues, account: project.agyAccount, model: cartoon.model,
  };
}

export async function cartoonRequest<T>(base: string, path: 'script' | 'scenes' | 'scene-prompt' | 'scene-import', body: object): Promise<T> {
  const response = await fetch(`${base.replace(/\/$/, '')}/ai/cartoon/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(typeof result?.detail === 'string' ? result.detail : `Scene service request failed (HTTP ${response.status}).`);
  }
  return result;
}

