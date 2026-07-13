# @fixfatalflaw/create-batch-fetcher

Batch multiple single-key requests into one fetch call. Call the returned function with individual keys — all keys requested within the delay window are collected and fetched in a single batched call, and each caller gets its own value back.

Useful for deduplicating and batching requests to an API that supports fetching many items at once (a lightweight alternative to DataLoader, without caching).

## Install

```sh
npm install @fixfatalflaw/create-batch-fetcher
```

## Usage

```ts
import { createBatchFetcher } from "@fixfatalflaw/create-batch-fetcher";

const fetchUser = createBatchFetcher(
  async (ids: number[]) => {
    const users = await api.getUsers(ids); // one request for all ids
    return Object.fromEntries(users.map((u) => [u.id, u]));
  },
  { delay: 50 }, // ms to wait while collecting keys (default: 50)
);

// These three calls result in ONE api.getUsers([1, 2, 3]) request:
const [a, b, c] = await Promise.all([fetchUser(1), fetchUser(2), fetchUser(3)]);
```

The batch `fetcher` receives the deduplicated list of keys and must return a record mapping each key to its value. If a requested key is missing from the result, the corresponding promise rejects with `Value not found for key: <key>`.

## API

### `createBatchFetcher(fetcher, options?)`

- `fetcher: (keys: Key[]) => Promise<Record<Key, Value>>` — called once per batch with all collected keys.
- `options.delay?: number` — batching window in milliseconds, default `50`.

Returns `(key: Key) => Promise<Value>`.

## License

MIT © Edgar Abgaryan
