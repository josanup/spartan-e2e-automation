import { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

/** Page Object for the Spartan Home page (`/web/v2/home`). */
export class HomePage extends BasePage {
  readonly logo: Locator;
  readonly heading: Locator;
  readonly webDataLink: Locator;
  readonly addSpartanLink: Locator;
  readonly apiDocLink: Locator;

  constructor(page: Page) {
    super(page);
    this.logo = page.getByAltText('logo');
    this.heading = page.getByRole('heading', { name: 'Home', level: 1 });
    this.webDataLink = page.getByRole('link', { name: /Web Data/i });
    this.addSpartanLink = page.getByRole('link', { name: /Add Spartan/i });
    this.apiDocLink = page.getByRole('link', { name: /API Doc/i });
  }

  async goto(): Promise<void> {
    await this.navigateTo('/home');
  }

  async openWebData(): Promise<void> {
    await this.webDataLink.click();
  }

  async openAddSpartan(): Promise<void> {
    await this.addSpartanLink.click();
  }

  /** Opens Swagger UI (`target="_blank"`) and returns the newly opened Page. */
  async openApiDocInNewTab(): Promise<Page> {
    const [swaggerPage] = await Promise.all([
      this.page.context().waitForEvent('page'),
      this.apiDocLink.click(),
    ]);
    await swaggerPage.waitForLoadState('domcontentloaded');
    return swaggerPage;
  }
}
