import { faker } from '@faker-js/faker';
import {
  ApiGender,
  CreateSpartanPayload,
  UiGender,
} from '../types/spartan.types';

/**
 * Generates valid, uniquely identifiable Spartan payloads via Faker so tests
 * remain isolated when running against a shared public database.
 */
export class DataGenerator {
  static generateUniquePrefix(): string {
    return `Sp${faker.string.alphanumeric({ length: 6 })}`;
  }

  static generateName(prefix = DataGenerator.generateUniquePrefix()): string {
    const cleanFirstName = faker.person
      .firstName()
      .replace(/[^a-zA-Z]/g, '');
    return `${prefix} ${cleanFirstName || 'Warrior'}`;
  }

  static generateGender(): ApiGender {
    return faker.helpers.arrayElement<ApiGender>(['Male', 'Female']);
  }

  static generatePhone(length?: number): string {
    const targetLength =
      length ?? faker.number.int({ min: 10, max: 13 });
    return faker.string.numeric({ length: targetLength });
  }

  static generateSpartan(
    overrides: Partial<CreateSpartanPayload> = {},
  ): CreateSpartanPayload {
    return {
      name: overrides.name ?? DataGenerator.generateName(),
      gender: overrides.gender ?? DataGenerator.generateGender(),
      phone: overrides.phone ?? DataGenerator.generatePhone(),
    };
  }

  static toUiGender(gender: ApiGender): UiGender {
    return gender === 'Male' ? 'MALE' : 'FEMALE';
  }

  static toApiGender(gender: UiGender | ApiGender): ApiGender {
    return gender.toUpperCase() === 'MALE' ? 'Male' : 'Female';
  }

  static generateTooShortPhone(): string {
    return faker.string.numeric({ length: 9 });
  }

  static generateTooLongPhone(): string {
    return faker.string.numeric({ length: 14 });
  }

  static generateNonNumericPhone(): string {
    return `${faker.string.alpha({ length: 5 })}-${faker.string.numeric({ length: 4 })}`;
  }
}
