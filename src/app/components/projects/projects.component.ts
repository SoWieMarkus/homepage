import { Component, inject } from '@angular/core';
import { ProjectsService } from '../../services/projects.service';
import { MatDividerModule } from '@angular/material/divider';
import { DatePipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { SkillsComponent } from "../skills/skills.component";

@Component({
  selector: 'app-projects',
  imports: [MatDividerModule, DatePipe, TranslatePipe, MatIconModule, SkillsComponent],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {

  protected readonly projectsService = inject(ProjectsService);


}
