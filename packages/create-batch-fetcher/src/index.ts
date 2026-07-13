import { wait } from "@fixfatalflaw/wait";

export const createBatchFetcher = <Key extends string | number, Value>(
  fetcher: (keys: Key[]) => Promise<Record<Key, Value>>,
  options?: {
    delay?: number
  },
) => {
  const theDelay = options?.delay ?? 50;
  const buffer = new Set<Key>();

  let responsePromise: null | ReturnType<typeof fetcher>;

  return async (key: Key): Promise<Value> => {
    buffer.add(key);

    if (!responsePromise) {
      responsePromise = wait(theDelay).then(() => {
        responsePromise = null;
        const theKeys = Array.from(buffer);
        buffer.clear();
        return fetcher(theKeys);
      });
    }

    const result = await responsePromise;
    if (!(key in result)) {
      throw new Error(`Value not found for key: ${key}`);
    }

    return result[key]!;
  };
};