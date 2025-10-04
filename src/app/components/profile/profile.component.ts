import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { MatChipsModule } from '@angular/material/chips';
import type { TSkill } from '../../models';
import { Skill } from '../../models';
import { SkillsComponent } from "../skills/skills.component";

@Component({
  selector: 'app-profile',
  imports: [MatIconModule, MatButtonModule, TranslatePipe, MatIconModule, MatChipsModule, SkillsComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent {

  protected readonly skills = signal<TSkill[]>([
    Skill.Go,
    Skill.TypeScript,
    Skill.JavaScript,
    Skill.NodeJS,
    Skill.Python,
    Skill.Java,
    Skill.Cpp,
    Skill.PHP,

    Skill.Docker,
    Skill.Kubernetes,
    Skill.OpenStack,

    Skill.HTML,
    Skill.CSS,
    Skill.SASS,
    Skill.ThreeJS,

    Skill.Angular,
    Skill.React,
    Skill.Flutter,
    Skill.Electron,
  ]);
}
