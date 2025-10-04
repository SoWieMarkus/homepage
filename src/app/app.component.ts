import { Component, inject } from '@angular/core';
import { MatDivider } from '@angular/material/divider';
import { MatIcon, MatIconRegistry } from '@angular/material/icon';
import { MatTooltip } from "@angular/material/tooltip";
import { DomSanitizer, Title } from '@angular/platform-browser';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { EducationComponent } from "./components/education/education.component";
import { ProfileComponent } from "./components/profile/profile.component";
import { ProjectsComponent } from "./components/projects/projects.component";
import { WorkExperienceComponent } from "./components/work-experience/work-experience.component";
import { CVService } from './services/cv.service';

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
  private readonly title = inject(Title);

  protected readonly cvService = inject(CVService);
  protected readonly year = new Date().getFullYear();

  constructor() {
    this.initialize();
  }

  private initializeIcons() {
    const icons = ["github", "linkedin"];
    for (const icon of icons) {
      this.registry.addSvgIcon(icon, this.sanitizer.bypassSecurityTrustResourceUrl(`icons/${icon}.svg`));
    }
  }

  private initialize() {
    this.initializeIcons();
    // First load the CV
    // Then initialize the language service since this is dependend on the languages provided in the CV
    this.cvService.initialize().then(() => {
      this.initializeLanguageService();
      this.title.setTitle(this.cvService.cv()!.profile.name);
    });
  }


  private initializeLanguageService() {
    const cv = this.cvService.cv();
    if (cv === null) {
      throw new Error("Illegal state: CV not loaded yet");
    }

    this.translateService.setFallbackLang(cv.fallbackLanguage);
    const cachedLanguage = localStorage.getItem("language");
    if (cachedLanguage) {
      this.translateService.use(cachedLanguage);
      return;
    }
    const browserLanguage = this.translateService.getBrowserLang();

    // Use browser language if available, otherwise default to fallback language
    const languageCodes = cv.languages.map(lang => lang.code);
    if (browserLanguage && languageCodes.includes(browserLanguage)) {
      this.translateService.use(browserLanguage);
      return;
    }
    this.translateService.use(cv.fallbackLanguage);
  }

  public switchLanguage(languageCode: string) {
    localStorage.setItem("language", languageCode);
    this.translateService.use(languageCode);
  }
}
