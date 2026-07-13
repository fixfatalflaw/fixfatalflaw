import { afterEach, beforeEach, describe, expect, it, vitest } from "vitest";
import { createBatchFetcher } from "../src/index";

beforeEach(() => {
  vitest.useFakeTimers();
});

afterEach(() => {
  vitest.useRealTimers();
});

const createTestableFn = () =>
  vitest.fn((ids: number[]) =>
    Promise.resolve(
      ids.reduce<Record<string, { id: number }>>((acc, id) => {
        if (!acc[id]) {
          acc[id] = { id };
        }
        return acc;
      }, {}),
    ),
  );

describe("createBatchFetcher", () => {
  it("should not be called", async () => {
    const fn = createTestableFn();

    createBatchFetcher(fn);

    await vitest.advanceTimersByTimeAsync(100);
    expect(fn).toHaveBeenCalledTimes(0);
  });

  it("should not be called immediately", () => {
    const id = 321;
    const fn = createTestableFn();

    const batchedFn = createBatchFetcher(fn);
    batchedFn(id);
    expect(fn).toHaveBeenCalledTimes(0);
  });

  it("should return promise", () => {
    const id = 321;
    const fn = createTestableFn();

    const batchedFn = createBatchFetcher(fn);

    const result = batchedFn(id);
    expect(result).toBeInstanceOf(Promise);
  });

  it("should call with one id", async () => {
    const id = 321;
    const fn = createTestableFn();

    const batchedFn = createBatchFetcher(fn);

    const result = batchedFn(id);
    await vitest.advanceTimersByTimeAsync(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith([id]);
    expect(await result).toEqual({ id });
  });

  it("should be called once with all ids", async () => {
    const ids = [321, 555, 123];
    const fn = createTestableFn();

    const batchedFn = createBatchFetcher(fn);

    const results = ids.map(batchedFn);

    await vitest.advanceTimersByTimeAsync(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(ids);
    for (let index = 0; index < ids.length; index++) {
      const theId = ids[index];
      expect(await results[index]).toEqual({ id: theId });
    }
  });

  it("should do 2 batched calls", async () => {
    const ids1 = [321, 555, 123];
    const ids2 = [111, 555, 222];
    const fn = createTestableFn();

    const batchedFn = createBatchFetcher(fn);

    const results1 = ids1.map(batchedFn);
    await vitest.advanceTimersByTimeAsync(100);
    const results2 = ids2.map(batchedFn);
    await vitest.advanceTimersByTimeAsync(100);

    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenNthCalledWith(1, ids1);
    expect(fn).toHaveBeenNthCalledWith(2, ids2);

    for (let index = 0; index < ids2.length; index++) {
      const theId = ids2[index];
      expect(await results2[index]).toEqual({ id: theId });
    }
  });
});
