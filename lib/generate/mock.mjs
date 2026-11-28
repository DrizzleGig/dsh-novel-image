const MOCK_PNG = "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAFZSURBVHhe7dIxDsMwDEPR3qhHyN77j71G5hYZAnT4sKVYcoyKw1sINKKJPp6v7VOZBqCwEg1AYSUagMJKNACFlWgACivRABRWMnWAfX+b0e8zpA9Aj/Oi70ZJG4AeMorujEoZgMpHoXsjQgegwlno/hVhA1DJbNTDK2QAKjcL9fHQABR6UKnZqJfV0ABU5i7Uz0IDUGhBJe5GPXs0AIUWVOBu1LPn0gB0fBXUt0UDUNhDh1dBfVs0AIU9dHgV1LfFPQAdXQl1btE/gMIeOrwK6tuiASjsocOroL4tGoBCCzq+Aura8lcDUM8eDUChFZW4C/Wz0AAUelCZ2aiX1fAAByo1C/Xx0AAUXkHlslEPr7ABDlQyC92/InSAExWOQvdGpAxwoPKj6M6otAFO9BAv+m6U9AF+0eNa6BvRpg6wIg1AYSUagMJKNACFlWgACivRABRWUnyA7fMF5Cpl/LHpTtgAAAAASUVORK5CYII=";

export class MockAdapter {
  id = "mock";
  kind = "mock";

  async submit() {
    return {
      remoteId: `mock-${Date.now().toString(36)}`,
      mime: "image/png",
      data: Buffer.from(MOCK_PNG, "base64"),
      note: "0.3a mock：没有网络、没有真实模型",
    };
  }

  async cancel() {
    return { cancelled: true };
  }

  async test() {
    return { ok: true, statusCode: 0, detail: "mock 无需网络" };
  }
}

export function createMockAdapter() {
  return new MockAdapter();
}

export { MOCK_PNG };
