import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { CVService } from '../../services/cv.service';
import { SkillsComponent } from "../skills/skills.component";

@Component({
  selector: 'app-projects',
  imports: [MatDividerModule, DatePipe, TranslatePipe, MatIconModule, SkillsComponent],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {

  protected readonly cvService = inject(CVService);
  protected readonly projects = computed(() => this.cvService.cv()?.projects ?? []);

}
