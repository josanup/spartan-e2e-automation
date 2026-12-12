import { Locator, Page } from '@playwright/test';
import { UiGender } from '../types/spartan.types';
import { BasePage } from './base.page';

/** Page Object for the Add Spartan page (`/web/v2/spartans/add`). */
export class AddSpartanPage extends BasePage {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly genderSelect: Locator;
  readonly phoneInput: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  readonly backToListLink: Locator;
  readonly backToHomeLink: Locator;
  readonly validationErrors: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Add Spartan', level: 3 });
    this.nameInput = page.getByLabel('Name:');
    this.genderSelect = page.getByLabel('Gender:');
    this.phoneInput = page.getByLabel('Phone');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
    this.backToListLink = page.getByRole('link', { name: 'Back to the List' });
    this.backToHomeLink = page.getByRole('link', { name: 'Back to Home' });
    this.validationErrors = page.locator('.invalid-feedback li');
  }

  async goto(): Promise<void> {
    await this.navigateTo('/spartans/add');
  }

  async fillForm(data: {
    name?: string;
    gender?: UiGender;
    phone?: string;
  }): Promise<void> {
    if (data.name !== undefined) {
      await this.nameInput.fill(data.name);
    }
    if (data.gender !== undefined) {
      await this.genderSelect.selectOption(data.gender);
    }
    if (data.phone !== undefined) {
      await this.phoneInput.fill(data.phone);
    }
  }

  async submit(): Promise<void> {
    await this.saveButton.click();
  }

  async createSpartan(data: {
    name: string;
    gender: UiGender;
    phone: string;
  }): Promise<void> {
    await this.fillForm(data);
    await this.submit();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
