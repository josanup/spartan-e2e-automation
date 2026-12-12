# Spartan Spec & POM Reference Patterns

## 1. API Spec Pattern (`tests/api/*.api.spec.ts`)

```ts
import { expect, test } from '../../fixtures/spartan.fixtures';
import {
  ExceptionWrapper,
  ResponseWrapper,
  Spartan,
} from '../../types/spartan.types';
import { DataGenerator } from '../../utilities/data-generator';

test('creates and retrieves a Spartan via API', async ({
  spartanApi,
  trackSpartan,
}) => {
  const payload = DataGenerator.generateSpartan({ gender: 'Female' });

  const createRes = await spartanApi.createSpartan(payload);
  expect(createRes.status()).toBe(201);
  const created = (await createRes.json()) as ResponseWrapper<Spartan>;
  const id = created.data!.id;
  trackSpartan(id); // Always track immediately after creation

  const getRes = await spartanApi.getSpartanById(id);
  expect(getRes.status()).toBe(200);
  const fetched = (await getRes.json()) as ResponseWrapper<Spartan>;
  expect(fetched.data).toEqual({ id, ...payload });
});
```

## 2. UI Spec Pattern with API Seeding (`tests/ui/*.ui.spec.ts`)

```ts
import { expect, test } from '../../fixtures/spartan.fixtures';
import { DataGenerator } from '../../utilities/data-generator';

test('edits a seeded Spartan and verifies updated row', async ({
  seedSpartan,
  spartansListPage,
  editSpartanPage,
  page,
}) => {
  const seeded = await seedSpartan({ gender: 'Male' });
  const updated = DataGenerator.generateSpartan({ gender: 'Female' });

  await spartansListPage.goto();
  await spartansListPage.editSpartan(seeded.id);
  await editSpartanPage.updateSpartan({
    name: updated.name,
    gender: DataGenerator.toUiGender(updated.gender),
    phone: updated.phone,
  });

  await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
  expect(await spartansListPage.getRowDataById(seeded.id)).toEqual({
    id: seeded.id,
    name: updated.name,
    phone: updated.phone,
    gender: 'FEMALE',
  });
});
```

## 3. Unordered Bean Validation Assertion Pattern

```ts
await expect(addSpartanPage.validationErrors).toHaveCount(3);
const messages = await addSpartanPage.getValidationErrorMessages();
expect(messages).toEqual(
  expect.arrayContaining([
    'The name is required.',
    'The phone number is required.',
    'The phone number should be 10 to 13 characters long, and can only include digits.',
  ]),
);
```

## 4. Page Object Extension Pattern (`pages/*.page.ts`)

- Extend `BasePage` and initialize all locators as `readonly` properties in the constructor.
- Prefer `page.getByRole(...)`, `page.getByLabel(...)`, `page.getByAltText(...)`; use verified IDs (`#myTable`, `#edit_spartan_${id}`, etc.) only where accessible roles/labels do not disambiguate.
- If a new Page Object class is created, register it in `SpartanFixtures` inside `fixtures/spartan.fixtures.ts`.
