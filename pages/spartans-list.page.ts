import { Locator, Page } from '@playwright/test';
import { ApiGender, UiGender, UiSpartanRow } from '../types/spartan.types';
import { BasePage } from './base.page';

/** Page Object for the Web Data / Spartan List page (`/web/v2/spartans`). */
export class SpartansListPage extends BasePage {
  readonly addSpartanButton: Locator;
  readonly backToHomeButton: Locator;
  readonly totalButton: Locator;
  readonly filteredCount: Locator;
  readonly emptyStateHeading: Locator;
  readonly nameFilterInput: Locator;
  readonly genderFilterSelect: Locator;
  readonly searchButton: Locator;
  readonly clearButton: Locator;
  readonly table: Locator;
  readonly tableCaption: Locator;
  readonly tableRows: Locator;
  readonly visibleTableRows: Locator;

  constructor(page: Page) {
    super(page);
    this.addSpartanButton = page.getByRole('link', { name: /Add Spartan/i });
    this.backToHomeButton = page.getByRole('link', { name: /Back to Home/i });
    this.totalButton = page.locator('#total');
    this.filteredCount = page.locator('#total_up_count');
    this.emptyStateHeading = page.getByRole('heading', {
      name: /No record found/i,
    });
    this.nameFilterInput = page.getByRole('textbox', {
      name: 'name contains',
    });
    this.genderFilterSelect = page.getByLabel('Gender:');
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.clearButton = page.getByRole('button', { name: 'Clear' });
    this.table = page.locator('#myTable');
    this.tableCaption = page.locator('#caption');
    this.tableRows = page.locator('#myTable tbody tr');
    this.visibleTableRows = page.locator('#myTable tbody tr:visible');
  }

  async goto(): Promise<void> {
    await this.navigateTo('/spartans');
  }

  async clickAddSpartan(): Promise<void> {
    await this.addSpartanButton.click();
  }

  async clickBackToHome(): Promise<void> {
    await this.backToHomeButton.click();
  }

  rowById(id: number): Locator {
    return this.tableRows.filter({
      has: this.page.locator(`#view_spartan_${id}`),
    });
  }

  rowByName(name: string): Locator {
    return this.tableRows.filter({
      has: this.page.locator('td').nth(1).filter({ hasText: name }),
    });
  }

  viewButtonById(id: number): Locator {
    return this.page.locator(`#view_spartan_${id}`);
  }

  editButtonById(id: number): Locator {
    return this.page.locator(`#edit_spartan_${id}`);
  }

  deleteButtonById(id: number): Locator {
    return this.page.locator(`#delete_spartan_${id}`);
  }

  async filterBy(criteria: {
    name?: string;
    gender?: ApiGender;
  }): Promise<void> {
    if (criteria.name !== undefined) {
      await this.nameFilterInput.fill(criteria.name);
    }
    if (criteria.gender !== undefined) {
      await this.genderFilterSelect.selectOption(criteria.gender);
    }
    await this.searchButton.click();
  }

  async clearFilter(): Promise<void> {
    await this.clearButton.click();
  }

  async resetViaTotal(): Promise<void> {
    await this.totalButton.click();
  }

  async viewSpartan(id: number): Promise<void> {
    await this.viewButtonById(id).click();
  }

  async editSpartan(id: number): Promise<void> {
    await this.editButtonById(id).click();
  }

  async deleteSpartan(id: number): Promise<void> {
    await this.deleteButtonById(id).click();
  }

  async getRowDataById(id: number): Promise<UiSpartanRow> {
    const cells = this.rowById(id).locator('td');
    const idText = (await cells.nth(0).innerText()).trim();
    const name = (await cells.nth(1).innerText()).trim();
    const phone = (await cells.nth(2).innerText()).trim();
    const gender = (await cells.nth(3).innerText()).trim() as UiGender;

    return {
      id: Number.parseInt(idText, 10),
      name,
      phone,
      gender,
    };
  }

  async getRowIdByName(name: string): Promise<number> {
    const row = this.rowByName(name).first();
    const idText = (await row.locator('td').nth(0).innerText()).trim();
    return Number.parseInt(idText, 10);
  }
}
