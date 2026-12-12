import { expect, test } from '../../fixtures/spartan.fixtures';

test.describe('Home Page Navigation', () => {
  test('displays home branding, links, footer, and navigates to Web Data and Add Spartan', async ({
    homePage,
    spartansListPage,
    addSpartanPage,
    page,
  }) => {
    await homePage.goto();

    await expect(page).toHaveTitle('Spartan Home');
    await expect(homePage.logo).toBeVisible();
    await expect(homePage.heading).toBeVisible();
    await expect(homePage.footer).toContainText('A Spartan will never give up!');
    await expect(homePage.footer).toContainText('CYDEO');

    await homePage.openWebData();
    await expect(page).toHaveURL(/\/web\/v2\/spartans$/);
    await expect(page).toHaveTitle('All Spartan');

    await spartansListPage.clickBackToHome();
    await expect(page).toHaveURL(/\/web\/v2\/home$/);

    await homePage.openAddSpartan();
    await expect(page).toHaveURL(/\/web\/v2\/spartans\/add$/);
    await expect(addSpartanPage.heading).toBeVisible();
  });

  test('API Doc link opens Swagger UI in a new tab', async ({ homePage }) => {
    await homePage.goto();

    const swaggerPage = await homePage.openApiDocInNewTab();
    try {
      await expect(swaggerPage).toHaveURL(/\/swagger-ui\/index\.html/);
      await expect(
        swaggerPage.getByRole('heading', { name: /Spartan Rest API/i }),
      ).toBeVisible();
    } finally {
      await swaggerPage.close();
    }
  });
});
