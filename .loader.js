import { resolve as resolvePath, isAbsolute } from 'path';
import { pathToFileURL } from 'url';

export async function resolve(specifier, context, defaultResolve) {
  if (isAbsolute(specifier) && !specifier.startsWith('file:')) {
    const url = pathToFileURL(specifier).href;
    return defaultResolve(url, context, defaultResolve);
  }
  return defaultResolve(specifier, context, defaultResolve);
}
