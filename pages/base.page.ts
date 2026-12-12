import { Locator, Page } from '@playwright/test';
import { ENV } from '../utilities/env';

/** Base Page Object encapsulating shared navigation, navbar, and footer elements. */
export abstract class BasePage {
  readonly navbarBrand: Locator;
  readonly footer: Locator;

  constructor(protected readonly page: Page) {
    this.navbarBrand = page.locator('nav a.navbar-brand');
    this.footer = page.locator('footer');
  }

  protected webPath(subPath: string): string {
    const normalizedSubPath = subPath.startsWith('/') ? subPath : `/${subPath}`;
    return `${ENV.webBasePath}${normalizedSubPath}`;
  }

  async navigateTo(subPath: string): Promise<void> {
    await this.page.goto(this.webPath(subPath), { waitUntil: 'domcontentloaded' });
  }

  async clickNavbarHome(): Promise<void> {
    await this.navbarBrand.click();
  }
}
