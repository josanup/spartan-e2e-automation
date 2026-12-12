import { expect, test } from '../../fixtures/spartan.fixtures';
import {
  ExceptionWrapper,
  ResponseWrapper,
  Spartan,
} from '../../types/spartan.types';
import { DataGenerator } from '../../utilities/data-generator';

test.describe('Spartan REST API - CRUD, Search & Validation', () => {
  test('full CRUD lifecycle: POST -> GET -> PUT -> PATCH -> DELETE -> 404', async ({
    spartanApi,
    trackSpartan,
  }) => {
    // 1. Create (POST)
    const createPayload = DataGenerator.generateSpartan({ gender: 'Male' });
    const createRes = await spartanApi.createSpartan(createPayload);
    expect(createRes.status()).toBe(201);

    const createBody = (await createRes.json()) as ResponseWrapper<Spartan>;
    expect(createBody.message).toBe('Successfully created the Spartan.');
    expect(createBody.totalElement).toBe(1);
    const created = createBody.data as Spartan;
    expect(created.id).toBeGreaterThan(0);
    trackSpartan(created.id);

    expect(created.name).toBe(createPayload.name);
    expect(created.gender).toBe(createPayload.gender);
    expect(created.phone).toBe(createPayload.phone);

    // 2. Get All (GET /spartans returns data as a direct array)
    const getAllRes = await spartanApi.getAllSpartans();
    expect(getAllRes.status()).toBe(200);
    const getAllBody = (await getAllRes.json()) as ResponseWrapper<Spartan[]>;
    expect(getAllBody.message).toBe('Successfully retrieved all the Spartans.');
    expect(Array.isArray(getAllBody.data)).toBe(true);
    expect(getAllBody.data?.some((s) => s.id === created.id)).toBe(true);

    // 3. Get By ID (GET /spartans/{id})
    const getByIdRes = await spartanApi.getSpartanById(created.id);
    expect(getByIdRes.status()).toBe(200);
    const getByIdBody = (await getByIdRes.json()) as ResponseWrapper<Spartan>;
    expect(getByIdBody.message).toBe('Successfully retrieved the Spartan.');
    expect(getByIdBody.data).toEqual(created);

    // 4. Full Update (PUT /spartans/{id})
    const putPayload = DataGenerator.generateSpartan({ gender: 'Female' });
    const putRes = await spartanApi.updateSpartan(created.id, putPayload);
    expect(putRes.status()).toBe(200);
    const putBody = (await putRes.json()) as ResponseWrapper<Spartan>;
    expect(putBody.message).toBe('Successfully updated the Spartan.');
    expect(putBody.data).toEqual({ id: created.id, ...putPayload });

    // 5. Partial Update (PATCH /spartans/{id})
    const patchedName = DataGenerator.generateName();
    const patchRes = await spartanApi.patchSpartan(created.id, {
      name: patchedName,
    });
    expect(patchRes.status()).toBe(200);
    const patchBody = (await patchRes.json()) as ResponseWrapper<Spartan>;
    expect(patchBody.message).toBe('Successfully updated the Spartan.');
    expect(patchBody.data?.name).toBe(patchedName);
    expect(patchBody.data?.gender).toBe(putPayload.gender);
    expect(patchBody.data?.phone).toBe(putPayload.phone);

    // 6. Delete (DELETE /spartans/{id})
    const deleteRes = await spartanApi.deleteSpartan(created.id);
    expect(deleteRes.status()).toBe(200);
    const deleteBody = (await deleteRes.json()) as ResponseWrapper<unknown>;
    expect(deleteBody.message).toBe('Successfully deleted the Spartan.');

    // 7. Verify deleted Spartan returns 404
    const afterDeleteRes = await spartanApi.getSpartanById(created.id);
    expect(afterDeleteRes.status()).toBe(404);
    const notFoundBody = (await afterDeleteRes.json()) as ExceptionWrapper;
    expect(notFoundBody.httpStatus).toBe('NOT_FOUND');
    expect(notFoundBody.message).toBe(
      'Spartan with the given ID number could not be found.',
    );
  });

  test('GET /api/v2/spartans/search filters by nameContains, gender, and combined criteria', async ({
    seedSpartan,
    spartanApi,
  }) => {
    const sharedPrefix = DataGenerator.generateUniquePrefix();
    const maleSpartan = await seedSpartan({
      name: `${sharedPrefix} Alpha`,
      gender: 'Male',
    });
    const femaleSpartan = await seedSpartan({
      name: `${sharedPrefix} Beta`,
      gender: 'Female',
    });

    // Search by nameContains
    const byNameRes = await spartanApi.searchSpartans({
      nameContains: sharedPrefix,
    });
    expect(byNameRes.status()).toBe(200);
    const byNameBody = (await byNameRes.json()) as ResponseWrapper<Spartan[]>;
    expect(byNameBody.message).toBe('Successfully queried all the Spartans.');
    const byNameIds = (byNameBody.data ?? []).map((s) => s.id);
    expect(byNameIds).toContain(maleSpartan.id);
    expect(byNameIds).toContain(femaleSpartan.id);

    // Search by combined nameContains + gender
    const combinedRes = await spartanApi.searchSpartans({
      nameContains: sharedPrefix,
      gender: 'Female',
    });
    expect(combinedRes.status()).toBe(200);
    const combinedBody =
      (await combinedRes.json()) as ResponseWrapper<Spartan[]>;
    const combinedIds = (combinedBody.data ?? []).map((s) => s.id);
    expect(combinedIds).toContain(femaleSpartan.id);
    expect(combinedIds).not.toContain(maleSpartan.id);
  });

  test('GET /api/v2/spartans/search returns 400 on invalid query parameters', async ({
    spartanApi,
  }) => {
    const res = await spartanApi.searchSpartans({
      nameContains: '   ',
      gender: 'InvalidGender',
    });
    expect(res.status()).toBe(400);

    const body = (await res.json()) as ExceptionWrapper;
    expect(body.httpStatus).toBe('BAD_REQUEST');
    expect(body.message).toBe('Invalid Input(s)');
    expect(body.validationExceptions?.length).toBeGreaterThanOrEqual(1);
  });

  test('POST /api/v2/spartans returns 400 with validation details on invalid payload', async ({
    spartanApi,
  }) => {
    const res = await spartanApi.createSpartan({
      name: '',
      gender: null,
      phone: DataGenerator.generateTooShortPhone(),
    });
    expect(res.status()).toBe(400);

    const body = (await res.json()) as ExceptionWrapper;
    expect(body.httpStatus).toBe('BAD_REQUEST');
    expect(body.message).toBe('Invalid Input(s)');
    expect(body.errorCount).toBe(3);

    const fields = (body.validationExceptions ?? []).map((e) => e.errorField);
    expect(fields).toEqual(expect.arrayContaining(['name', 'gender', 'phone']));
  });

  test('POST /api/v2/spartans rejects non-numeric and >13 digit phone numbers', async ({
    spartanApi,
  }) => {
    for (const badPhone of [
      DataGenerator.generateTooLongPhone(),
      DataGenerator.generateNonNumericPhone(),
    ]) {
      const payload = DataGenerator.generateSpartan({ phone: badPhone });
      const res = await spartanApi.createSpartan(payload);
      expect(res.status()).toBe(400);

      const body = (await res.json()) as ExceptionWrapper;
      expect(body.httpStatus).toBe('BAD_REQUEST');
      expect(
        body.validationExceptions?.some((e) => e.errorField === 'phone'),
      ).toBe(true);
    }
  });

  test('GET, PUT, PATCH, and DELETE return 404 for a non-existent ID', async ({
    spartanApi,
  }) => {
    const missingId = 999_999_999;
    const validPayload = DataGenerator.generateSpartan();

    const responses = await Promise.all([
      spartanApi.getSpartanById(missingId),
      spartanApi.updateSpartan(missingId, validPayload),
      spartanApi.patchSpartan(missingId, { name: validPayload.name }),
      spartanApi.deleteSpartan(missingId),
    ]);

    for (const res of responses) {
      expect(res.status()).toBe(404);
      const body = (await res.json()) as ExceptionWrapper;
      expect(body.httpStatus).toBe('NOT_FOUND');
      expect(body.message).toBe(
        'Spartan with the given ID number could not be found.',
      );
    }
  });
});
