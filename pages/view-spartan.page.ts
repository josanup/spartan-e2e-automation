import { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

/** Page Object for the Spartan Details view page (`/web/v2/spartans/{id}`). */
export class ViewSpartanPage extends BasePage {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly genderInput: Locator;
  readonly phoneInput: Locator;
  readonly backToListLink: Locator;
  readonly backToHomeLink: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', {
      name: 'Spartan Details',
      level: 3,
    });
    this.nameInput = page.getByLabel('Name:');
    this.genderInput = page.getByLabel('Gender:');
    this.phoneInput = page.getByLabel('Phone Number:');
    this.backToListLink = page.getByRole('link', { name: 'Back to the List' });
    this.backToHomeLink = page.getByRole('link', { name: 'Back to Home' });
  }

  async goto(id: number): Promise<void> {
    await this.navigateTo(`/spartans/${id}`);
  }

  async backToList(): Promise<void> {
    await this.backToListLink.click();
  }

  async backToHome(): Promise<void> {
    await this.backToHomeLink.click();
  }
}
