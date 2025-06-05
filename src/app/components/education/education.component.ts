import { Component, inject } from '@angular/core';
import { EducationService } from '../../services/education.service';
import { DatePipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { MatDividerModule } from '@angular/material/divider';

@Component({
  selector: 'app-education',
  imports: [DatePipe, TranslatePipe, MatDividerModule],
  templateUrl: './education.component.html',
  styleUrl: './education.component.scss'
})
export class EducationComponent {

  protected readonly educationService = inject(EducationService);

}
