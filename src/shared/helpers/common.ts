import {ClassConstructor, plainToInstance} from 'class-transformer';

export function generateRandomValue(min: number, max: number, numberOfDigits = 0): number {
  return +((Math.random() * (max - min)) + min).toFixed(numberOfDigits);
}

export function getRandomItems<T>(items: readonly T[]): T[] {
  const startPosition = generateRandomValue(0, items.length - 1);
  const endPosition = startPosition + generateRandomValue(1, items.length);
  return items.slice(startPosition, endPosition);
}

export function getRandomItem<T>(items: readonly T[]): T {
  return items[generateRandomValue(0, items.length - 1)];
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function fillDTO<T, V>(someDto: ClassConstructor<T>, plainObject: V) {
  return plainToInstance(someDto, plainObject, { excludeExtraneousValues: true });
}

export function createErrorObject(statusCode: number, message: string): {
  statusCode: number;
  message: string;
} {
  return {
    statusCode,
    message,
  };
}

