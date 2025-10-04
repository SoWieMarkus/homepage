import { Component, computed, inject, input } from '@angular/core';
import { MatChipsModule } from "@angular/material/chips";
import { TSkill } from '../../models';
import { CVService } from '../../services/cv.service';

@Component({
  selector: 'app-skills',
  imports: [MatChipsModule],
  templateUrl: './skills.component.html',
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {

  protected readonly cvService = inject(CVService);

  public readonly skills = input.required<string[]>();

  public readonly shouldCenter = input<boolean>(false);

  protected readonly skillsToDisplay = computed<TSkill[]>(() => {
    const skills = this.skills();
    const cv = this.cvService.cv();
    if (cv === null) {
      return [];
    }
    return skills.map(skill => {
      const resolvedSkill = cv.skills[skill];
      if (resolvedSkill === undefined) {
        throw new Error(`Skill "${skill}" not found in CV skills`);
      }
      return resolvedSkill;
    });
  });

}
