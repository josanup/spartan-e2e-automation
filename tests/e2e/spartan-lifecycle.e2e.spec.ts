import { expect, test } from '../../fixtures/spartan.fixtures';
import { ResponseWrapper, Spartan } from '../../types/spartan.types';
import { DataGenerator } from '../../utilities/data-generator';

test.describe('Cross-Layer UI + API End-to-End Lifecycles', () => {
  test('UI Create -> API Verify -> UI View -> UI Edit -> API Verify -> UI Delete -> API 404', async ({
    homePage,
    spartansListPage,
    addSpartanPage,
    viewSpartanPage,
    editSpartanPage,
    spartanApi,
    trackSpartan,
    page,
  }) => {
    const initial = DataGenerator.generateSpartan({ gender: 'Male' });
    const updated = DataGenerator.generateSpartan({ gender: 'Female' });

    // 1. Navigate from Home -> Add Spartan and create via UI
    await homePage.goto();
    await homePage.openAddSpartan();
    await addSpartanPage.createSpartan({
      name: initial.name,
      gender: 'MALE',
      phone: initial.phone,
    });
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);

    const createdId = await spartansListPage.getRowIdByName(initial.name);
    trackSpartan(createdId);

    // 2. Verify persisted in REST API with TitleCase gender ("Male")
    const getAfterCreate = await spartanApi.getSpartanById(createdId);
    expect(getAfterCreate.status()).toBe(200);
    const createdBody =
      (await getAfterCreate.json()) as ResponseWrapper<Spartan>;
    expect(createdBody.data).toEqual({
      id: createdId,
      name: initial.name,
      gender: 'Male',
      phone: initial.phone,
    });

    // 3. Open View page and assert read-only fields
    await spartansListPage.viewSpartan(createdId);
    await expect(viewSpartanPage.nameInput).toHaveValue(initial.name);
    await expect(viewSpartanPage.genderInput).toHaveValue('MALE');
    await expect(viewSpartanPage.phoneInput).toHaveValue(initial.phone);
    await viewSpartanPage.backToList();

    // 4. Edit via UI to FEMALE + updated Faker details
    await spartansListPage.editSpartan(createdId);
    await editSpartanPage.updateSpartan({
      name: updated.name,
      gender: 'FEMALE',
      phone: updated.phone,
    });
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);

    // 5. Verify update via REST API ("Female")
    const getAfterUpdate = await spartanApi.getSpartanById(createdId);
    expect(getAfterUpdate.status()).toBe(200);
    const updatedBody =
      (await getAfterUpdate.json()) as ResponseWrapper<Spartan>;
    expect(updatedBody.data).toEqual({
      id: createdId,
      name: updated.name,
      gender: 'Female',
      phone: updated.phone,
    });

    // 6. Delete via UI and confirm 404 via API
    await spartansListPage.deleteSpartan(createdId);
    await expect(spartansListPage.rowById(createdId)).toHaveCount(0);

    const getAfterDelete = await spartanApi.getSpartanById(createdId);
    expect(getAfterDelete.status()).toBe(404);
  });

  test('API Seed -> UI Verify -> API PATCH -> UI Verify -> API Delete -> UI Verify', async ({
    seedSpartan,
    spartanApi,
    spartansListPage,
  }) => {
    const spartan = await seedSpartan({ gender: 'Male' });

    await spartansListPage.goto();
    expect(await spartansListPage.getRowDataById(spartan.id)).toEqual({
      id: spartan.id,
      name: spartan.name,
      phone: spartan.phone,
      gender: 'MALE',
    });

    const patchedName = DataGenerator.generateName();
    const patchedPhone = DataGenerator.generatePhone();
    const patchRes = await spartanApi.patchSpartan(spartan.id, {
      name: patchedName,
      phone: patchedPhone,
    });
    expect(patchRes.status()).toBe(200);

    await spartansListPage.goto();
    expect(await spartansListPage.getRowDataById(spartan.id)).toEqual({
      id: spartan.id,
      name: patchedName,
      phone: patchedPhone,
      gender: 'MALE',
    });

    const deleteRes = await spartanApi.deleteSpartan(spartan.id);
    expect(deleteRes.status()).toBe(200);

    await spartansListPage.goto();
    await expect(spartansListPage.rowById(spartan.id)).toHaveCount(0);
  });
});
