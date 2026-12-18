import { decode, type State } from './learning'

/** Export the same plain v1 profile accepted by import, without changing live drafts. */
export function portableProfile(state: State): string {
  const validated = decode(JSON.stringify(state))
  return JSON.stringify(validated)
}
