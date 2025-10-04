import { Component, input } from '@angular/core';
import { MatChipsModule } from "@angular/material/chips"
import { TSkill } from '../../models';

@Component({
  selector: 'app-skills',
  imports: [MatChipsModule],
  templateUrl: './skills.component.html',
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {

  public readonly skills = input.required<TSkill[]>();

  public readonly shouldCenter = input<boolean>(false); //

}
