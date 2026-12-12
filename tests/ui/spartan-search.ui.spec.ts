import { expect, test } from '../../fixtures/spartan.fixtures';
import { DataGenerator } from '../../utilities/data-generator';

test.describe('Web Data Client-Side Search & Reset', () => {
  test('filters by name, gender, combined criteria, non-match, Clear, and Total reset', async ({
    seedSpartan,
    spartansListPage,
    page,
  }) => {
    const runPrefix = DataGenerator.generateUniquePrefix();
    const maleSpartan = await seedSpartan({
      name: `${runPrefix} Leonidas`,
      gender: 'Male',
    });
    const femaleSpartan = await seedSpartan({
      name: `${runPrefix} Gorgo`,
      gender: 'Female',
    });

    await spartansListPage.goto();

    const totalText = await spartansListPage.totalButton.innerText();
    const totalCount = Number.parseInt(totalText.replace(/\D+/g, ''), 10);
    expect(totalCount).toBeGreaterThanOrEqual(2);

    // 1. Filter by unique prefix -> shows both seeded Spartans
    await spartansListPage.filterBy({ name: runPrefix });
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    await expect(spartansListPage.visibleTableRows).toHaveCount(2);
    await expect(spartansListPage.filteredCount).toHaveText('2');
    await expect(spartansListPage.tableCaption).toHaveText(
      'Total returned : 2',
    );
    await expect(spartansListPage.rowById(maleSpartan.id)).toBeVisible();
    await expect(spartansListPage.rowById(femaleSpartan.id)).toBeVisible();

    // 2. Combined Name + Gender -> narrows to Female only
    await spartansListPage.filterBy({ name: runPrefix, gender: 'Female' });
    await expect(spartansListPage.visibleTableRows).toHaveCount(1);
    await expect(spartansListPage.filteredCount).toHaveText('1');
    await expect(spartansListPage.tableCaption).toHaveText(
      'Total returned : 1',
    );
    await expect(spartansListPage.rowById(femaleSpartan.id)).toBeVisible();
    await expect(spartansListPage.rowById(maleSpartan.id)).toBeHidden();

    // 3. Non-matching filter -> 0 visible rows
    await spartansListPage.filterBy({ name: `${runPrefix}NoSuchSpartan` });
    await expect(spartansListPage.visibleTableRows).toHaveCount(0);
    await expect(spartansListPage.filteredCount).toHaveText('0');
    await expect(spartansListPage.tableCaption).toHaveText(
      'Total returned : 0',
    );

    // 4. Clear button resets inputs and restores all rows
    await spartansListPage.clearFilter();
    await expect(spartansListPage.nameFilterInput).toHaveValue('');
    await expect(spartansListPage.genderFilterSelect).toHaveValue('');
    await expect(spartansListPage.visibleTableRows).toHaveCount(totalCount);
    await expect(spartansListPage.filteredCount).toHaveText(
      String(totalCount),
    );

    // 5. Filter again and reset via #total badge
    await spartansListPage.filterBy({ name: runPrefix, gender: 'Male' });
    await expect(spartansListPage.visibleTableRows).toHaveCount(1);

    await spartansListPage.resetViaTotal();
    await expect(spartansListPage.nameFilterInput).toHaveValue('');
    await expect(spartansListPage.visibleTableRows).toHaveCount(totalCount);
  });
});
