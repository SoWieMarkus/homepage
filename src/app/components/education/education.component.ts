import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';
import { TranslatePipe } from '@ngx-translate/core';
import { CVService } from '../../services/cv.service';

@Component({
  selector: 'app-education',
  imports: [DatePipe, TranslatePipe, MatDividerModule],
  templateUrl: './education.component.html',
  styleUrl: './education.component.scss'
})
export class EducationComponent {

  protected readonly cvService = inject(CVService);
  protected readonly education = computed(() => this.cvService.cv()?.education ?? []);

}
