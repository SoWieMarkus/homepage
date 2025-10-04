import { Component, inject } from '@angular/core';
import { MatDividerModule } from "@angular/material/divider"
import { TranslatePipe } from '@ngx-translate/core';
import { WorkExperienceService } from '../../services/work-experience.service';
import { DatePipe } from '@angular/common';
import { SkillsComponent } from "../skills/skills.component";

@Component({
  selector: 'app-work-experience',
  imports: [MatDividerModule, TranslatePipe, DatePipe, SkillsComponent],
  templateUrl: './work-experience.component.html',
  styleUrl: './work-experience.component.scss'
})
export class WorkExperienceComponent {

  protected readonly workExperienceService = inject(WorkExperienceService);

}
