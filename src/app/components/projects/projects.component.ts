import { Component, inject } from '@angular/core';
import { ProjectsService } from '../../services/projects.service';
import { MatDividerModule } from '@angular/material/divider';
import { DatePipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { TechnologiesComponent } from "../technologies/technologies.component";

@Component({
  selector: 'app-projects',
  imports: [MatDividerModule, DatePipe, TranslatePipe, MatIconModule, TechnologiesComponent],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {

  protected readonly projectsService = inject(ProjectsService);


}
