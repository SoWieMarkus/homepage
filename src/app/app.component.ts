import { Component, inject } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { WorkExperienceComponent } from "./components/work-experience/work-experience.component";
import { EducationComponent } from "./components/education/education.component";
import { DomSanitizer } from '@angular/platform-browser';
import { MatIcon, MatIconRegistry } from '@angular/material/icon';
import { ProfileComponent } from "./components/profile/profile.component";
import { ProjectsComponent } from "./components/projects/projects.component";
import { MatDivider } from '@angular/material/divider'
import { MatTooltip } from "@angular/material/tooltip"

@Component({
  selector: 'app-root',
  imports: [WorkExperienceComponent, EducationComponent, ProfileComponent, ProjectsComponent, MatIcon, MatDivider, TranslatePipe, MatTooltip],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly registry = inject(MatIconRegistry);
  private readonly translateService = inject(TranslateService);

  protected readonly year = new Date().getFullYear();

  constructor() {
    this.initializeLanguageService();
    this.initializeIcons();
  }

  private initializeIcons() {
    const icons = ["github", "linkedin"];
    for (const icon of icons) {
      this.registry.addSvgIcon(icon, this.sanitizer.bypassSecurityTrustResourceUrl(`icons/${icon}.svg`));
    }
  }

  private initializeLanguageService() {
    this.translateService.setFallbackLang("en");
    const cachedLanguage = localStorage.getItem("language");
    if (cachedLanguage) {
      this.translateService.use(cachedLanguage);
      return;
    }
    const browserLanguage = this.translateService.getBrowserLang();

    // Use browser language if available, otherwise default to English
    this.translateService.use(browserLanguage?.match(/de|en/) ? browserLanguage : "en");
  }

  public switchLanguage(lang: "de" | "en") {
    localStorage.setItem("language", lang);
    this.translateService.use(lang);
  }
}
