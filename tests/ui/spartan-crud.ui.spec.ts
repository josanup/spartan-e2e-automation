import { expect, test } from '../../fixtures/spartan.fixtures';
import { DataGenerator } from '../../utilities/data-generator';

test.describe('Spartan UI CRUD & Validation', () => {
  test('creates a new Spartan via UI and displays it in Web Data', async ({
    addSpartanPage,
    spartansListPage,
    trackSpartan,
    page,
  }) => {
    const spartan = DataGenerator.generateSpartan();
    const expectedUiGender = DataGenerator.toUiGender(spartan.gender);

    await addSpartanPage.goto();
    await expect(page).toHaveTitle('Add New Spartan');

    await addSpartanPage.createSpartan({
      name: spartan.name,
      gender: expectedUiGender,
      phone: spartan.phone,
    });

    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    await expect(spartansListPage.rowByName(spartan.name)).toBeVisible();

    const createdId = await spartansListPage.getRowIdByName(spartan.name);
    trackSpartan(createdId);

    const row = await spartansListPage.getRowDataById(createdId);
    expect(row).toEqual({
      id: createdId,
      name: spartan.name,
      phone: spartan.phone,
      gender: expectedUiGender,
    });
  });

  test('displays server-side validation messages on empty Add Spartan submission', async ({
    addSpartanPage,
    page,
  }) => {
    await addSpartanPage.goto();
    await addSpartanPage.submit();

    await expect(page).toHaveURL(/\/web\/v2\/spartans\/add$/);
    await expect(addSpartanPage.validationErrors).toHaveCount(3);
    const errors = await addSpartanPage.validationErrors.allInnerTexts();
    expect(errors).toEqual(
      expect.arrayContaining([
        'The name is required.',
        'The phone number is required.',
        'The phone number should be 10 to 13 characters long, and can only include digits.',
      ]),
    );
  });

  test('displays phone validation error when submitting invalid phone length', async ({
    addSpartanPage,
    page,
  }) => {
    const spartan = DataGenerator.generateSpartan({
      phone: DataGenerator.generateTooShortPhone(),
    });

    await addSpartanPage.goto();
    await addSpartanPage.createSpartan({
      name: spartan.name,
      gender: DataGenerator.toUiGender(spartan.gender),
      phone: spartan.phone,
    });

    await expect(page).toHaveURL(/\/web\/v2\/spartans\/add$/);
    await expect(addSpartanPage.validationErrors).toContainText([
      'The phone number should be 10 to 13 characters long, and can only include digits.',
    ]);
  });

  test('Cancel on Add Spartan returns to Web Data without creating a record', async ({
    addSpartanPage,
    spartansListPage,
    page,
  }) => {
    const unsavedName = DataGenerator.generateName();

    await addSpartanPage.goto();
    await addSpartanPage.fillForm({
      name: unsavedName,
      gender: 'MALE',
      phone: DataGenerator.generatePhone(),
    });
    await addSpartanPage.cancel();

    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    await expect(spartansListPage.rowByName(unsavedName)).toHaveCount(0);
  });

  test('views seeded Spartan details in read-only View page', async ({
    seedSpartan,
    spartansListPage,
    viewSpartanPage,
    page,
  }) => {
    const spartan = await seedSpartan();

    await spartansListPage.goto();
    await spartansListPage.viewSpartan(spartan.id);

    await expect(page).toHaveURL(
      new RegExp(`/web/v2/spartans/${spartan.id}$`),
    );
    await expect(page).toHaveTitle(spartan.name);
    await expect(viewSpartanPage.heading).toBeVisible();
    await expect(viewSpartanPage.nameInput).toHaveValue(spartan.name);
    await expect(viewSpartanPage.nameInput).toHaveAttribute('readonly', '');
    await expect(viewSpartanPage.genderInput).toHaveValue(
      DataGenerator.toUiGender(spartan.gender),
    );
    await expect(viewSpartanPage.phoneInput).toHaveValue(spartan.phone);

    await viewSpartanPage.backToList();
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
  });

  test('edits a seeded Spartan via UI and supports Edit Cancel', async ({
    seedSpartan,
    spartansListPage,
    editSpartanPage,
    page,
  }) => {
    const original = await seedSpartan({ gender: 'Male' });
    const updated = DataGenerator.generateSpartan({ gender: 'Female' });

    await spartansListPage.goto();
    await spartansListPage.editSpartan(original.id);

    await expect(page).toHaveURL(
      new RegExp(`/web/v2/spartans/edit/${original.id}$`),
    );
    await expect(page).toHaveTitle(`Edit - ${original.name}`);
    await expect(editSpartanPage.nameInput).toHaveValue(original.name);
    await expect(editSpartanPage.genderSelect).toHaveValue('MALE');
    await expect(editSpartanPage.phoneInput).toHaveValue(original.phone);

    // Verify Cancel leaves record untouched
    await editSpartanPage.nameInput.fill(updated.name);
    await editSpartanPage.cancel();
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    expect((await spartansListPage.getRowDataById(original.id)).name).toBe(
      original.name,
    );

    // Now perform actual update
    await spartansListPage.editSpartan(original.id);
    await editSpartanPage.updateSpartan({
      name: updated.name,
      gender: 'FEMALE',
      phone: updated.phone,
    });

    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    const rowAfterUpdate = await spartansListPage.getRowDataById(original.id);
    expect(rowAfterUpdate).toEqual({
      id: original.id,
      name: updated.name,
      phone: updated.phone,
      gender: 'FEMALE',
    });
  });

  test('deletes a seeded Spartan immediately from Web Data table', async ({
    seedSpartan,
    spartansListPage,
    page,
  }) => {
    const spartan = await seedSpartan();

    await spartansListPage.goto();
    await expect(spartansListPage.rowById(spartan.id)).toBeVisible();

    await spartansListPage.deleteSpartan(spartan.id);
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    await expect(spartansListPage.rowById(spartan.id)).toHaveCount(0);
  });
});
