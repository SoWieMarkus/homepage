import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatDividerModule } from "@angular/material/divider";
import { TranslatePipe } from '@ngx-translate/core';
import { CVService } from '../../services/cv.service';
import { SkillsComponent } from "../skills/skills.component";

@Component({
  selector: 'app-work-experience',
  imports: [MatDividerModule, TranslatePipe, DatePipe, SkillsComponent],
  templateUrl: './work-experience.component.html',
  styleUrl: './work-experience.component.scss'
})
export class WorkExperienceComponent {

  protected readonly cvService = inject(CVService);
  protected readonly experiences = computed(() => this.cvService.cv()?.workExperience ?? []);

}
